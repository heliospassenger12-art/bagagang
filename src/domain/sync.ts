/**
 * Synchronisation entre téléphones : la partie PURE (sans réseau), testée.
 *
 * - Conversion d'une ligne de l'app (camelCase) en ligne de la base Supabase
 *   (snake_case) et retour.
 * - Ordre d'envoi des changements en attente (un voyage avant ses dépenses…).
 * - Remplacement de l'identifiant local de la personne par celui de son compte.
 * - Codes d'invitation.
 *
 * Le moteur qui parle au serveur est dans `src/services/sync/`.
 */
import { postcardDesignFiles, type PostcardDesign } from './postcards';
import { OPEN_END, oneWaySpanEnd } from './oneWay';
import { isSharedFilePath, sanitizeRemoteRow } from './remoteShape';
import type { ID, Montage, MontageClipEdit, MontageEdit, TableName, Tables } from './types';

/** Tables de l'app envoyées au serveur, dans l'ordre où il faut les créer. */
/**
 * Tables partagées entre téléphones, dans l'ordre d'envoi (une table avant celles qui la citent :
 * le voyage avant ses listes, la liste avant ses lignes, le billet avant son événement).
 */
export const SYNCED_TABLES = [
  'users',
  'profiles',
  'trips',
  'expenses',
  'subgroups',
  'checklists',
  'checklistItems',
  'tickets',
  'planEvents',
  'albums',
  'media',
  'messages',
  'postcards',
  'montages',
  'tripInterests',
] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];

/** Tables rangées dans un voyage (colonne `trip_id`). La fiche privée (`profiles`) suit la personne. */
export type TripTable = Exclude<SyncedTable, 'users' | 'profiles' | 'trips'>;
export const TRIP_TABLES = SYNCED_TABLES.filter(
  (table): table is TripTable => table !== 'users' && table !== 'profiles' && table !== 'trips',
);

/** Tables où l'on pose des marques personnelles sur la ligne d'un autre (`op: 'mine'`). */
export const MARK_TABLES: readonly SyncedTable[] = ['media', 'messages'];

/** Émojis sur lesquels `me` a réagi. */
export function myReactions(reactions: Record<string, readonly ID[]> | null | undefined, me: ID): string[] {
  return Object.entries(reactions ?? {})
    .filter(([, users]) => users.includes(me))
    .map(([emoji]) => emoji)
    .sort();
}

/** Champs qui citent un fichier du téléphone (chemin relatif), à copier vers les autres téléphones. */
export const FILE_FIELDS: Partial<Record<SyncedTable, readonly string[]>> = {
  tickets: ['file'],
  media: ['file', 'thumbnailFile'],
  messages: ['mediaFile', 'mediaThumbnailFile'],
  // Carte postale : images finales ; ses photos (copies) sont dans le dessin, voir `filesOf`.
  postcards: ['frontFile', 'backFile'],
  montages: ['resultFile', 'resultThumbnailFile'],
};

/**
 * Qui a créé les fichiers d'une ligne : lui seul les dépose dans le stockage en ligne (la base
 * refuse qu'une ligne cite le fichier déposé par quelqu'un d'autre, `protect_file_citation`).
 */
export const FILE_AUTHOR_FIELD: Partial<Record<SyncedTable, string>> = {
  tickets: 'ownerId',
  media: 'authorId',
  messages: 'senderId',
  postcards: 'ownerId',
  montages: 'ownerId',
};

export { SHARED_FILE_PATH, isSharedFilePath } from './remoteShape';

/**
 * Liens « en boucle » : un billet cite son événement qui cite le billet ; un album cite sa photo de
 * couverture qui est dans l'album. La ligne envoyée en premier part sans ce lien, puis avec.
 */
export const DEFERRED_LINKS: Partial<Record<SyncedTable, { field: string; target: SyncedTable }>> = {
  tickets: { field: 'planEventId', target: 'planEvents' },
  albums: { field: 'coverMediaId', target: 'media' },
};

/** Fichiers (chemins relatifs) cités par une ligne de l'app ; les adresses complètes sont ignorées. */
export function filesOf(table: SyncedTable, row: Record<string, unknown>): string[] {
  const named = (FILE_FIELDS[table] ?? []).map((field) => row[field]);
  const drawn = table === 'postcards' ? postcardDesignFiles(row.design as PostcardDesign | undefined) : [];
  return [...new Set([...named, ...drawn])].filter(isSharedFilePath);
}

