/**
 * Faux serveur en mémoire pour les tests : il imite Supabase et ses règles RLS essentielles
 * (`supabase/schema.sql`) pour les tables synchronisées. `server.as(userId)` donne la vue d'une
 * personne connectée ; `server.offline = true` simule une coupure de réseau.
 *
 * Ce fichier ne sert qu'aux tests (jamais importé par l'app).
 */
import type { KeyStep } from '@/domain/keyBoxes';
import { unsealedWritable } from '@/domain/sealing';
import { isSharedFilePath, makeInviteCode, type RemoteRow } from '@/domain/sync';

import { RemoteFailure, type InvitePreview, type PositionRow, type Remote, type RemoteDeletion } from './remote';
import { setSealingRequiredForTests } from './vault';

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
  invites: { code: string; trip_id: string; created_by: string; expired?: boolean }[];
  /** Mauvais codes essayés par chaque compte (au 10e, le serveur fait patienter). */
  inviteMisses: Record<string, number>;
  deletions: Deletion[];
  offline: boolean;
  /** La base sait garder des voyages chiffrés (`mise-a-jour-2026-12-25.sql`). */
  sealing: boolean;
  /** La base sait changer la clé d'un voyage (`mise-a-jour-2026-12-26.sql`). */
  rotation: boolean;
  keyStates: Map<string, { epoch: number; due: boolean }>;
  keySteps: (KeyStep & { trip_id: string })[];
  keyBoxes: { trip_id: string; epoch: number; user_id: string; box: string }[];
  /** La base sait partager des positions (`mise-a-jour-2026-12-26-position.sql`). */
  sharing: boolean;
  /** L'heure du serveur pour les partages, avancée par les tests (secondes). */
  seconds: number;
  positions: (Omit<PositionRow, 'left_seconds' | 'age_seconds'> & { trip_id: string; ends: number; sent: number })[];
  /** Appareils connectés, par compte ; le premier est l'appareil du test. */
  devices: Record<string, { id: string; since: string; userAgent: string }[]>;
  cards: Map<string, RemoteRow>;
  keyrings: Map<string, { sealed: string; version: number }>;
  /** Chemins des fichiers déposés avec une clé. */
  sealedFiles: Map<string, string>;
  /** Stockage en ligne : chemin → auteur du dépôt. */
  files: Map<string, string>;
  /** Fichiers effacés du stockage en ligne (pour les tests). */
  removedFiles: string[];
  /** Fichiers présents sur le téléphone de chaque compte (chemins relatifs). */
  phoneFiles: Record<string, Set<string>>;
  as(userId: string): Remote;
}

