/**
 * Chiffrement de bout en bout : la partie PURE (sans réseau ni téléphone), testée.
 *
 * Principe : avant de partir au serveur, le contenu d'une ligne est chiffré avec la clé du voyage,
 * que seuls les participants ont. Le serveur ne garde que ce dont il a besoin pour appliquer les
 * règles d'accès (`CLEAR_COLUMNS`) ; tout le reste est remplacé par une valeur neutre.
 *
 * - Chiffre : XChaCha20-Poly1305 (bibliothèque « noble », auditée, sans dépendance). Un tirage au sort
 *   de 24 octets à chaque écriture.
 * - Chaque texte chiffré est LIÉ à sa table, sa ligne et son voyage : le serveur ne peut ni le modifier,
 *   ni le recopier dans une autre ligne, sans que le téléphone s'en aperçoive.
 * - Une colonne inconnue de cette liste est chiffrée d'office : oublier d'en classer une ne la montre pas.
 *
 * Ce qui reste visible du serveur : qui participe à quel voyage, qui voit quoi, les heures d'écriture,
 * les réactions et « lu » du chat, la taille des fichiers. Voir docs/CHIFFREMENT-BOUT-EN-BOUT.md.
 */
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { cleanAvatar } from './avatar/options';
import { base64ToBytes, bytesToBase64, utf8Decode, utf8Encode } from './bytes';
import { tooDeep } from './depth';
import { checkedCard, checkedSecret } from './sealedShape';

type Row = Record<string, unknown>;
export type RandomBytes = (count: number) => Uint8Array;

export const KEY_BYTES = 32;
const NONCE_BYTES = 24;
const TAG_BYTES = 16;
export const SEAL_PREFIX = 'bg2:';
/** Le contenu est complété par des espaces jusqu'à un multiple de ce nombre : « oui » et « non » ont la même taille. */
const PADDING = 128;

// ---------------------------------------------------------------------------
// Textes chiffrés
// ---------------------------------------------------------------------------

/** Tirage au sort vérifié : jamais de clé faible si le générateur de l'appareil est en panne. */
export function drawBytes(random: RandomBytes, count: number): Uint8Array {
  const bytes = random(count);
  if (!(bytes instanceof Uint8Array) || bytes.length !== count || bytes.every((byte) => byte === 0)) {
    throw new Error('tirage au sort impossible');
  }
  return bytes;
}

/** `context` : à quoi appartient ce texte. Il faut donner le même pour le relire. */
export function sealText(text: string, key: Uint8Array, context: string, random: RandomBytes): string {
  const bytes = utf8Encode(text);
  const padded = new Uint8Array(Math.ceil((bytes.length + 1) / PADDING) * PADDING).fill(32);
  padded.set(bytes);
  const nonce = drawBytes(random, NONCE_BYTES);
  const sealed = xchacha20poly1305(key, nonce, utf8Encode(context)).encrypt(padded);
  const out = new Uint8Array(NONCE_BYTES + sealed.length);
  out.set(nonce);
  out.set(sealed, NONCE_BYTES);
  return SEAL_PREFIX + bytesToBase64(out);
}

/** Le texte (suivi d'espaces), ou `null` : mauvaise clé, texte modifié ou venu d'ailleurs. */
export function openText(sealed: unknown, key: Uint8Array, context: string): string | null {
  if (typeof sealed !== 'string' || !sealed.startsWith(SEAL_PREFIX)) return null;
  const bytes = base64ToBytes(sealed.slice(SEAL_PREFIX.length));
  if (!bytes || bytes.length < NONCE_BYTES + TAG_BYTES) return null;
  try {
    const plain = xchacha20poly1305(key, bytes.subarray(0, NONCE_BYTES), utf8Encode(context)).decrypt(
      bytes.subarray(NONCE_BYTES),
    );
    return utf8Decode(plain);
  } catch {
    return null;
  }
}

export function sealJson(value: unknown, key: Uint8Array, context: string, random: RandomBytes): string {
  return sealText(JSON.stringify(value), key, context, random);
}

/** L'objet chiffré, ou `null` (contenu imbriqué à l'excès compris : `depth.ts`). */
export function openJson(sealed: unknown, key: Uint8Array, context: string): Row | null {
  const text = openText(sealed, key, context);
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null && !Array.isArray(value) && !tooDeep(value) ? (value as Row) : null;
  } catch {
    return null;
  }
}

/** À quoi appartient un texte chiffré (voir `sealText`). */
export function sealContext(kind: string, id: string, scope: string): string {
  return `bagagang/2/${kind}/${id}/${scope}`;
}