/** Chemin du fichier dans le stockage en ligne : `<voyage>/<chemin relatif>`. */
export function storagePathOf(tripId: ID, relativePath: string): string {
  return `${tripId}/${relativePath}`;
}

/** Type d'un fichier d'après son extension (pour le stockage en ligne). */
export function mimeTypeOf(relativePath: string): string {
  const extension = relativePath.split('.').pop()?.toLowerCase() ?? '';
  const types: Record<string, string> = {
    pdf: 'application/pdf',
    pkpass: 'application/vnd.apple.pkpass',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    heic: 'image/heic',
    heif: 'image/heif',
    webp: 'image/webp',
    gif: 'image/gif',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    mp3: 'audio/mpeg',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
  };
  return types[extension] ?? 'application/octet-stream';
}

/**
 * Ce téléphone peut-il écrire cette ligne sur le serveur ? Copie des règles RLS de `schema.sql`,
 * pour ne pas envoyer ce que le serveur refuserait (le serveur revérifie de toute façon).
 * - listes, billets, planning : leur propriétaire ;
 * - lignes de liste, dépenses : tout participant qui les voit (le serveur tranche) ;
 * - sous-groupes : leur créateur ;
 * - albums : leur propriétaire ; photos et vidéos : leur auteur ou le propriétaire de l'album ;
 * - cartes postales et films : leur auteur ;
 * - goûts et envies du voyage : leur propriétaire ;
 * - messages : leur auteur, une fois le message parti (un message en attente reste sur le téléphone).
 */
export function canPushRow(
  table: TripTable,
  row: Record<string, unknown>,
  me: ID,
  albumOwnerId?: ID | null,
): boolean {
  switch (table) {
    case 'checklists':
    case 'tickets':
    case 'planEvents':
    case 'albums':
    case 'postcards':
    case 'montages':
      return row.ownerId === me;
    case 'media':
      // Son auteur, ou le propriétaire de l'album (il peut retirer une photo). Un favori mis sur la
      // photo d'un autre reste sur le téléphone.
      return row.authorId === me || (!!albumOwnerId && albumOwnerId === me);
    case 'subgroups':
      return row.createdBy === me;
    case 'tripInterests':
      // Goûts et envies : chacun n'écrit que SA ligne.
      return row.ownerId === me;
    case 'messages':
      return row.senderId === me && row.status === 'sent';
    case 'checklistItems':
    case 'expenses':
      return true;
    default:
      return false;
  }
}

export function isSyncedTable(table: TableName): table is SyncedTable {
  return (SYNCED_TABLES as readonly TableName[]).includes(table);
}

/** Nom de la table dans la base (`checklistItems` → `checklist_items`). */
export function remoteTableName(table: TableName): string {
  return camelToSnake(table);
}

export function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function snakeToCamel(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_match, letter: string) => letter.toUpperCase());
}

/** Champs de l'app qui n'existent pas comme colonne (gardés ailleurs dans la base). */
const LOCAL_ONLY_FIELDS: Partial<Record<TableName, readonly string[]>> = {
  // `Trip.memberIds` vit dans la table trip_members.
  // `Trip.oneWay` s'écrit dans `end_date` (`OPEN_END`).
  trips: ['memberIds', 'oneWay'],
  // Ce que chacun dit d'une étape : chez lui, dans sa carte scellée (`stepMarks.ts`).
  planEvents: ['voices', 'authored', 'heardAt'],
};

/** Colonnes numériques que la base peut renvoyer en texte (grands entiers, décimaux). */
const NUMERIC_FIELDS: Partial<Record<TableName, readonly string[]>> = {
  expenses: ['amountMinor', 'rateToBase'],
  media: ['sizeBytes'],
  profiles: ['carConsumptionL100', 'fuelPriceMinor', 'homeLatitude', 'homeLongitude'],
  montages: ['resultDurationMs'],
};

export type RemoteRow = Record<string, unknown>;

