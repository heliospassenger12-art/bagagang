/**
 * Ce que le moteur de synchro demande au serveur. Une interface simple, pour pouvoir remplacer
 * Supabase par un faux serveur en mémoire dans les tests (`fakeRemote.ts`).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { File, UploadType } from 'expo-file-system';

import type { RemoteRow } from '@/domain/sync';
import { localFileAt } from '@/services/files';

/** Échec d'un appel au serveur, avec le code Postgres ou HTTP quand il existe. */
export class RemoteFailure extends Error {
  code: string | null;
  status: number | null;

  constructor(message: string, code: string | null = null, status: number | null = null) {
    super(message);
    this.name = 'RemoteFailure';
    this.code = code;
    this.status = status;
  }
}

export interface RemoteDeletion {
  table_name: string;
  row_id: string;
  trip_id: string | null;
  deleted_at: string;
}

export interface InvitePreview {
  trip_id: string;
  name: string;
  destination: string;
  start_date: string;
  end_date: string;
  member_count: number;
  /** Personnes prévues par le créateur, pour dire « C'est moi » en rejoignant. */
  planned_guests: { id: string; name: string }[] | null;
}

export interface Remote {
  /**
   * Enregistre une ligne : la modifie si elle existe, sinon la crée. (Pas d'« upsert » : la base
   * vérifie la règle de CRÉATION même quand la ligne existe, ce qui refuserait à un participant de
   * modifier la dépense commune d'un autre.)
   */
  save(table: string, row: RemoteRow): Promise<void>;
  /** Supprime des lignes par identifiant (sans erreur si elles n'existent plus). */
  deleteByIds(table: string, ids: string[]): Promise<void>;
  /** Lignes écrites après `since` (heure serveur), de la plus ancienne à la plus récente. */
  selectSince(table: string, since: string | null, limit: number): Promise<RemoteRow[]>;
  /** Lignes dont la colonne vaut l'une des valeurs (ex. toutes les dépenses d'un voyage). */
  selectWhere(table: string, column: string, values: string[]): Promise<RemoteRow[]>;
  /** Ajoute des participants (sans erreur s'ils y sont déjà). */
  insertMembers(rows: { trip_id: string; user_id: string; position: number }[]): Promise<void>;
  /** Retire un participant. */
  deleteMember(tripId: string, userId: string): Promise<void>;
  /** Suppressions enregistrées après `since`, visibles par la personne connectée. */
  deletionsSince(since: string | null, limit: number): Promise<RemoteDeletion[]>;
  /** Crée un code d'invitation. */
  insertInvite(row: { code: string; trip_id: string; created_by: string }): Promise<void>;
  /** Aperçu d'une invitation, ou `null` si le code n'existe pas. */
  invitePreview(code: string): Promise<InvitePreview | null>;
  /** Rejoint le voyage d'une invitation (`guestId` : « C'est moi » parmi les personnes prévues). */
  joinTrip(code: string, guestId?: string | null): Promise<string>;
  /** Met (ou retire) la photo d'un autre dans MES favoris. */
  setMediaFavorite(mediaId: string, on: boolean): Promise<void>;
  /** Mes réactions (liste complète) et mon « lu » sur le message d'un autre. */
  setMessageMarks(messageId: string, emojis: string[], read: boolean): Promise<void>;
  /** Dépose un fichier du téléphone dans le stockage en ligne. `false` s'il n'est pas sur le téléphone. */
  uploadFile(storagePath: string, relativePath: string, mimeType: string): Promise<boolean>;
  /** Copie un fichier du stockage en ligne sur le téléphone ; `false` s'il y était déjà. */
  downloadFile(storagePath: string, relativePath: string): Promise<boolean>;
  /**
   * Remplace les réglages par média (légendes…) d'un film par ceux donnés : table `montage_clips`,
   * lisible seulement par qui voit aussi le média. Réservé à l'auteur du film.
   */
  replaceMontageClips(montageId: string, rows: RemoteRow[]): Promise<void>;
  /** Être prévenu dès qu'une ligne change (temps réel) ; renvoie de quoi arrêter. */
  watch(onChange: () => void): () => void;
}

interface PostgrestLikeError {
  message: string;
  code?: string;
}

