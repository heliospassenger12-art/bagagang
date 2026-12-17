/**
 * Faux serveur en mémoire pour les tests : il imite Supabase et ses règles RLS essentielles
 * (`supabase/schema.sql`) pour les tables synchronisées. `server.as(userId)` donne la vue d'une
 * personne connectée ; `server.offline = true` simule une coupure de réseau.
 *
 * Ce fichier ne sert qu'aux tests (jamais importé par l'app).
 */
import type { RemoteRow } from '@/domain/sync';

import { RemoteFailure, type InvitePreview, type Remote, type RemoteDeletion } from './remote';

interface Member {
  trip_id: string;
  user_id: string;
  position: number;
  synced_at: string;
}

interface Deletion extends RemoteDeletion {
  audience: string[];
}

export interface FakeServer {
  tables: Record<'users' | 'trips' | 'expenses' | 'subgroups' | 'checklists' | 'checklist_items' | 'tickets' | 'plan_events' | 'albums' | 'media' | 'messages' | 'trip_interests' | 'postcards' | 'montages' | 'montage_clips' | 'profiles', Map<string, RemoteRow>>;
  members: Member[];
  invites: { code: string; trip_id: string; created_by: string }[];
  deletions: Deletion[];
  offline: boolean;
  /** Stockage en ligne : chemin → auteur du dépôt. */
  files: Map<string, string>;
  /** Fichiers présents sur le téléphone de chaque compte (chemins relatifs). */
  phoneFiles: Record<string, Set<string>>;
  as(userId: string): Remote;
}