/** Ligne de l'app → ligne de la base. `undefined` devient `null` (colonne vidée). */
export function toRemoteRow<K extends SyncedTable>(table: K, row: Tables[K]): RemoteRow {
  const skip: readonly string[] = LOCAL_ONLY_FIELDS[table] ?? [];
  const out: RemoteRow = {};
  for (const [key, value] of Object.entries(row)) {
    // `sealed` : gardé par erreur par une ancienne version de l'app. Seul le chiffrement (`sealedRemote`) l'ajoute.
    if (skip.includes(key) || key === 'sealed') continue;
    out[camelToSnake(key)] = value === undefined ? null : value;
  }
  if (table === 'trips' && (row as Tables['trips']).oneWay) out.end_date = OPEN_END;
  if (table === 'trips' && out.mobility == null) out.mobility = 'ideas';
  if (table === 'trips' && out.planned_guests == null) out.planned_guests = [];
  // Les lignes d'avant la « boîte à envies » n'ont pas d'envies en vrac : la colonne n'accepte pas le vide.
  if (table === 'tripInterests' && out.ideas == null) out.ideas = [];
  if (table === 'tripInterests' && out.maybes == null) out.maybes = [];
  if (table === 'profiles') {
    if (out.airport_access_off == null) out.airport_access_off = false;
    if (out.themes == null) out.themes = [];
  }
  if (table === 'montages') {
    // Les réglages par média (légendes…) partent à part, dans `montage_clips` (voir `montageClipRows`).
    const { clips: _clips, ...edit } = (out.edit ?? {}) as Record<string, unknown>;
    out.edit = edit;
  }
  return out;
}

/**
 * Réglages par média d'un film → lignes de `montage_clips` (seulement les médias encore dans le
 * film). Le serveur ne les montre qu'à qui voit AUSSI le média : une légende peut le décrire.
 */
export function montageClipRows(montage: Montage): RemoteRow[] {
  const clips = montage.edit?.clips ?? {};
  return montage.mediaIds
    .filter((mediaId) => clips[mediaId] !== undefined)
    .map((mediaId) => {
      const clip = clips[mediaId] as MontageClipEdit;
      return {
        montage_id: montage.id,
        media_id: mediaId,
        trip_id: montage.tripId,
        owner_id: montage.ownerId,
        transition: clip.transition ?? null,
        caption: clip.caption ?? '',
        duration_ms: clip.durationMs ?? null,
      };
    });
}

/** Remet dans le film reçu les réglages par média que le serveur a bien voulu montrer. */
export function withMontageClips(montage: Montage, rows: readonly RemoteRow[]): Montage {
  const clips: Record<ID, MontageClipEdit> = {};
  for (const row of rows) {
    if (row.montage_id !== montage.id || typeof row.media_id !== 'string') continue;
    clips[row.media_id] = {
      transition: (row.transition as MontageClipEdit['transition']) ?? null,
      caption: typeof row.caption === 'string' ? row.caption : '',
      durationMs: row.duration_ms == null ? null : Number(row.duration_ms),
    };
  }
  return { ...montage, edit: { ...(montage.edit as MontageEdit), clips } };
}

/** Date et heure de la base (`…+00:00`) → format de l'app (`…Z`), pour comparer les dates entre elles. */
export function normalizeTimestamp(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const time = Date.parse(value);
  return Number.isNaN(time) ? value : new Date(time).toISOString();
}

/**
 * Ligne de la base → ligne de l'app. `synced_at` (propre à la synchro) est retiré. Pour un voyage,
 * `memberIds` n'est pas dans la ligne : l'appelant le fournit (liste des participants). Les champs
 * libres (JSON) et les chemins de fichiers passent par `sanitizeRemoteRow`.
 */
export function fromRemoteRow<K extends SyncedTable>(table: K, raw: RemoteRow, extra?: Partial<Tables[K]>): Tables[K] {
  const numeric: readonly string[] = NUMERIC_FIELDS[table] ?? [];
  const local: readonly string[] = LOCAL_ONLY_FIELDS[table] ?? [];
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    const camel = snakeToCamel(key);
    if (key === 'synced_at' || local.includes(camel)) continue;
    if (key.endsWith('_at')) out[camel] = normalizeTimestamp(value);
    else if (numeric.includes(camel) && value !== null) out[camel] = Number(value);
    else out[camel] = value;
  }
  if (table === 'trips') {
    out.oneWay = out.endDate === OPEN_END;
    if (out.oneWay) out.endDate = oneWaySpanEnd(String(out.startDate), String(out.destination ?? ''));
  }
  // Champs libres et chemins de fichiers remis en forme : la ligne a pu être écrite hors de l'app.
  return { ...sanitizeRemoteRow(table, out), ...extra } as Tables[K];
}

