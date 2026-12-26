/**
 * Ce que le moteur de synchro demande au serveur. Une interface simple, pour pouvoir remplacer
 * Supabase par un faux serveur en mémoire dans les tests (`fakeRemote.ts`).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { File, UploadType } from 'expo-file-system';

import { base64ToBytes, utf8Decode } from '@/domain/bytes';
import type { AccountDevice } from '@/domain/devices';
import type { KeyStep } from '@/domain/keyBoxes';
import type { RemoteRow } from '@/domain/sync';
import { localFileAt } from '@/services/files';

import { openDownloadedFile, outgoingCopyOf } from './fileSeal';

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
  /** Voyage chiffré : le vrai nom, les dates… lisibles avec la clé du lien. */
  sealed?: string | null;
}

/** Où en est la clé d'un voyage : son numéro, et si quelqu'un est parti depuis. */
export interface KeyState {
  trip_id: string;
  epoch: number;
  due: boolean;
}

/** Un partage de position : qui montre, à qui, et la position fermée si elle est pour moi. */
export interface PositionRow {
  user_id: string;
  viewer_id: string;
  left_seconds: number;
  age_seconds: number;
  box: string | null;
}

export interface Remote {
  /**
   * La session gardée sur l'appareil est-elle bien celle de ce compte ? `gone` : plus de session, ou
   * celle d'un AUTRE compte (elle est alors effacée) ; `unknown` : le serveur ne répond pas.
   */
  checkSession(expectedUserId: string): Promise<'ok' | 'gone' | 'unknown'>;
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
  /** Retire un participant. (On n'AJOUTE jamais quelqu'un : on n'entre dans un voyage que par invitation.) */
  deleteMember(tripId: string, userId: string): Promise<void>;
  /** Suppressions enregistrées après `since`, visibles par la personne connectée. */
  deletionsSince(since: string | null, limit: number): Promise<RemoteDeletion[]>;
  /**
   * Code d'invitation du voyage, fabriqué PAR LE SERVEUR (le même tant qu'il reste valable plus de
   * 3 jours, sinon un nouveau ; il expire au bout de 30 jours). Réservé aux participants.
   */
  createInvite(tripId: string): Promise<string>;
  /** Annule tous les codes d'invitation du voyage. */
  cancelInvites(tripId: string): Promise<void>;
  /** Aperçu d'une invitation, ou `null` si le code n'existe pas ou a expiré. */
  invitePreview(code: string): Promise<InvitePreview | null>;
  /**
   * Rejoint le voyage d'une invitation (`guestId` : « C'est moi » parmi les personnes prévues).
   * `null` si le code n'existe pas ou a expiré. Après 10 mauvais codes en une heure, le serveur
   * refuse (`too-many`).
   */
  joinTrip(code: string, guestId?: string | null): Promise<string | null>;
  /** Met (ou retire) la photo d'un autre dans MES favoris. */
  setMediaFavorite(mediaId: string, on: boolean): Promise<void>;
  /** Mes réactions (liste complète) et mon « lu » sur le message d'un autre. */
  setMessageMarks(messageId: string, emojis: string[], read: boolean): Promise<void>;
  /**
   * Dépose un fichier du téléphone dans le stockage en ligne, chiffré avec `key` si elle est donnée.
   * `false` s'il n'est pas sur le téléphone.
   */
  uploadFile(storagePath: string, relativePath: string, mimeType: string, key?: Uint8Array | null): Promise<boolean>;
  /** Copie un fichier du stockage en ligne sur le téléphone (déchiffré avec `key`) ; `false` s'il y était déjà. */
  downloadFile(storagePath: string, relativePath: string, key?: Uint8Array | null): Promise<boolean>;
  /** Version du chiffrement que la base sait garder ; 0 si elle n'est pas encore à jour. */
  sealingVersion(): Promise<number>;
  /** Mon trousseau en ligne (illisible sans mon code de secours). */
  loadKeyring(): Promise<{ sealed: string; version: number } | null>;
  /** Enregistre le trousseau, si personne ne l'a changé depuis `version` (0 : il n'y en avait pas). */
  storeKeyring(sealed: string, version: number): Promise<boolean>;
  /** Dépose mes coordonnées chiffrées pour un voyage. */
  saveCard(tripId: string, userId: string, sealed: string): Promise<void>;
  /** État des clés de ces voyages ; `null` si la base n'est pas encore à jour. */
  keyStates(tripIds: string[]): Promise<KeyState[] | null>;
  /** Changements de clé d'un voyage et MES enveloppes ; `null` si la base n'est pas encore à jour. */
  keyChain(tripId: string): Promise<{ steps: KeyStep[]; boxes: { epoch: number; box: string }[] } | null>;
  /** Change la clé. `false` : un autre téléphone est passé avant, ou les participants viennent de changer. */
  rotateTripKey(tripId: string, epoch: number, previous: string, boxes: Record<string, string>): Promise<boolean>;
  /** Appareils connectés à mon compte ; `null` si la base n'est pas encore à jour. */
  myDevices(): Promise<(AccountDevice & { current: boolean })[] | null>;
  /** Partage ma position avec ces personnes (une enveloppe chacune) ; heure de fin, ou `null` si la base n'est pas à jour. */
  sharePosition(tripId: string, seconds: number, boxes: Record<string, string>): Promise<string | null>;
  /** Ma nouvelle position. Ne rouvre jamais un partage arrêté ; renvoie ceux qui restent. */
  movePosition(tripId: string, boxes: Record<string, string>): Promise<{ viewer_id: string; left_seconds: number }[]>;
  /** Les positions que je vois et mes partages ; `null` si la base n'est pas encore à jour. */
  tripPositions(tripId: string): Promise<PositionRow[] | null>;
  /** Arrête mes partages (`tripId` vide : partout ; `viewers` vide : avec tous) et efface ma position. */
  stopPosition(tripId: string | null, viewers: string[] | null): Promise<void>;
  /** Fin de validité d'un code d'invitation. */
  inviteExpiry(code: string): Promise<string | null>;
  /** Chemins (dans le stockage en ligne) de tous les fichiers que J'AI déposés. */
  myFiles(): Promise<string[]>;
  /** Parmi mes fichiers, ceux que plus aucune ligne ne cite depuis au moins un jour. */
  myOrphanFiles(): Promise<string[]>;
  /** Efface des fichiers du stockage en ligne (seuls ceux que j'ai déposés partent vraiment). */
  removeFiles(storagePaths: string[]): Promise<void>;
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
const REMOVE_BATCH = 100;

/** Table ou fonction inconnue de la base : mise à jour pas encore faite. */
function isAbsent(error: PostgrestLikeError | null): boolean {
  return !!error && ['PGRST202', 'PGRST205', '42P01', '42883'].includes(error.code ?? '');
}

/** Le numéro de session écrit dans le jeton de connexion. */
function sessionIdOf(token: string | undefined): string | null {
  const bytes = base64ToBytes((token?.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'));
  try {
    const id = bytes && (JSON.parse(utf8Decode(bytes)) as { session_id?: unknown }).session_id;
    return typeof id === 'string' ? id : null;
  } catch {
    return null;
  }
}

/** Le vrai serveur : Supabase (PostgREST + Realtime). */
export function supabaseRemote(client: SupabaseClient): Remote {
  return {
    async checkSession(expectedUserId) {
      const { data, error } = await client.auth.getSession();
      if (data.session?.user.id === expectedUserId) return 'ok';
      if (data.session) {
        // Session d'un autre compte : elle ne doit pas servir à envoyer les données de celui-ci.
        await client.auth.signOut({ scope: 'local' });
        return 'gone';
      }
      return error && (!error.status || error.name === 'AuthRetryableFetchError') ? 'unknown' : 'gone';
    },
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
    async createInvite(tripId) {
      const { data, error, status } = await client.rpc('create_invite', { p_trip_id: tripId });
      fail(error, status);
      if (typeof data !== 'string' || data === '') throw new RemoteFailure('no invite code', null, status);
      return data;
    },
    async cancelInvites(tripId) {
      const { error, status } = await client.from('trip_invites').delete().eq('trip_id', tripId);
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
      return typeof data === 'string' && data !== '' ? data : null;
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
    async uploadFile(storagePath, relativePath, mimeType, key) {
      const source = localFileAt(relativePath);
      if (!source?.exists) return false;
      const file = await outgoingCopyOf(source, key);
      const { data, error } = await client.storage.from(BUCKET).createSignedUploadUrl(storagePath, { upsert: true });
      if (error) {
        file.delete();
        throw new RemoteFailure(error.message, null, statusOf(error));
      }
      let result;
      try {
        result = await file.upload(data.signedUrl, {
          httpMethod: 'PUT',
          uploadType: UploadType.BINARY_CONTENT,
          headers: { 'content-type': mimeType, 'x-upsert': 'true' },
        });
      } catch (failure) {
        throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
      } finally {
        if (file.exists) file.delete();
      }
      if (result.status >= 300) throw new RemoteFailure(`upload ${result.status}`, null, result.status);
      return true;
    },
    async downloadFile(storagePath, relativePath, key) {
      const file = localFileAt(relativePath);
      if (!file || file.exists) return false;
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(storagePath, 300);
      if (error) throw new RemoteFailure(error.message, null, statusOf(error));
      if (key) {
        // Fichier abîmé ou pas chiffré avec cette clé : il n'est pas rangé, on réessaiera plus tard.
        if (!(await openDownloadedFile(data.signedUrl, file, key))) throw new RemoteFailure('unreadable file', null, 422);
        return true;
      }
      try {
        await File.downloadFileAsync(data.signedUrl, file);
      } catch (failure) {
        throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
      }
      return true;
    },
    async sealingVersion() {
      const { data, error, status } = await client.rpc('sealing_version');
      // Fonction absente : base pas encore à jour, tout marche comme avant.
      if (error?.code === 'PGRST202') return 0;
      fail(error, status);
      return Number(data) || 0;
    },
    async loadKeyring() {
      const { data, error, status } = await client.from('keyrings').select('sealed, version');
      fail(error, status);
      const [row] = (data ?? []) as { sealed: string; version: number }[];
      return row ?? null;
    },
    async storeKeyring(sealed, version) {
      const { data, error, status } = await client.rpc('store_keyring', { p_sealed: sealed, p_version: version });
      fail(error, status);
      return data === true;
    },
    async saveCard(tripId, userId, sealed) {
      const { error, status } = await client
        .from('trip_cards')
        .upsert({ trip_id: tripId, user_id: userId, sealed }, { onConflict: 'trip_id,user_id' });
      fail(error, status);
    },
    async keyStates(tripIds) {
      const { data, error, status } = await client.from('trip_key_state').select('trip_id, epoch, due').in('trip_id', tripIds);
      if (isAbsent(error)) return null;
      fail(error, status);
      return (data ?? []) as KeyState[];
    },
    async keyChain(tripId) {
      const steps = await client.from('trip_keys').select('epoch, previous, created_at').eq('trip_id', tripId);
      if (isAbsent(steps.error)) return null;
      fail(steps.error, steps.status);
      const boxes = await client.from('trip_key_boxes').select('epoch, box').eq('trip_id', tripId);
      fail(boxes.error, boxes.status);
      return { steps: (steps.data ?? []) as KeyStep[], boxes: (boxes.data ?? []) as { epoch: number; box: string }[] };
    },
    async rotateTripKey(tripId, epoch, previous, boxes) {
      const { data, error, status } = await client.rpc('rotate_trip_key', {
        p_trip_id: tripId,
        p_epoch: epoch,
        p_previous: previous,
        p_boxes: boxes,
      });
      fail(error, status);
      return data === true;
    },
    async myDevices() {
      const { data, error, status } = await client.rpc('my_devices');
      if (isAbsent(error)) return null;
      fail(error, status);
      const mine = sessionIdOf((await client.auth.getSession()).data.session?.access_token);
      return ((data ?? []) as { id: string; created_at: string; user_agent: string | null }[]).map((row) => ({
        id: row.id,
        since: row.created_at,
        userAgent: row.user_agent ?? '',
        current: row.id === mine,
      }));
    },
    async sharePosition(tripId, seconds, boxes) {
      const { data, error, status } = await client.rpc('share_position', { p_trip_id: tripId, p_seconds: seconds, p_boxes: boxes });
      if (isAbsent(error)) return null;
      fail(error, status);
      return data as string;
    },
    async movePosition(tripId, boxes) {
      const { data, error, status } = await client.rpc('move_position', { p_trip_id: tripId, p_boxes: boxes });
      fail(error, status);
      return (data ?? []) as { viewer_id: string; left_seconds: number }[];
    },
    async tripPositions(tripId) {
      const { data, error, status } = await client.rpc('trip_positions', { p_trip_id: tripId });
      if (isAbsent(error)) return null;
      fail(error, status);
      return (data ?? []) as PositionRow[];
    },
    async stopPosition(tripId, viewers) {
      const { error, status } = await client.rpc('stop_position', { p_trip_id: tripId, p_viewers: viewers });
      if (isAbsent(error)) return;
      fail(error, status);
    },
    async inviteExpiry(code) {
      const { data, error, status } = await client.from('trip_invites').select('expires_at').eq('code', code).maybeSingle();
      fail(error, status);
      return (data as { expires_at: string } | null)?.expires_at ?? null;
    },
    async myFiles() {
      const { data, error, status } = await client.rpc('my_files');
      fail(error, status);
      return ((data ?? []) as unknown[]).filter((name): name is string => typeof name === 'string');
    },
    async myOrphanFiles() {
      const { data, error, status } = await client.rpc('my_orphan_files');
      fail(error, status);
      return ((data ?? []) as unknown[]).filter((name): name is string => typeof name === 'string');
    },
    async removeFiles(storagePaths) {
      // Par paquets : une seule demande trop longue serait refusée.
      for (let start = 0; start < storagePaths.length; start += REMOVE_BATCH) {
        const { error } = await client.storage.from(BUCKET).remove(storagePaths.slice(start, start + REMOVE_BATCH));
        if (error) throw new RemoteFailure(error.message, null, statusOf(error));
      }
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