// ---------------------------------------------------------------------------
// Clés
// ---------------------------------------------------------------------------

export function newKey(random: RandomBytes): Uint8Array {
  return drawBytes(random, KEY_BYTES);
}

/** Clé → texte qui passe dans une adresse (43 caractères, ni « + » ni « / »). */
export function keyToText(key: Uint8Array): string {
  return bytesToBase64(key).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function keyFromText(text: unknown): Uint8Array | null {
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(text)) return null;
  const bytes = base64ToBytes(text.replace(/-/g, '+').replace(/_/g, '/'));
  return bytes?.length === KEY_BYTES ? bytes : null;
}

/** Clé d'UN fichier, tirée de la clé du voyage et du chemin : ouvrir un fichier n'ouvre pas les autres. */
export function fileKey(tripKey: Uint8Array, storagePath: string): Uint8Array {
  return hkdf(sha256, tripKey, utf8Encode('bagagang/fichier/v1'), utf8Encode(storagePath), KEY_BYTES);
}

/** Sans 0/O ni 1/I/L… le même alphabet que les codes d'invitation. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const RECOVERY_LENGTH = 24;

/**
 * Code de secours : 24 caractères tirés au sort par l'app (120 bits). Aucun ordinateur ne peut l'essayer
 * au hasard : pas besoin d'un calcul lent comme pour un mot de passe choisi par une personne.
 */
export function newRecoveryCode(random: RandomBytes): string {
  return Array.from(drawBytes(random, RECOVERY_LENGTH), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
}

/** Code tapé ou collé → code propre, ou `null`. */
export function parseRecoveryCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[\s-]/g, '');
  return raw.length === RECOVERY_LENGTH && [...raw].every((char) => CODE_ALPHABET.includes(char)) ? raw : null;
}

/** `ABCD-EFGH-…`, plus facile à recopier. */
export function formatRecoveryCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

export function recoveryKey(code: string, userId: string): Uint8Array {
  return hkdf(sha256, utf8Encode(code), utf8Encode(userId), utf8Encode('bagagang/secours/v1'), KEY_BYTES);
}

/** Le trousseau d'une personne : sa clé à elle (fiche privée) et celle de chacun de ses voyages. */
export interface Keyring {
  self: string;
  trips: Record<string, string>;
  /** Numéro de la clé de chaque voyage (absent : jamais changée) : entre deux clés, la plus récente gagne. */
  epochs?: Record<string, number>;
}

export function sealKeyring(keyring: Keyring, code: string, userId: string, random: RandomBytes): string {
  return sealJson(keyring, recoveryKey(code, userId), sealContext('keyring', userId, userId), random);
}

export function openKeyring(sealed: unknown, code: string, userId: string): Keyring | null {
  const value = openJson(sealed, recoveryKey(code, userId), sealContext('keyring', userId, userId));
  if (!value || !keyFromText(value.self) || typeof value.trips !== 'object' || value.trips === null) return null;
  const trips: Record<string, string> = {};
  for (const [id, key] of Object.entries(value.trips)) if (keyFromText(key)) trips[id] = key as string;
  const epochs: Record<string, number> = {};
  for (const [id, epoch] of Object.entries((value.epochs as object | null | undefined) ?? {})) {
    if (trips[id] && Number.isSafeInteger(epoch) && epoch > 0) epochs[id] = epoch;
  }
  return { self: value.self as string, trips, epochs };
}

// ---------------------------------------------------------------------------
// Lignes
// ---------------------------------------------------------------------------

const COMMON = ['id', 'created_at', 'updated_at', 'synced_at', 'sealed'];
const SHARED = [...COMMON, 'trip_id', 'owner_id', 'visibility', 'shared_with'];

/**
 * Colonnes laissées en clair : ce dont la base a besoin pour ses règles (qui voit quoi, quel fichier
 * appartient à qui) ou qu'elle modifie elle-même. TOUT le reste est chiffré.
 */
