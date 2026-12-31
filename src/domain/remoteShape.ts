/**
 * Garde-fou sur ce qui ARRIVE du serveur. Une ligne peut avoir été écrite par un autre participant
 * avec un outil autre que l'app : ses champs libres (JSON) et ses chemins de fichiers sont donc
 * remis en forme avant d'entrer dans la base du téléphone. Sans cela, une ligne trafiquée pourrait
 * faire planter l'écran de tout le groupe ou désigner un fichier qui n'a rien à voir.
 *
 * Fichier PUR (aucun import React/Expo).
 */
import { tooDeep } from './depth';
import { readJourney, readSource } from './journey';
import { isPlaceKind } from './places';
import { readPlace } from './sharedPlace';

/** Dossiers de fichiers partagés en ligne. « Mes papiers » (`papers`) et `exports` n'en font JAMAIS partie. */
export const SHARED_FILE_PATH = /^(media|thumbnails|tickets|chat|postcards|montages)\/[A-Za-z0-9._-]{1,120}$/;

/** Vrai pour un chemin de fichier partagé bien formé (jamais `..`, un autre dossier ou une adresse). */
export function isSharedFilePath(value: unknown): value is string {
  return typeof value === 'string' && SHARED_FILE_PATH.test(value) && !value.includes('..');
}

/**
 * Valeur acceptée dans un champ « fichier » reçu : un chemin partagé, ou l'adresse d'un fichier du
 * navigateur (`blob:`, image `data:` ; version web seulement, ignorée sur téléphone). Tout le reste
 * (adresse Internet, chemin du téléphone, autre dossier) est refusé.
 */
export function safeFileValue(value: unknown): string | null {
  if (isSharedFilePath(value)) return value;
  if (typeof value === 'string' && /^(blob:|data:image\/)/i.test(value)) return value;
  return null;
}

type Row = Record<string, unknown>;

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function records(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

const ATTACHMENT_TYPES: readonly string[] = ['expense', 'ticket', 'checklist', 'album', 'planEvent'];

/** Réactions d'un message : `{ emoji: [personnes] }`, rien d'autre. */
function safeReactions(value: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!isRecord(value)) return out;
  for (const [emoji, users] of Object.entries(value).slice(0, 60)) {
    const list = strings(users);
    if (emoji.length <= 32 && list.length > 0 && emoji !== '__proto__' && emoji !== 'constructor') out[emoji] = list;
  }
  return out;
}

function safeAttachment(value: unknown): Row | null {
  if (!isRecord(value) || typeof value.refId !== 'string' || typeof value.type !== 'string') return null;
  if (value.type === 'journey') {
    const journey = readJourney(value.journey);
    const source = readSource(value.source);
    return journey && { type: 'journey', refId: value.refId, journey, ...(source ? { source } : null) };
  }
  if (value.type === 'place') {
    const place = readPlace(value.place);
    return place && { type: 'place', refId: place.id, place };
  }
  return ATTACHMENT_TYPES.includes(value.type) ? { type: value.type, refId: value.refId } : null;
}

function safeBarcode(value: unknown): Row | null {
  if (!isRecord(value) || typeof value.format !== 'string' || typeof value.value !== 'string') return null;
  return { format: value.format, value: value.value };
}

function safeReminders(value: unknown): Row[] {
  return records(value).filter(
    (item) => typeof item.id === 'string' && isFiniteNumber(item.offsetMinutes) && typeof item.label === 'string',
  );
}

function safeShares(value: unknown): Row[] {
  return records(value)
    .filter((item) => typeof item.userId === 'string' && isFiniteNumber(item.amountMinor))
    .map((item) => ({ ...item, weight: isFiniteNumber(item.weight) ? item.weight : 1 }));
}

function safeGuests(value: unknown): Row[] {
  return records(value)
    .filter((item) => typeof item.id === 'string' && typeof item.name === 'string')
    .map((item) => ({ id: item.id, name: item.name }));
}

function safeSends(value: unknown): Row[] {
  return records(value).filter(
    (item) =>
      typeof item.id === 'string' &&
      typeof item.recipientName === 'string' &&
      typeof item.channel === 'string' &&
      typeof item.sentAt === 'string',
  );
}