/** Heure de dernière écriture côté serveur d'une ligne reçue (pour avancer le curseur). */
export function syncedAtOf(raw: RemoteRow): string | null {
  const value = normalizeTimestamp(raw.synced_at);
  return typeof value === 'string' ? value : null;
}

/** Le plus récent de deux horodatages ISO (ou celui qui existe). */
export function laterOf(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return a > b ? a : b;
}

/**
 * Curseur de lecture avec une marge : une écriture commencée juste avant la dernière lecture peut
 * n'apparaître qu'après. On relit donc la dernière minute (sans danger : appliquer deux fois la
 * même ligne ne change rien).
 */
export function cursorWithMargin(cursor: string | null | undefined, marginMs = 60_000): string | null {
  if (!cursor) return null;
  const time = Date.parse(cursor);
  return Number.isNaN(time) ? null : new Date(time - marginMs).toISOString();
}

// ---------------------------------------------------------------------------
// Changements en attente d'envoi
// ---------------------------------------------------------------------------

export interface OutboxEntry {
  table: SyncedTable;
  id: ID;
  /**
   * `upsert` / `delete` : la ligne elle-même. `mine` : MES marques sur la ligne d'un autre (favori
   * sur sa photo, réaction et « lu » sur son message), envoyées par une fonction dédiée de la base.
   */
  op: 'upsert' | 'delete' | 'mine';
  /** Numéro d'ordre : distingue deux modifications successives d'une même ligne. */
  seq?: number;
  /** La ligne n'est encore JAMAIS partie d'ici : un message écrit sans réseau dit « en attente », pas « envoyé ». */
  fresh?: boolean;
}

export function outboxKey(entry: Pick<OutboxEntry, 'table' | 'id'> & { op?: OutboxEntry['op'] }): string {
  return entry.op === 'mine' ? `${entry.table}:${entry.id}:mine` : `${entry.table}:${entry.id}`;
}

/** Ajoute un changement ; le dernier changement d'une même ligne remplace le précédent (sans le faire passer pour déjà parti). */
export function enqueue(outbox: readonly OutboxEntry[], entry: OutboxEntry): OutboxEntry[] {
  const key = outboxKey(entry);
  const waiting = outbox.some((item) => outboxKey(item) === key && item.fresh);
  return [...outbox.filter((item) => outboxKey(item) !== key), waiting && entry.op === 'upsert' ? { ...entry, fresh: true } : entry];
}

/** Ce changement est parti (ou refusé pour de bon). Une modification faite pendant son envoi reste, mais la ligne est déjà partie une fois. */
export function dequeue(outbox: readonly OutboxEntry[], sent: OutboxEntry): OutboxEntry[] {
  const key = outboxKey(sent);
  return outbox.filter((item) => outboxKey(item) !== key || item.seq !== sent.seq).map((item) => (item.fresh && outboxKey(item) === key ? { ...item, fresh: false } : item));
}

/**
 * Envoyés après tout le reste, dans cet ordre : une photo part avec son fichier, et un film cite ses photos. Un message ou une
 * dépense n'attend donc pas la fin d'un album.
 */
export const SENT_LAST: readonly SyncedTable[] = ['media', 'montages'];

/**
 * Ordre d'envoi : d'abord les créations et modifications, des tables « parentes » vers les tables
 * « enfants » (personne → voyage → dépense), photos et films en dernier, puis mes marques (favoris, réactions,
 * « lu »), puis les suppressions dans l'ordre inverse.
 */
export function orderOutbox(outbox: readonly OutboxEntry[]): OutboxEntry[] {
  const rank = (table: SyncedTable) => (SENT_LAST.includes(table) ? SYNCED_TABLES.length + SENT_LAST.indexOf(table) : SYNCED_TABLES.indexOf(table));
  const upserts = outbox.filter((entry) => entry.op === 'upsert').sort((a, b) => rank(a.table) - rank(b.table));
  const marks = outbox.filter((entry) => entry.op === 'mine');
  const deletes = outbox.filter((entry) => entry.op === 'delete').sort((a, b) => rank(b.table) - rank(a.table));
  return [...upserts, ...marks, ...deletes];
}