export const CLEAR_COLUMNS: Record<string, readonly string[]> = {
  // `planned_guests` : chaque prénom y est chiffré à part (`join_trip` retire une place par son identifiant).
  trips: [...COMMON, 'created_by', 'mobility', 'base_currency', 'planned_guests'],
  expenses: SHARED,
  subgroups: [...COMMON, 'trip_id', 'created_by', 'member_ids'],
  checklists: SHARED,
  checklist_items: [...COMMON, 'trip_id', 'checklist_id', 'added_by'],
  tickets: [...SHARED, 'file', 'file_kind', 'plan_event_id'],
  plan_events: [...SHARED, 'ticket_id', 'attendee_mode', 'attendee_subgroup_id', 'attendee_ids'],
  albums: [...SHARED, 'cover_media_id'],
  media: [...COMMON, 'trip_id', 'album_id', 'author_id', 'file', 'thumbnail_file', 'favorite_by'],
  messages: [
    ...COMMON, 'trip_id', 'sender_id', 'media_file', 'media_thumbnail_file', 'reply_to_id', 'reactions', 'read_by', 'status',
  ],
  postcards: [...SHARED, 'front_file', 'back_file'],
  montages: [...SHARED, 'media_ids', 'result_file', 'result_thumbnail_file'],
  montage_clips: ['montage_id', 'media_id', 'trip_id', 'owner_id', 'sealed'],
  trip_interests: SHARED,
  profiles: [...COMMON, 'user_id'],
};

/**
 * Colonnes en clair que la base LIT mais que personne ne doit pouvoir changer sans la clé : une copie est
 * scellée avec le contenu (`BIND`) et comparée à l'ouverture. Sans cela, un serveur malhonnête pourrait
 * attribuer un message à quelqu'un d'autre, changer la devise des comptes ou échanger deux fichiers.
 */
export const BOUND_COLUMNS: Record<string, readonly string[]> = {
  trips: ['base_currency'],
  checklist_items: ['checklist_id', 'added_by'],
  tickets: ['file', 'file_kind'],
  media: ['album_id', 'author_id', 'file', 'thumbnail_file'],
  messages: ['sender_id', 'media_file', 'media_thumbnail_file'],
  postcards: ['front_file', 'back_file'],
  montages: ['result_file', 'result_thumbnail_file'],
};
const BIND = '_lie';

/** Colonnes qu'une écriture non chiffrée (la base elle-même) peut changer ; recopiées dans `require_sealed`. */
export function unsealedWritable(table: string): string[] {
  return CLEAR_COLUMNS[table].filter((column) => column !== 'sealed' && !BOUND_COLUMNS[table]?.includes(column));
}

const LONG_AGO = '2000-01-01';
const NO_TITLE = '·';

/** Valeurs neutres des colonnes chiffrées, acceptées par les contraintes de la base. */
export const NEUTRAL_VALUES: Record<string, (row: Row) => Row> = {
  // Le nom est ce que verrait une version de l'app trop ancienne pour savoir ouvrir le voyage.
  trips: () => ({
    name: 'Voyage protégé', destination: '', start_date: LONG_AGO, end_date: LONG_AGO, type: 'other', cover_key: 'nature', timezone: 'UTC',
  }),
  expenses: (row) => ({
    kind: 'expense', title: NO_TITLE, amount_minor: 1, currency: 'EUR', rate_to_base: 1, paid_by: row.owner_id, split_mode: 'equal',
    shares: [{ userId: row.owner_id, amountMinor: 1, weight: 1 }], category: 'other', date: LONG_AGO, note: '',
  }),
  subgroups: () => ({ name: NO_TITLE, color: 'blue' }),
  checklists: () => ({ title: NO_TITLE, kind: 'todo', template_key: null }),
  checklist_items: () => ({
    label: NO_TITLE, category: 'misc', quantity: 1, done: false, done_by: null, done_at: null, sort_index: 0,
  }),
  tickets: () => ({
    type: 'other', title: NO_TITLE, file_name: '', barcode: null, starts_at: null, timezone: null, location: '', reference: '',
    seat: '', passenger_name: '', notes: '',
  }),
  plan_events: () => ({
    type: 'other', title: NO_TITLE, starts_at: `${LONG_AGO}T00:00:00.000Z`, start_timezone: 'UTC', ends_at: null, end_timezone: null,
    location: '', end_location: '', reference: '', notes: '', reminders: [], latitude: null, longitude: null,
    end_latitude: null, end_longitude: null,
  }),
  albums: () => ({ name: NO_TITLE, description: '', cover_key: 'nature' }),
  media: () => ({
    kind: 'photo', width: 0, height: 0, duration_ms: null, size_bytes: null, taken_at: `${LONG_AGO}T00:00:00.000Z`,
  }),
  messages: () => ({ kind: 'text', text: '', media_width: null, media_height: null, duration_ms: null, attachment: null }),
  // La base a besoin des chemins des photos posées sur la carte pour laisser le groupe les lire.
  postcards: (row) => ({ title: NO_TITLE, design: { front: { photos: postcardFiles(row.design) } }, sends: [] }),
  montages: () => ({
    title: NO_TITLE, format: '9:16', intro: '', status: 'draft', exported_at: null, export_album_name: null,
    result_duration_ms: null, edit: {},
  }),
  montage_clips: () => ({ transition: null, caption: '', duration_ms: null }),
  trip_interests: () => ({ themes: [], wishes: [], maybes: [], ideas: [], budget: null }),
  profiles: () => ({
    home_currency: null, themes: [], home_label: null, home_latitude: null, home_longitude: null, car_consumption_l100: null,
    fuel_price_minor: null, airport_access_off: false,
  }),
};