function safeWishes(value: unknown): Row[] {
  return records(value).filter(
    (item) =>
      typeof item.placeId === 'string' &&
      typeof item.name === 'string' &&
      isFiniteNumber(item.latitude) &&
      isFiniteNumber(item.longitude) &&
      typeof item.addedAt === 'string',
  ).map(({ must, kind, ...rest }) => ({ ...rest, ...(must === true ? { must: true } : null), ...(isPlaceKind(kind) ? { kind } : null) }));
}

function safeIdeas(value: unknown): Row[] {
  return records(value)
    .filter((item) => typeof item.key === 'string' && typeof item.title === 'string' && typeof item.addedAt === 'string')
    .map((item) => ({ ...item, outdoor: typeof item.outdoor === 'boolean' ? item.outdoor : null }));
}

function safeBudget(value: unknown): Row | null {
  if (!isRecord(value)) return null;
  const bound = (amount: unknown) => (isFiniteNumber(amount) && amount >= 0 ? amount : null);
  return { minMinor: bound(value.minMinor), maxMinor: bound(value.maxMinor) };
}

/** Mes budgets par voyage. `Object.fromEntries` : une clé « __proto__ » n'atteint jamais le prototype. */
function safeTripBudgets(value: unknown): Row {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).flatMap(([tripId, one]) => {
    const budget = tripId === '__proto__' ? null : safeBudget(one);
    return budget ? [[tripId, budget]] : [];
  }));
}

/** Dessin d'une carte postale : on garde tout, sauf une photo dont le fichier n'est pas un chemin partagé. */
function safeDesign(value: unknown): Row {
  if (!isRecord(value)) return {};
  const front = value.front;
  if (!isRecord(front) || !Array.isArray(front.photos)) return value;
  const photos = front.photos.map((slot: unknown) => {
    if (!isRecord(slot) || !isRecord(slot.photo)) return slot;
    const file = safeFileValue(slot.photo.file);
    return file === null ? { ...slot, photo: null } : slot;
  });
  return { ...value, front: { ...front, photos } };
}

/** Champs « fichier » de chaque table (noms de l'app) ; `true` = champ obligatoire (vide plutôt que `null`). */
const FILE_COLUMNS: Record<string, Record<string, boolean>> = {
  tickets: { file: false },
  media: { file: true, thumbnailFile: false },
  messages: { mediaFile: false, mediaThumbnailFile: false },
  postcards: { frontFile: false, backFile: false },
  montages: { resultFile: false, resultThumbnailFile: false },
};

/** Champs libres (JSON) de chaque table et la remise en forme de chacun. */
const JSON_COLUMNS: Record<string, Record<string, (value: unknown) => unknown>> = {
  trips: { plannedGuests: safeGuests },
  expenses: { shares: safeShares, guests: safeGuests },
  messages: { reactions: safeReactions, attachment: safeAttachment, readBy: strings },
  planEvents: { reminders: safeReminders },
  tickets: { barcode: safeBarcode },
  postcards: { design: safeDesign, sends: safeSends },
  montages: { edit: (value) => (isRecord(value) ? value : {}) },
  tripInterests: { wishes: safeWishes, maybes: safeWishes, ideas: safeIdeas, budget: safeBudget },
  profiles: { tripBudgets: safeTripBudgets },
};

/**
 * Remet en forme une ligne reçue du serveur (noms de l'app, pas ceux de la base). Ne touche qu'aux
 * champs présents : une colonne absente reste absente.
 */
export function sanitizeRemoteRow(table: string, row: Row): Row {
  const out: Row = Object.fromEntries(Object.entries(row).map(([field, value]) => [field, tooDeep(value) ? null : value]));
  for (const [field, required] of Object.entries(FILE_COLUMNS[table] ?? {})) {
    if (!(field in out) || out[field] === null) continue;
    out[field] = safeFileValue(out[field]) ?? (required ? '' : null);
  }
  for (const [field, clean] of Object.entries(JSON_COLUMNS[table] ?? {})) {
    if (!(field in out)) continue;
    // Une valeur absente garde son sens (« pas de budget », « pas de code-barres »).
    if (out[field] === null && (field === 'budget' || field === 'barcode' || field === 'attachment')) continue;
    out[field] = clean(out[field]);
  }
  // Listes de personnes : toujours des tableaux de textes.
  for (const field of ['sharedWith', 'attendeeIds']) {
    if (field in out && out[field] !== null) out[field] = strings(out[field]);
  }
  return out;
}
