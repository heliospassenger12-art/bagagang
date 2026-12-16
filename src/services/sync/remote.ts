/**
 * Ce que le moteur de synchro demande au serveur. Une interface simple, pour pouvoir remplacer
 * Supabase par un faux serveur en mémoire dans les tests (`fakeRemote.ts`).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { RemoteRow } from '@/domain/sync';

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
  /** Rejoint le voyage d'une invitation ; renvoie l'identifiant du voyage. */
  joinTrip(code: string): Promise<string>;
  /** Être prévenu dès qu'une ligne change (temps réel) ; renvoie de quoi arrêter. */
  watch(onChange: () => void): () => void;
}

interface PostgrestLikeError {
  message: string;
  code?: string;
}

function fail(error: PostgrestLikeError | null, status?: number): void {
  if (error) throw new RemoteFailure(error.message, error.code ?? null, status ?? null);
}

const REALTIME_TABLES = ['trips', 'trip_members', 'expenses', 'sync_deletions'];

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
    async joinTrip(code) {
      const { data, error, status } = await client.rpc('join_trip', { p_code: code });
      fail(error, status);
      return data as string;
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