function postcardFiles(design: unknown): { photo: { file: string } }[] {
  const photos = (design as { front?: { photos?: unknown } } | null | undefined)?.front?.photos;
  if (!Array.isArray(photos)) return [];
  return photos
    .map((slot: { photo?: { file?: unknown } | null } | null) => slot?.photo?.file)
    .filter((file): file is string => typeof file === 'string')
    .map((file) => ({ photo: { file } }));
}

export function isSealable(table: string): boolean {
  return table in CLEAR_COLUMNS;
}

/** Identifiant de la ligne (les réglages d'un média de film n'en ont pas : ce sont les deux ensemble). */
function rowId(table: string, row: Row): string {
  return table === 'montage_clips' ? `${String(row.montage_id)}+${String(row.media_id)}` : String(row.id);
}

function rowScope(table: string, row: Row): string {
  if (table === 'trips') return String(row.id);
  return String(table === 'profiles' ? row.user_id : row.trip_id);
}

/** Ligne prête à partir : colonnes en clair, valeurs neutres, et le contenu chiffré dans `sealed`. */
export function sealRow(table: string, row: Row, key: Uint8Array, random: RandomBytes): Row {
  const clear = CLEAR_COLUMNS[table];
  if (!clear) throw new Error(`table non chiffrable : ${table}`);
  const out: Row = {};
  const secret: Row = {};
  for (const [column, value] of Object.entries(row)) {
    if (clear.includes(column)) out[column] = value;
    else secret[column] = value;
  }
  // Une ligne que les autres téléphones refuseraient d'ouvrir ne part pas : mieux vaut le savoir ici.
  if (!checkedSecret(table, secret, NEUTRAL_VALUES[table](row))) throw new Error(`contenu refusé : ${table}`);
  secret[BIND] = Object.fromEntries((BOUND_COLUMNS[table] ?? []).map((column) => [column, row[column] ?? null]));
  const scope = rowScope(table, row);
  if (table === 'trips') out.planned_guests = mapGuests(row.planned_guests, (id, name) => sealText(name, key, sealContext('guest', id, scope), random));
  return {
    ...out,
    ...NEUTRAL_VALUES[table](row),
    sealed: sealJson(secret, key, sealContext(table, rowId(table, row), scope), random),
  };
}

/** Ligne reçue → contenu relu, ou `null` si elle n'est pas chiffrée, pas pour cette clé, ou modifiée. */
export function openRow(table: string, row: Row, key: Uint8Array): Row | null {
  const clear = CLEAR_COLUMNS[table];
  if (!clear) return null;
  const scope = rowScope(table, row);
  const opened = openJson(row.sealed, key, sealContext(table, rowId(table, row), scope));
  const secret = opened && checkedSecret(table, opened, NEUTRAL_VALUES[table](row));
  if (!secret || !sameBound(table, row, opened[BIND])) return null;
  const out: Row = {};
  for (const [column, value] of Object.entries(row)) if (clear.includes(column) && column !== 'sealed') out[column] = value;
  // Les colonnes de la base gardent la main sur les accès : le contenu chiffré ne peut pas les remplacer.
  Object.assign(out, opened[BIND] ? pickBound(table, opened[BIND] as Row) : {}, secret);
  if (table === 'trips') {
    out.planned_guests = mapGuests(row.planned_guests, (id, name) => openText(name, key, sealContext('guest', id, scope))?.trimEnd() ?? null);
  }
  // Un message « système » n'est écrit que par la base : personne ne peut en fabriquer un sous scellé.
  if (table === 'messages' && out.kind === 'system') out.kind = 'text';
  return out;
}

function pickBound(table: string, bound: Row): Row {
  return Object.fromEntries((BOUND_COLUMNS[table] ?? []).map((column) => [column, bound[column]]));
}

function sameBound(table: string, row: Row, bound: unknown): boolean {
  const copy = (bound ?? {}) as Row;
  return (BOUND_COLUMNS[table] ?? []).every((column) => Object.hasOwn(copy, column) && (!Object.hasOwn(row, column) || copy[column] === (row[column] ?? null)));
}