/** Code HTTP d'une erreur du stockage, quand il est connu. */
function statusOf(error: unknown): number | null {
  const status = (error as { statusCode?: unknown; status?: unknown }).statusCode ?? (error as { status?: unknown }).status;
  const value = Number(status);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function fail(error: PostgrestLikeError | null, status?: number): void {
  if (error) throw new RemoteFailure(error.message, error.code ?? null, status ?? null);
}

const REALTIME_TABLES = [
  'trips',
  'trip_members',
  'expenses',
  'subgroups',
  'checklists',
  'checklist_items',
  'tickets',
  'plan_events',
  'albums',
  'media',
  'messages',
  'postcards',
  'montages',
  'trip_interests',
  'profiles',
  'sync_deletions',
];

/** Bucket privé du stockage en ligne (`supabase/schema.sql`, « Fichiers partagés »). */
const BUCKET = 'escale';

/** Le vrai serveur : Supabase (PostgREST + Realtime). */
export function supabaseRemote(client: SupabaseClient): Remote {
  return {
    async save(table, row) {
      const { id, ...rest } = row;
      const updated = await client.from(table).update(rest).eq('id', id as string).select('id');
      fail(updated.error, updated.status);
      if ((updated.data ?? []).length > 0) return;
      const inserted = await client.from(table).insert(row);
      fail(inserted.error, inserted.status);
    },
    async deleteByIds(table, ids) {
      if (ids.length === 0) return;
      const { error, status } = await client.from(table).delete().in('id', ids);
      fail(error, status);
    },
    async selectSince(table, since, limit) {
      let query = client.from(table).select('*').order('synced_at', { ascending: true }).limit(limit);
      if (since) query = query.gt('synced_at', since);
      const { data, error, status } = await query;
      fail(error, status);
      return (data ?? []) as RemoteRow[];
    },
    async selectWhere(table, column, values) {
      if (values.length === 0) return [];
      const { data, error, status } = await client.from(table).select('*').in(column, values);
      fail(error, status);
      return (data ?? []) as RemoteRow[];
    },
    async insertMembers(rows) {
      if (rows.length === 0) return;
      const { error, status } = await client
        .from('trip_members')
        .upsert(rows, { onConflict: 'trip_id,user_id', ignoreDuplicates: true });
      fail(error, status);
    },
    async deleteMember(tripId, userId) {
      const { error, status } = await client.from('trip_members').delete().eq('trip_id', tripId).eq('user_id', userId);
      fail(error, status);
    },
    async deletionsSince(since, limit) {
      let query = client
        .from('sync_deletions')
        .select('table_name, row_id, trip_id, deleted_at')
        .order('deleted_at', { ascending: true })
        .limit(limit);
      if (since) query = query.gt('deleted_at', since);
      const { data, error, status } = await query;
      fail(error, status);
      return (data ?? []) as RemoteDeletion[];
    },
    async insertInvite(row) {
      const { error, status } = await client.from('trip_invites').insert(row);
      fail(error, status);
    },
    async invitePreview(code) {
      const { data, error, status } = await client.rpc('invite_preview', { p_code: code });
      fail(error, status);
      const rows = (data ?? []) as InvitePreview[];
      return rows[0] ?? null;
    },
    async joinTrip(code, guestId) {
      const { data, error, status } = await client.rpc('join_trip', { p_code: code, p_guest_id: guestId ?? null });
      fail(error, status);
      return data as string;
    },
    async setMediaFavorite(mediaId, on) {
      const { error, status } = await client.rpc('set_media_favorite', { p_media_id: mediaId, p_on: on });
      fail(error, status);
    },
    async setMessageMarks(messageId, emojis, read) {
      const { error, status } = await client.rpc('set_my_message_marks', {
        p_message_id: messageId,
        p_emojis: emojis,
        p_read: read,
      });
      fail(error, status);
    },
    async uploadFile(storagePath, relativePath, mimeType) {
      const file = localFileAt(relativePath);
      if (!file?.exists) return false;
      const { data, error } = await client.storage.from(BUCKET).createSignedUploadUrl(storagePath, { upsert: true });
      if (error) throw new RemoteFailure(error.message, null, statusOf(error));
      let result;
      try {
        result = await file.upload(data.signedUrl, {
          httpMethod: 'PUT',
          uploadType: UploadType.BINARY_CONTENT,
          headers: { 'content-type': mimeType, 'x-upsert': 'true' },
        });
      } catch (failure) {
        throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
      }
      if (result.status >= 300) throw new RemoteFailure(`upload ${result.status}`, null, result.status);
      return true;
    },
    async downloadFile(storagePath, relativePath) {
      const file = localFileAt(relativePath);
      if (!file || file.exists) return false;
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(storagePath, 300);
      if (error) throw new RemoteFailure(error.message, null, statusOf(error));
      try {
        await File.downloadFileAsync(data.signedUrl, file);
      } catch (failure) {
        throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
      }
      return true;
    },
    async replaceMontageClips(montageId, rows) {
      const keep = rows.map((row) => row.media_id as string);
      let removal = client.from('montage_clips').delete().eq('montage_id', montageId);
      if (keep.length > 0) removal = removal.not('media_id', 'in', `(${keep.join(',')})`);
      const removed = await removal;
      fail(removed.error, removed.status);
      if (rows.length === 0) return;
      const saved = await client.from('montage_clips').upsert(rows, { onConflict: 'montage_id,media_id' });
      fail(saved.error, saved.status);
    },
    watch(onChange) {
      const channel = client.channel('bagagang-sync');
      REALTIME_TABLES.forEach((table) => {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange());
      });
      channel.subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}