/**
 * Erreur du serveur : faut-il réessayer plus tard (réseau coupé, serveur indisponible) ou
 * abandonner ce changement (refusé par les règles de la base : il ne passera jamais) ?
 */
export function remoteErrorAction(error: { code?: string | null; status?: number | null } | null): 'retry' | 'reject' {
  if (!error) return 'retry';
  const code = error.code ?? '';
  // Codes Postgres : 42501 = droit refusé, 23xxx = contrainte, 22xxx = donnée invalide, P0001 = refus d'un déclencheur.
  if (/^(42501|23\d{3}|22\d{3}|P0001)$/.test(code)) return 'reject';
  const status = error.status ?? 0;
  if (status === 401 || status === 403 || status === 409 || status === 422) return 'reject';
  return 'retry';
}

// ---------------------------------------------------------------------------
// Identifiant de compte
// ---------------------------------------------------------------------------

/**
 * Remplace partout un identifiant par un autre (l'identifiant local de la personne devient celui de
 * son compte). Les identifiants sont des UUID : une simple recherche-remplacement dans le texte est
 * sûre (deux UUID différents ne se confondent jamais).
 */
export function replaceIdEverywhere<T>(data: T, oldId: ID, newId: ID): T {
  if (oldId === newId) return data;
  return JSON.parse(JSON.stringify(data).split(oldId).join(newId)) as T;
}

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

/** Lettres et chiffres sans ambiguïté (ni 0/O, ni 1/I). */
export const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;

/**
 * Fabrique un code à partir d'octets aléatoires (au moins 8). En ligne, c'est la BASE qui fabrique
 * les codes (`create_invite`), jamais le téléphone ; cette fonction sert au faux serveur des tests.
 */
export function makeInviteCode(randomBytes: ArrayLike<number>): string {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    code += INVITE_ALPHABET[(randomBytes[i] ?? 0) % INVITE_ALPHABET.length];
  }
  return code;
}

/**
 * Code saisi ou collé → code propre, ou `null`. Accepte un lien complet (`…/rejoindre/ABCD2345`),
 * les minuscules, les espaces et tirets. Un caractère hors de l'alphabet (0, O, 1, I) est refusé.
 */
export function parseInviteCode(input: string): string | null {
  const fromLink = /rejoindre[/=]([A-Za-z0-9 -]+)/.exec(input);
  const raw = (fromLink ? fromLink[1] : input).toUpperCase().replace(/[\s-]/g, '');
  if (raw.length !== INVITE_CODE_LENGTH) return null;
  for (const char of raw) if (!INVITE_ALPHABET.includes(char)) return null;
  return raw;
}

/** Code affiché en deux groupes pour être dicté facilement : `ABCD-2345`. */
export function formatInviteCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/**
 * Lien d'invitation complet → son code et, pour un voyage chiffré, sa clé (`#k=…` sur le site, `?k=…`
 * dans l'app). `null` si ce n'est pas un code valable.
 */
export function parseInviteLink(input: string): { code: string; key: string | null } | null {
  const code = parseInviteCode(input);
  if (!code) return null;
  return { code, key: /[#?&]k=([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/.exec(input)?.[1] ?? null };
}

/** Un lien coupé en route (messagerie, copie partielle) : il a une fin, mais plus sa clé entière. Sans aucune fin, il est bon : voyage en clair. */
export function isCutInvite(link: string): boolean {
  return /[#?&][ik]=/.test(link) && !parseInviteLink(link)?.key;
}

/**
 * La fin d'un lien d'invitation : l'annonce du voyage (`inviteCard.ts`), puis sa clé. La clé en dernier : son dernier caractère est toujours une
 * lettre ou un chiffre, qu'aucune messagerie ne laisse tomber.
 */
export function inviteTail(key: string | null | undefined, card: string | null | undefined): string {
  return [card && `i=${card}`, key && `k=${key}`].filter(Boolean).join('&');
}

/** Lien d'invitation qui ouvre l'app (schéma `bagagang`). */
export function inviteAppLink(code: string, key?: string | null, card?: string | null): string {
  const tail = inviteTail(key, card);
  return `bagagang://rejoindre/${code}${tail ? `?${tail}` : ''}`;
}