/** Transforme le prénom de chaque personne prévue ; `null` la retire. */
function mapGuests(guests: unknown, change: (id: string, name: string) => string | null): Row[] {
  if (!Array.isArray(guests)) return [];
  return guests.flatMap((guest: { id?: unknown; name?: unknown } | null) => {
    if (typeof guest?.id !== 'string' || typeof guest.name !== 'string') return [];
    const name = change(guest.id, guest.name);
    return name === null ? [] : [{ id: guest.id, name }];
  });
}

// ---------------------------------------------------------------------------
// Coordonnées d'une personne
// ---------------------------------------------------------------------------

/** Coordonnées qui ne partent plus en clair : une copie chiffrée par voyage (`trip_cards`). */
export const PRIVATE_USER_COLUMNS = ['last_name', 'phone', 'email', 'paypal_me'] as const;
const CARD_COLUMNS = ['name', 'color', ...PRIVATE_USER_COLUMNS] as const;

/**
 * L'avatar (couleur de peau, foulard, fauteuil…) peut dire quelque chose de la personne : il n'existe QUE dans sa carte
 * chiffrée. La table `users` n'a pas cette colonne : la lui envoyer ferait refuser toute la fiche.
 */
export function withoutAvatar(user: Row): Row {
  const { avatar: _avatar, ...rest } = user;
  return rest;
}

/** Ma carte, prête à être chiffrée. */
export function pickCard(user: Row): Row {
  return { ...Object.fromEntries(CARD_COLUMNS.map((column) => [column, user[column] ?? null])), avatar: cleanAvatar(user.avatar) };
}

/** Une carte sans rien à dire de plus que le prénom et la couleur. */
export function isBareCard(card: Row): boolean {
  return PRIVATE_USER_COLUMNS.every((column) => !card[column]) && !card.avatar;
}

/** Avatar d'une carte relue. Écrite par une version d'avant les avatars, elle n'en parle pas : celui que l'on connaît reste. */
function avatarOf(card: Row): Row {
  return 'avatar' in card ? { avatar: cleanAvatar(card.avatar) } : {};
}

/** Une carte relue : coordonnées vides par défaut ; prénom et couleur seulement s'ils sont justes (sinon, ceux de la base restent). */
function readCard(card: Row): Row {
  return { ...Object.fromEntries(PRIVATE_USER_COLUMNS.map((column) => [column, null])), ...checkedCard(card), ...avatarOf(card) };
}

/** Ma propre carte, relue sur un autre de mes appareils. */
export const readOwnCard = readCard;

export function withoutPrivateColumns(user: Row): Row {
  return { ...user, ...Object.fromEntries(PRIVATE_USER_COLUMNS.map((column) => [column, null])) };
}

export function sealCard(card: Row, tripId: string, userId: string, key: Uint8Array, random: RandomBytes): string {
  return sealJson(card, key, sealContext('trip_cards', userId, tripId), random);
}

/** Une carte plus longue serait refusée par la base (`length(sealed) <= 8000`) : le contenu tient dans 46 blocs. */
const CARD_BYTES = 46 * PADDING - 1;

/** Signes qu'on peut encore ajouter à cette carte pour les marques d'étapes (`stepMarks.ts`). */
export function roomInCard(card: Row): number {
  return CARD_BYTES - utf8Encode(JSON.stringify({ ...card, steps: '' })).length;
}

/** Les marques d'étapes de sa carte, encore fermées ; `null` si la carte ne s'ouvre pas avec cette clé. */
export function openCardSteps(sealed: unknown, tripId: string, userId: string, key: Uint8Array): { steps: unknown } | null {
  const card = openJson(sealed, key, sealContext('trip_cards', userId, tripId));
  return card && { steps: card.steps };
}

/** L'adresse de sa boîte (`keyBoxes.ts`), jointe à sa carte. */
export function openCardBox(sealed: unknown, tripId: string, userId: string, key: Uint8Array): string | null {
  const box = openJson(sealed, key, sealContext('trip_cards', userId, tripId))?.box;
  return keyFromText(box) ? (box as string) : null;
}

/** La carte d'une personne : seulement les colonnes prévues, et seulement des valeurs que la base aurait acceptées. */
export function openCard(sealed: unknown, tripId: string, userId: string, key: Uint8Array): Row | null {
  const card = openJson(sealed, key, sealContext('trip_cards', userId, tripId));
  const read = card && readCard(card);
  return read?.name ? read : null;
}