export function createFakeServer(): FakeServer {
  let clock = Date.parse('2030-01-01T00:00:00.000Z');
  const now = () => {
    clock += 1;
    return new Date(clock).toISOString();
  };

  const server: FakeServer = {
    tables: {
      users: new Map(),
      trips: new Map(),
      expenses: new Map(),
      subgroups: new Map(),
      checklists: new Map(),
      checklist_items: new Map(),
      tickets: new Map(),
      plan_events: new Map(),
      albums: new Map(),
      media: new Map(),
      messages: new Map(),
      trip_interests: new Map(),
      postcards: new Map(),
      montages: new Map(),
      /** Clé `<montage_id>/<media_id>` (clé primaire double, comme en base). */
      montage_clips: new Map(),
      profiles: new Map(),
    },
    members: [],
    invites: [],
    deletions: [],
    offline: false,
    files: new Map(),
    phoneFiles: {},
    as: (me) => remoteFor(me),
  };

  const isMember = (tripId: unknown, userId: string) =>
    server.members.some((m) => m.trip_id === tripId && m.user_id === userId);
  const membersOf = (tripId: string) => server.members.filter((m) => m.trip_id === tripId).map((m) => m.user_id);

  function canSee(table: string, row: RemoteRow, me: string): boolean {
    switch (table) {
      case 'users':
        return row.id === me || server.members.some((mine) => mine.user_id === me && isMember(mine.trip_id, row.id as string));
      case 'trips':
        return row.created_by === me || isMember(row.id, me);
      case 'expenses':
        return isMember(row.trip_id, me) && (row.visibility === 'group' || row.owner_id === me);
      case 'checklists':
      case 'tickets':
      case 'plan_events':
      case 'albums':
      case 'trip_interests':
      case 'postcards':
      case 'montages':
        return sharedWithMe(row, me);
      case 'montage_clips': {
        // Lu si l'on voit le film ET le média (une légende peut décrire le média).
        const montage = server.tables.montages.get(row.montage_id as string);
        const media = server.tables.media.get(row.media_id as string);
        return !!montage && sharedWithMe(montage, me) && !!media && canSee('media', media, me);
      }
      case 'profiles':
        return row.user_id === me;
      case 'media': {
        const album = server.tables.albums.get(row.album_id as string);
        return !!album && sharedWithMe(album, me);
      }
      case 'checklist_items': {
        const list = server.tables.checklists.get(row.checklist_id as string);
        return !!list && sharedWithMe(list, me);
      }
      case 'messages':
        return isMember(row.trip_id, me);
      case 'subgroups':
        return isMember(row.trip_id, me) && (row.created_by === me || (row.member_ids as string[]).includes(me));
      default:
        return false;
    }
  }

  /** can_view : participant, et propriétaire, partagé au groupe ou à soi. */
  function sharedWithMe(row: RemoteRow, me: string): boolean {
    if (!isMember(row.trip_id, me)) return false;
    if (row.owner_id === me || row.visibility === 'group') return true;
    return row.visibility === 'custom' && (row.shared_with as string[]).includes(me);
  }

  /** Clés étrangères entre billets et planning (erreur 23503 comme Postgres). */
  function checkForeignKeys(table: string, row: RemoteRow): void {
    const missing =
      (table === 'tickets' && row.plan_event_id && !server.tables.plan_events.has(row.plan_event_id as string)) ||
      (table === 'plan_events' && row.ticket_id && !server.tables.tickets.has(row.ticket_id as string)) ||
      (table === 'checklist_items' && !server.tables.checklists.has(row.checklist_id as string)) ||
      (table === 'media' && !server.tables.albums.has(row.album_id as string)) ||
      (table === 'albums' && row.cover_media_id && !server.tables.media.has(row.cover_media_id as string));
    if (missing) throw new RemoteFailure('violates foreign key constraint', '23503', 409);
  }

  function canInsert(table: string, row: RemoteRow, me: string): boolean {
    if (table === 'users') return row.id === me;
    if (table === 'trips') return row.created_by === me;
    if (['expenses', 'checklists', 'tickets', 'plan_events', 'albums', 'trip_interests', 'postcards', 'montages'].includes(table)) {
      return row.owner_id === me && isMember(row.trip_id, me);
    }
    if (table === 'profiles') return row.user_id === me;
    if (table === 'montage_clips') return clipWritable(row, me);
    if (table === 'media') return row.author_id === me && canSee(table, row, me);
    if (table === 'checklist_items') return row.added_by === me && canSee(table, row, me);
    if (table === 'messages') return row.sender_id === me && isMember(row.trip_id, me);
    if (table === 'subgroups') return row.created_by === me && isMember(row.trip_id, me);
    return false;
  }

  function canUpdate(table: string, row: RemoteRow, me: string): boolean {
    if (table === 'users') return row.id === me;
    if (table === 'trips') return isMember(row.id, me);
    if (table === 'expenses') return isMember(row.trip_id, me) && (row.visibility === 'group' || row.owner_id === me);
    if (['checklists', 'tickets', 'plan_events', 'albums', 'trip_interests', 'postcards', 'montages'].includes(table)) {
      return row.owner_id === me;
    }
    if (table === 'profiles') return row.user_id === me;
    if (table === 'media') {
      return row.author_id === me || server.tables.albums.get(row.album_id as string)?.owner_id === me;
    }
    if (table === 'checklist_items') return canSee(table, row, me);
    if (table === 'messages') return row.sender_id === me;
    if (table === 'subgroups') return row.created_by === me;
    return false;
  }

  /** Réglage par média : écrit par l'auteur du film, pour un média de ce film et de ce voyage. */
  function clipWritable(row: RemoteRow, me: string): boolean {
    const montage = server.tables.montages.get(row.montage_id as string);
    return (
      row.owner_id === me &&
      !!montage &&
      montage.owner_id === me &&
      montage.trip_id === row.trip_id &&
      (montage.media_ids as string[]).includes(row.media_id as string)
    );
  }

  function dropClips(test: (clip: RemoteRow) => boolean): void {
    for (const [key, clip] of server.tables.montage_clips) if (test(clip)) server.tables.montage_clips.delete(key);
  }

  function record(table_name: string, row_id: string, trip_id: string | null, extra: string[] = []) {
    const audience = [...(trip_id ? membersOf(trip_id) : []), ...extra];
    server.deletions.push({ table_name, row_id, trip_id, audience, deleted_at: now() });
  }

  function guard() {
    if (server.offline) throw new RemoteFailure('Network request failed');
  }

  function tableOf(name: string): Map<string, RemoteRow> {
    const table = server.tables[name as keyof FakeServer['tables']];
    if (!table) throw new RemoteFailure(`table inconnue ${name}`, '42P01', 404);
    return table;
  }

  /** Fichiers qu'une ligne cite (mêmes colonnes que `can_read_trip_file`, photos du recto comprises). */
  function filesCitedBy(row: RemoteRow): unknown[] {
    const front = (row.design as { front?: { photos?: unknown } } | undefined)?.front;
    const photos = Array.isArray(front?.photos) ? (front.photos as { photo?: { file?: unknown } | null }[]) : [];
    return [
      row.file,
      row.thumbnail_file,
      row.media_file,
      row.media_thumbnail_file,
      row.front_file,
      row.back_file,
      row.result_file,
      row.result_thumbnail_file,
      ...photos.map((slot) => slot?.photo?.file),
    ].filter((file) => typeof file === 'string');
  }

  const denied = () => new RemoteFailure('new row violates row-level security policy', '42501', 403);

  function remoteFor(me: string): Remote {
    return {
      async save(name, row) {
        guard();
        const table = tableOf(name);
        const id = row.id as string;
        const current = table.get(id);
        checkForeignKeys(name, { ...current, ...row });
        if (current) {
          // Ligne invisible ou non modifiable : 0 ligne modifiée, puis la création est refusée (comme Supabase).
          if (!canUpdate(name, current, me) || !canUpdate(name, { ...current, ...row }, me)) throw denied();
          // Déclencheur trips_planned_guests_by_creator : la liste d'un autre que le créateur est ignorée.
          const kept = name === 'trips' && current.created_by !== me ? { planned_guests: current.planned_guests } : {};
          table.set(id, { ...current, ...row, ...kept, updated_at: now(), synced_at: now() });
          return;
        }
        if (!canInsert(name, row, me)) throw denied();
        table.set(id, { ...row, synced_at: now() });
        if (name === 'trips') server.members.push({ trip_id: id, user_id: me, position: 0, synced_at: now() });
      },
      async deleteByIds(name, ids) {
        guard();
        const table = tableOf(name);
        for (const id of ids) {
          const row = table.get(id);
          if (!row) continue;
          if (name === 'trips') {
            if (row.created_by !== me) continue;
            record('trips', id, id);
            for (const [tableName, rows] of Object.entries(server.tables)) {
              if (tableName === 'users' || tableName === 'trips') continue;
              for (const [rowId, child] of rows) if (child.trip_id === id) rows.delete(rowId);
            }
            server.members = server.members.filter((m) => m.trip_id !== id);
            server.invites = server.invites.filter((invite) => invite.trip_id !== id);
          } else {
            if (!canUpdate(name, row, me)) continue;
            const owner = (name === 'profiles' ? row.user_id : row.owner_id) as string | undefined;
            record(name, id, (row.trip_id as string | undefined) ?? null, [owner].filter((who): who is string => !!who));
          }
          table.delete(id);
          if (name === 'checklists') {
            for (const [itemId, item] of server.tables.checklist_items) {
              if (item.checklist_id === id) server.tables.checklist_items.delete(itemId);
            }
          }
          if (name === 'albums') {
            for (const [mediaId, item] of server.tables.media) {
              if (item.album_id === id) {
                server.tables.media.delete(mediaId);
                dropClips((clip) => clip.media_id === mediaId);
              }
            }
          }
          if (name === 'media') dropClips((clip) => clip.media_id === id);
          if (name === 'montages') dropClips((clip) => clip.montage_id === id);
          if (name === 'tickets' || name === 'plan_events') {
            const [other, column] = name === 'tickets' ? (['plan_events', 'ticket_id'] as const) : (['tickets', 'plan_event_id'] as const);
            for (const linked of server.tables[other].values()) if (linked[column] === id) linked[column] = null;
          }
        }
      },
      async selectSince(name, since, limit) {
        guard();
        const rows =
          name === 'trip_members'
            ? server.members.filter((m) => isMember(m.trip_id, me)).map((m) => ({ ...m }) as RemoteRow)
            : [...tableOf(name).values()].filter((row) => canSee(name, row, me));
        return rows
          .filter((row) => !since || (row.synced_at as string) > since)
          .sort((a, b) => ((a.synced_at as string) < (b.synced_at as string) ? -1 : 1))
          .slice(0, limit);
      },
      async selectWhere(name, column, values) {
        guard();
        if (name === 'trip_members') {
          return server.members
            .filter((m) => isMember(m.trip_id, me) && values.includes(String(m[column as keyof Member])))
            .map((m) => ({ ...m }) as RemoteRow);
        }
        if (name === 'trip_invites') {
          return server.invites
            .filter((invite) => isMember(invite.trip_id, me) && values.includes(String(invite[column as 'trip_id'])))
            .map((invite) => ({ ...invite }) as RemoteRow);
        }
        return [...tableOf(name).values()].filter(
          (row) => canSee(name, row, me) && values.includes(String(row[column])),
        );
      },
      async insertMembers(rows) {
        guard();
        for (const row of rows) {
          if (!isMember(row.trip_id, me)) throw denied();
          if (!isMember(row.trip_id, row.user_id)) server.members.push({ ...row, synced_at: now() });
        }
      },
      async deleteMember(tripId, userId) {
        guard();
        if (!isMember(tripId, me)) return;
        const trip = server.tables.trips.get(tripId);
        if (trip?.created_by === userId) throw new RemoteFailure('creator', 'P0001', 400);
        if (!isMember(tripId, userId)) return;
        record('trip_members', userId, tripId, [userId]);
        server.members = server.members.filter((m) => !(m.trip_id === tripId && m.user_id === userId));
      },
      async deletionsSince(since, limit) {
        guard();
        return server.deletions
          .filter((d) => d.audience.includes(me) && (!since || d.deleted_at > since))
          .slice(0, limit)
          .map(({ table_name, row_id, trip_id, deleted_at }) => ({ table_name, row_id, trip_id, deleted_at }));
      },
      async insertInvite(row) {
        guard();
        if (row.created_by !== me || !isMember(row.trip_id, me)) throw denied();
        if (server.invites.some((invite) => invite.code === row.code)) throw new RemoteFailure('duplicate', '23505', 409);
        server.invites.push(row);
      },
      async invitePreview(code): Promise<InvitePreview | null> {
        guard();
        const invite = server.invites.find((item) => item.code === code);
        const trip = invite && server.tables.trips.get(invite.trip_id);
        if (!trip) return null;
        return {
          trip_id: trip.id as string,
          name: trip.name as string,
          destination: trip.destination as string,
          start_date: trip.start_date as string,
          end_date: trip.end_date as string,
          member_count: membersOf(trip.id as string).length,
          planned_guests: (trip.planned_guests as InvitePreview['planned_guests'] | undefined) ?? [],
        };
      },
      async joinTrip(code, guestId) {
        guard();
        const invite = server.invites.find((item) => item.code === code);
        if (!invite) throw new RemoteFailure('invite-not-found', 'P0001', 400);
        if (!server.tables.users.has(me)) throw new RemoteFailure('no-user', 'P0001', 400);
        if (!isMember(invite.trip_id, me)) {
          server.members.push({
            trip_id: invite.trip_id,
            user_id: me,
            position: membersOf(invite.trip_id).length,
            synced_at: now(),
          });
        }
        const trip = server.tables.trips.get(invite.trip_id);
        if (guestId && trip) {
          const guests = (trip.planned_guests as { id: string }[] | undefined) ?? [];
          trip.planned_guests = guests.filter((guest) => guest.id !== guestId);
          trip.synced_at = now();
        }
        return invite.trip_id;
      },
      async replaceMontageClips(montageId, rows) {
        guard();
        const keep = new Set(rows.map((row) => row.media_id as string));
        dropClips((clip) => clip.montage_id === montageId && clip.owner_id === me && !keep.has(clip.media_id as string));
        for (const row of rows) {
          const key = `${row.montage_id as string}/${row.media_id as string}`;
          const current = server.tables.montage_clips.get(key);
          if (current && current.owner_id !== me) throw denied();
          if (!clipWritable(row, me)) throw denied();
          server.tables.montage_clips.set(key, { ...row });
        }
      },
      async setMediaFavorite(mediaId, on) {
        guard();
        const row = server.tables.media.get(mediaId);
        if (!row || !canSee('media', row, me)) throw new RemoteFailure('Média introuvable.', 'P0001', 400);
        const others = (row.favorite_by as string[]).filter((id) => id !== me);
        server.tables.media.set(mediaId, { ...row, favorite_by: on ? [...others, me] : others, synced_at: now() });
      },
      async setMessageMarks(messageId, emojis, read) {
        guard();
        const row = server.tables.messages.get(messageId);
        if (!row || !canSee('messages', row, me)) throw new RemoteFailure('Message introuvable.', 'P0001', 400);
        const reactions: Record<string, string[]> = {};
        for (const [emoji, users] of Object.entries(row.reactions as Record<string, string[]>)) {
          const rest = users.filter((id) => id !== me);
          if (rest.length > 0) reactions[emoji] = rest;
        }
        emojis.forEach((emoji) => {
          reactions[emoji] = [...(reactions[emoji] ?? []), me];
        });
        const readBy = row.read_by as string[];
        server.tables.messages.set(messageId, {
          ...row,
          reactions,
          read_by: read && !readBy.includes(me) ? [...readBy, me] : readBy,
          synced_at: now(),
        });
      },
      async uploadFile(storagePath, relativePath) {
        guard();
        if (!server.phoneFiles[me]?.has(relativePath)) return false;
        if (!isMember(storagePath.split('/')[0], me)) throw denied();
        server.files.set(storagePath, me);
        return true;
      },
      async downloadFile(storagePath, relativePath) {
        guard();
        const phone = (server.phoneFiles[me] ??= new Set());
        if (phone.has(relativePath)) return false;
        const [tripId] = storagePath.split('/');
        // Règle « can_read_trip_file » : une ligne VISIBLE du même voyage cite ce fichier.
        const cited = (['tickets', 'messages', 'media', 'postcards', 'montages'] as const).some((name) =>
          [...server.tables[name].values()].some(
            (row) =>
              row.trip_id === tripId &&
              canSee(name, row, me) &&
              filesCitedBy(row).includes(relativePath),
          ),
        );
        if (!cited) throw new RemoteFailure('Object not found', null, 400);
        if (!server.files.has(storagePath)) throw new RemoteFailure('Object not found', null, 404);
        phone.add(relativePath);
        return true;
      },
      watch() {
        return () => undefined;
      },
    };
  }

  return server;
}