export function createFakeServer(): FakeServer {
  // Les tests jouent aussi la base d'avant le chiffrement ; `sealedSync.test.ts` vérifie le refus.
  setSealingRequiredForTests(false);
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
    inviteMisses: {},
    deletions: [],
    offline: false,
    sealing: false,
    rotation: false,
    keyStates: new Map(),
    keySteps: [],
    keyBoxes: [],
    sharing: true,
    seconds: 0,
    positions: [],
    devices: {},
    cards: new Map(),
    keyrings: new Map(),
    sealedFiles: new Map(),
    files: new Map(),
    removedFiles: [],
    phoneFiles: {},
    as: (me) => remoteFor(me),
  };

  const isMember = (tripId: unknown, userId: string) =>
    server.members.some((m) => m.trip_id === tripId && m.user_id === userId);
  const membersOf = (tripId: string) => server.members.filter((m) => m.trip_id === tripId).map((m) => m.user_id);

  /** Partages en cours : une fin passée, ou un départ du voyage, les efface. */
  const livePositions = (tripId: string) => {
    server.positions = server.positions.filter((one) => one.ends > server.seconds && isMember(one.trip_id, one.user_id) && isMember(one.trip_id, one.viewer_id));
    return server.positions.filter((one) => one.trip_id === tripId);
  };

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

  /** Tables dont le partage se règle ligne par ligne, et leurs « enfants » qui en héritent. */
  const SHARED_TABLES = ['checklists', 'albums', 'plan_events', 'tickets', 'postcards', 'montages', 'trip_interests', 'expenses'];
  const CHILDREN: Record<string, { table: 'media' | 'checklist_items'; column: string }> = {
    albums: { table: 'media', column: 'album_id' },
    checklists: { table: 'checklist_items', column: 'checklist_id' },
  };

  /**
   * Déclencheur `share_changed` : qui ne voit plus la ligne reçoit une trace de suppression (pour
   * elle et ses enfants) ; si quelqu'un la voit en plus, ses enfants sont re-datés pour lui arriver.
   */
  function shareChanged(table: string, before: RemoteRow, after: RemoteRow): void {
    if (!SHARED_TABLES.includes(table)) return;
    const tripId = after.trip_id as string;
    const members = membersOf(tripId);
    const lost = members.filter((who) => canSee(table, before, who) && !canSee(table, after, who));
    const gained = members.some((who) => !canSee(table, before, who) && canSee(table, after, who));
    const child = CHILDREN[table];
    const children = child ? [...server.tables[child.table].values()].filter((row) => row[child.column] === after.id) : [];
    if (lost.length > 0) {
      const at = now();
      server.deletions.push({ table_name: table, row_id: after.id as string, trip_id: tripId, audience: lost, deleted_at: at });
      children.forEach((row) =>
        server.deletions.push({ table_name: child.table, row_id: row.id as string, trip_id: tripId, audience: lost, deleted_at: at }),
      );
    }
    if (gained) {
      children.forEach((row) => {
        row.updated_at = now();
        row.synced_at = now();
      });
    }
  }

  /** Tables dont les lignes citent des fichiers (déclencheur `protect_file_citation`). */
  const FILE_TABLES = ['tickets', 'messages', 'media', 'postcards', 'montages'] as const;

  /** Vrai si une ligne (visible ou non) cite encore ce fichier. */
  function isCited(storagePath: string): boolean {
    const [tripId, ...rest] = storagePath.split('/');
    const relativePath = rest.join('/');
    return FILE_TABLES.some((name) =>
      [...server.tables[name].values()].some((row) => row.trip_id === tripId && filesCitedBy(row).includes(relativePath)),
    );
  }

  /**
   * Une ligne ne cite un fichier déjà déposé que si celui qui écrit (ou, à la création, son auteur)
   * l'a déposé lui-même : personne ne « récupère » le fichier d'un autre en citant son chemin.
   */
  function checkCitations(table: string, before: RemoteRow | undefined, after: RemoteRow, me: string): void {
    if (!(FILE_TABLES as readonly string[]).includes(table)) return;
    const already = before ? filesCitedBy(before) : [];
    const author = (after.author_id ?? after.owner_id ?? after.sender_id) as string | undefined;
    for (const file of filesCitedBy(after)) {
      if (already.includes(file)) continue;
      const uploader = server.files.get(`${after.trip_id as string}/${file as string}`);
      if (uploader && uploader !== me && !(before === undefined && uploader === author)) {
        throw new RemoteFailure('Ce fichier a été déposé par quelqu’un d’autre.', '42501', 403);
      }
    }
  }

  /** Mauvais code : compté ; au 10e en une heure, le serveur refuse tout essai (`invite_guard`). */
  function inviteGuard(me: string): void {
    if ((server.inviteMisses[me] ?? 0) >= 10) throw new RemoteFailure('too-many', '42501', 403);
  }
  function inviteMiss(me: string): void {
    server.inviteMisses[me] = (server.inviteMisses[me] ?? 0) + 1;
  }
  /** Sept jours, comme la vraie base ; hier si le test l'a déclaré trop vieux. */
  const inviteUntil = (invite: { expired?: boolean }) => new Date(Date.now() + (invite.expired ? -1 : 7) * 86_400_000).toISOString();
  const validInvite = (code: string) => server.invites.find((item) => item.code === code && !item.expired);
  let inviteSeed = 0;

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

  /** Déclencheur `require_sealed`, et colonne inconnue tant que la base n'est pas à jour. */
  function requireSealed(table: string, row: RemoteRow, current?: RemoteRow): void {
    if (row.sealed !== undefined && !server.sealing) throw new RemoteFailure('column "sealed" does not exist', 'PGRST204', 400);
    // La vraie table n'a pas cette colonne : l'avatar ne voyage que dans la carte chiffrée.
    if (table === 'users' && 'avatar' in row) throw new RemoteFailure('column "avatar" does not exist', 'PGRST204', 400);
    // Pareil pour la trace d'une dépense et ses amis sans l'app, une heure changée, ou mes budgets : ils ne voyagent que sous scellé.
    const sealedOnly: Record<string, string[]> = {
      expenses: ['guests', 'edited_by', 'edited_at'], plan_events: ['moved_by', 'moved_at', 'moved_from', 'voices', 'authored'], profiles: ['trip_budgets'],
    };
    const unknown = sealedOnly[table]?.find((column) => column in row);
    if (unknown) throw new RemoteFailure(`column "${unknown}" does not exist`, 'PGRST204', 400);
    if (!server.sealing || table === 'users' || table === 'profiles') return;
    const refuse = (reason: string) => new RemoteFailure(reason, '42501', 403);
    // Une écriture qui n'apporte pas de nouveau contenu scellé garde l'ancien : elle ne peut toucher qu'aux accès.
    const next = { ...current, ...row };
    // `keep_trip_currency` : la devise d'un voyage chiffré ne change plus dès qu'il a une dépense.
    if (table === 'trips' && current && next.sealed && next.base_currency !== current.base_currency) {
      if ([...server.tables.expenses.values()].some((item) => item.trip_id === next.id)) throw refuse('currency-locked');
    }
    if (current?.sealed && next.sealed === current.sealed) {
      const allowed = unsealedWritable(table);
      const touched = Object.keys(row).filter((column) => !allowed.includes(column) && JSON.stringify(row[column] ?? null) !== JSON.stringify(current[column] ?? null));
      if (touched.length > 0) throw refuse('sealed-required');
      return;
    }
    if (table === 'trips') {
      if (current && !current.sealed !== !next.sealed) throw refuse('sealed-required');
      return;
    }
    const trip = server.tables.trips.get(next.trip_id as string);
    if (trip && !trip.sealed !== !next.sealed) throw refuse('sealed-required');
  }

  const denied = () => new RemoteFailure('new row violates row-level security policy', '42501', 403);

  function remoteFor(me: string): Remote {
    return {
      async checkSession(expectedUserId) {
        return expectedUserId === me ? 'ok' : 'gone';
      },
      async save(name, row) {
        guard();
        requireSealed(name, row, tableOf(name).get(row.id as string));
        const table = tableOf(name);
        const id = row.id as string;
        const current = table.get(id);
        checkForeignKeys(name, { ...current, ...row });
        if (current) {
          // Ligne invisible ou non modifiable : 0 ligne modifiée, puis la création est refusée (comme Supabase).
          if (!canUpdate(name, current, me) || !canUpdate(name, { ...current, ...row }, me)) throw denied();
          checkCitations(name, current, { ...current, ...row }, me);
          // Déclencheur trips_planned_guests_by_creator : la liste d'un autre que le créateur est ignorée.
          const kept = name === 'trips' && current.created_by !== me ? { planned_guests: current.planned_guests } : {};
          const next = { ...current, ...row, ...kept, updated_at: now(), synced_at: now() };
          table.set(id, next);
          shareChanged(name, current, next);
          return;
        }
        if (!canInsert(name, row, me)) throw denied();
        checkCitations(name, undefined, row, me);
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
          // Effacés avec leur liste ou leur album, les enfants laissent chacun leur trace (`record_deletion`).
          if (name === 'checklists') {
            for (const [itemId, item] of server.tables.checklist_items) {
              if (item.checklist_id !== id) continue;
              record('checklist_items', itemId, item.trip_id as string);
              server.tables.checklist_items.delete(itemId);
            }
          }
          if (name === 'albums') {
            for (const [mediaId, item] of server.tables.media) {
              if (item.album_id === id) {
                record('media', mediaId, item.trip_id as string);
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
      async sealingVersion() {
        guard();
        return server.sealing ? 1 : 0;
      },
      async loadKeyring() {
        guard();
        const found = server.keyrings.get(me);
        return found ? { ...found } : null;
      },
      async storeKeyring(sealed, version) {
        guard();
        if ((server.keyrings.get(me)?.version ?? 0) !== version) return false;
        server.keyrings.set(me, { sealed, version: version + 1 });
        return true;
      },
      async keyStates(tripIds) {
        guard();
        if (!server.rotation) return null;
        return tripIds.flatMap((id) => {
          const state = server.keyStates.get(id);
          return state && isMember(id, me) ? [{ trip_id: id, ...state }] : [];
        });
      },
      async keyChain(tripId) {
        guard();
        if (!server.rotation) return null;
        if (!isMember(tripId, me)) return { steps: [], boxes: [] };
        return {
          steps: server.keySteps.filter((step) => step.trip_id === tripId),
          boxes: server.keyBoxes.filter((box) => box.trip_id === tripId && box.user_id === me),
        };
      },
      async rotateTripKey(tripId, epoch, previous, boxes) {
        guard();
        const creator = server.tables.trips.get(tripId)?.created_by as string;
        if (!isMember(tripId, me) || (creator !== me && isMember(tripId, creator))) throw denied();
        const state = server.keyStates.get(tripId);
        if (!state?.due || state.epoch !== epoch) return false;
        if (Object.keys(boxes).sort().join() !== membersOf(tripId).sort().join()) return false;
        server.keySteps.push({ trip_id: tripId, epoch: epoch + 1, previous, created_at: now() });
        Object.entries(boxes).forEach(([user_id, box]) => server.keyBoxes.push({ trip_id: tripId, epoch: epoch + 1, user_id, box }));
        server.keyStates.set(tripId, { epoch: epoch + 1, due: false });
        server.invites = server.invites.filter((invite) => invite.trip_id !== tripId);
        return true;
      },
      async myDevices() {
        guard();
        return server.devices[me]?.map((device, index) => ({ ...device, current: index === 0 })) ?? null;
      },
      async sharePosition(tripId, seconds, boxes) {
        guard();
        if (!server.sharing) return null;
        const viewers = Object.keys(boxes);
        if (!isMember(tripId, me) || viewers.some((id) => id === me || !isMember(tripId, id))) throw denied();
        server.positions = server.positions.filter((one) => one.trip_id !== tripId || one.user_id !== me || !viewers.includes(one.viewer_id));
        viewers.forEach((viewer_id) =>
          server.positions.push({ trip_id: tripId, user_id: me, viewer_id, box: boxes[viewer_id], ends: server.seconds + seconds, sent: server.seconds }),
        );
        return new Date(Date.now() + seconds * 1000).toISOString();
      },
      async movePosition(tripId, boxes) {
        guard();
        if (!isMember(tripId, me)) throw denied();
        const mine = livePositions(tripId).filter((one) => one.user_id === me);
        mine.forEach((one) => {
          if (boxes[one.viewer_id]) Object.assign(one, { box: boxes[one.viewer_id], sent: server.seconds });
        });
        return mine.map((one) => ({ viewer_id: one.viewer_id, left_seconds: one.ends - server.seconds }));
      },
      async tripPositions(tripId) {
        guard();
        if (!server.sharing) return null;
        if (!isMember(tripId, me)) throw denied();
        return livePositions(tripId)
          .filter((one) => one.user_id === me || one.viewer_id === me)
          .map(({ user_id, viewer_id, box, ends, sent }) => ({
            user_id, viewer_id, left_seconds: ends - server.seconds, age_seconds: server.seconds - sent, box: viewer_id === me ? box : null,
          }));
      },
      async stopPosition(tripId, viewers) {
        guard();
        server.positions = server.positions.filter(
          (one) => one.user_id !== me || (tripId !== null && one.trip_id !== tripId) || (viewers !== null && !viewers.includes(one.viewer_id)),
        );
      },
      async inviteExpiry(code) {
        guard();
        const invite = server.invites.find((item) => item.code === code && isMember(item.trip_id, me));
        return invite ? inviteUntil(invite) : null;
      },
      async saveCard(tripId, userId, sealed) {
        guard();
        if (userId !== me || !isMember(tripId, me)) throw denied();
        server.cards.set(`${tripId}/${userId}`, { trip_id: tripId, user_id: userId, sealed, updated_at: now() });
      },
      async selectWhere(name, column, values) {
        guard();
        if (name === 'trip_cards') {
          return [...server.cards.values()]
            .filter((card) => isMember(card.trip_id, me) && isMember(card.trip_id, card.user_id as string) && values.includes(String(card[column])))
            .map((card) => ({ ...card }));
        }
        if (name === 'trip_members') {
          return server.members
            .filter((m) => isMember(m.trip_id, me) && values.includes(String(m[column as keyof Member])))
            .map((m) => ({ ...m }) as RemoteRow);
        }
        if (name === 'trip_invites') {
          return server.invites
            .filter((invite) => isMember(invite.trip_id, me) && values.includes(String(invite[column as 'trip_id'])))
            .map(({ expired, ...invite }) => ({ ...invite, expires_at: inviteUntil({ expired }) }));
        }
        return [...tableOf(name).values()].filter(
          (row) => canSee(name, row, me) && values.includes(String(row[column])),
        );
      },
      async deleteMember(tripId, userId) {
        guard();
        if (!isMember(tripId, me)) return;
        const trip = server.tables.trips.get(tripId);
        if (trip?.created_by === userId) throw new RemoteFailure('creator', 'P0001', 400);
        if (!isMember(tripId, userId)) return;
        record('trip_members', userId, tripId, [userId]);
        server.members = server.members.filter((m) => !(m.trip_id === tripId && m.user_id === userId));
        // Quelqu'un est retiré par un autre : les invitations en cours sont annulées (il a pu les lire).
        if (server.rotation) {
          server.invites = server.invites.filter((invite) => invite.trip_id !== tripId);
          server.keyBoxes = server.keyBoxes.filter((box) => !(box.trip_id === tripId && box.user_id === userId));
          server.cards.delete(`${tripId}/${userId}`);
          if (trip?.sealed) server.keyStates.set(tripId, { epoch: server.keyStates.get(tripId)?.epoch ?? 0, due: true });
        }
        if (userId !== me) server.invites = server.invites.filter((invite) => invite.trip_id !== tripId);
      },
      async deletionsSince(since, limit) {
        guard();
        return server.deletions
          .filter((d) => d.audience.includes(me) && (!since || d.deleted_at > since))
          .slice(0, limit)
          .map(({ table_name, row_id, trip_id, deleted_at }) => ({ table_name, row_id, trip_id, deleted_at }));
      },
      async createInvite(tripId) {
        guard();
        if (!isMember(tripId, me)) throw new RemoteFailure('forbidden', '42501', 403);
        const known = server.invites.find((invite) => invite.trip_id === tripId && !invite.expired);
        if (known) return known.code;
        inviteSeed += 1;
        const code = makeInviteCode(Array.from({ length: 8 }, (_, i) => (inviteSeed * 53 + i * 37 + 11) % 256));
        server.invites.push({ code, trip_id: tripId, created_by: me });
        return code;
      },
      async cancelInvites(tripId) {
        guard();
        // Comme la règle du serveur : quelqu'un d'extérieur n'efface rien, sans erreur.
        if (isMember(tripId, me)) server.invites = server.invites.filter((invite) => invite.trip_id !== tripId);
      },
      async invitePreview(code): Promise<InvitePreview | null> {
        guard();
        inviteGuard(me);
        const invite = validInvite(code);
        const trip = invite && server.tables.trips.get(invite.trip_id);
        if (!trip) {
          inviteMiss(me);
          return null;
        }
        return {
          trip_id: trip.id as string,
          name: trip.name as string,
          destination: trip.destination as string,
          start_date: trip.start_date as string,
          end_date: trip.end_date as string,
          member_count: membersOf(trip.id as string).length,
          planned_guests: (trip.planned_guests as InvitePreview['planned_guests'] | undefined) ?? [],
          sealed: (trip.sealed as string | undefined) ?? null,
        };
      },
      async joinTrip(code, guestId) {
        guard();
        inviteGuard(me);
        const invite = validInvite(code);
        if (!invite) {
          // Code inconnu, expiré ou annulé : la base ne dit pas lequel, elle répond « rien ».
          inviteMiss(me);
          return null;
        }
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
          requireSealed('montage_clips', row);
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
      async uploadFile(storagePath, relativePath, _mimeType, key) {
        guard();
        if (!server.phoneFiles[me]?.has(relativePath)) return false;
        // Participant du voyage, dossier et nom autorisés, et jamais par-dessus le fichier d'un autre.
        const [tripId, ...rest] = storagePath.split('/');
        const uploader = server.files.get(storagePath);
        if (!isMember(tripId, me) || !isSharedFilePath(rest.join('/')) || (uploader && uploader !== me)) {
          throw new RemoteFailure('new row violates row-level security policy', null, 403);
        }
        server.files.set(storagePath, me);
        if (key) server.sealedFiles.set(storagePath, [...key].join());
        return true;
      },
      async myFiles() {
        guard();
        return [...server.files].filter(([, uploader]) => uploader === me).map(([path]) => path);
      },
      async myOrphanFiles() {
        guard();
        return [...server.files].filter(([path, uploader]) => uploader === me && !isCited(path)).map(([path]) => path);
      },
      async removeFiles(storagePaths) {
        guard();
        for (const path of storagePaths) {
          // Seul le déposant efface son fichier ; le reste est ignoré sans erreur (comme Supabase).
          if (server.files.get(path) !== me) continue;
          server.files.delete(path);
          server.removedFiles.push(path);
        }
      },
      async downloadFile(storagePath, relativePath, key) {
        guard();
        const phone = (server.phoneFiles[me] ??= new Set());
        if (phone.has(relativePath)) return false;
        const [tripId] = storagePath.split('/');
        // Règle « can_read_trip_file » : une ligne VISIBLE du même voyage cite ce fichier (et il faut
        // encore participer au voyage). Le déposant, lui, relit toujours son propre fichier.
        const cited =
          isMember(tripId, me) &&
          FILE_TABLES.some((name) =>
            [...server.tables[name].values()].some(
              (row) => row.trip_id === tripId && canSee(name, row, me) && filesCitedBy(row).includes(relativePath),
            ),
          );
        if (!cited && server.files.get(storagePath) !== me) throw new RemoteFailure('Object not found', null, 400);
        if (!server.files.has(storagePath)) throw new RemoteFailure('Object not found', null, 404);
        if ((key ? [...key].join() : undefined) !== server.sealedFiles.get(storagePath)) throw new RemoteFailure('unreadable file', null, 422);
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
