/**
 * Fonctions PURES des services notifications / documents / pkpass.
 *
 * Aucun import natif ici (ni React Native, ni Expo) : tout est testable avec
 * Jest sans téléphone. Les services (`notifications.ts`, `documents.ts`,
 * `pkpass.ts`) ré-exportent ce qui fait partie de leur API publique.
 */
import type { ISODateTime, TicketBarcode, TicketFileKind, TicketType } from '@/domain/types';

// ---------------------------------------------------------------------------
// Notifications : autorisation
// ---------------------------------------------------------------------------

export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unavailable';

/** Sous-ensemble de la réponse d'expo-notifications dont on a besoin. */
export interface PermissionSnapshot {
  granted: boolean;
  /** `'granted' | 'denied' | 'undetermined'` */
  status: string;
  /** iOS : 0 non demandé, 1 refusé, 2 autorisé, 3 provisoire, 4 éphémère. */
  iosStatus?: number | null;
}

/** Traduit la réponse du système en un état simple pour les écrans. */
export function mapNotificationPermission(
  snapshot: PermissionSnapshot,
): Exclude<NotificationPermission, 'unavailable'> {
  const ios = snapshot.iosStatus;
  if (snapshot.granted || ios === 2 || ios === 3 || ios === 4) return 'granted';
  if (snapshot.status === 'denied' || ios === 1) return 'denied';
  return 'undetermined';
}

// ---------------------------------------------------------------------------
// Notifications : synchronisation des rappels
// ---------------------------------------------------------------------------

export interface ReminderToSchedule {
  /** Identifiant stable du rappel (ex. `planEventId:reminderId`). */
  key: string;
  fireAt: Date;
  title: string;
  body: string;
  data?: Record<string, string>;
}

/** Rappel déjà programmé dans le téléphone, relu depuis `content.data`. */
export interface ExistingReminder {
  /** Identifiant de la notification côté système. */
  identifier: string;
  key: string;
  /** Empreinte du contenu au moment de la programmation (voir `reminderSignature`). */
  signature: string;
}

export interface ReminderSyncPlan {
  /** Identifiants système à annuler (rappels qui ne sont plus voulus). */
  cancel: string[];
  /** Rappels à programmer, du plus proche au plus lointain. */
  schedule: ReminderToSchedule[];
  /** Identifiants existants que `schedule` remplace en place (rappel modifié, même identifiant). */
  replaced: string[];
  /** Rappels déjà programmés à l'identique : on n'y touche pas. */
  kept: number;
  /** Rappels ignorés : date passée ou invalide, clé vide ou en double, au-delà de la limite. */
  skipped: number;
}

/** iOS garde au plus 64 notifications locales en attente : on garde de la marge. */
export const MAX_SCHEDULED_REMINDERS = 60;
/** Une date trop proche de « maintenant » est refusée par iOS (intervalle ≤ 0). */
export const MIN_REMINDER_LEAD_MS = 2000;
/** Champs ajoutés à `content.data` pour reconnaître nos rappels après un redémarrage. */
export const REMINDER_KEY_FIELD = 'escaleReminderKey';
export const REMINDER_SIGNATURE_FIELD = 'escaleReminderSig';
export const REMINDER_ID_PREFIX = 'escale-reminder:';

/** Identifiant système d'un rappel : stable, donc reprogrammer = remplacer. */
export function reminderIdentifier(key: string): string {
  return `${REMINDER_ID_PREFIX}${key}`;
}

/** Empreinte courte (FNV-1a 32 bits) d'un texte. */
function hashText(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Empreinte d'un rappel : change dès que la date, le texte ou les données changent. */
export function reminderSignature(reminder: ReminderToSchedule): string {
  const data = Object.entries(reminder.data ?? {})
    .filter(([name]) => name !== REMINDER_KEY_FIELD && name !== REMINDER_SIGNATURE_FIELD)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const content = JSON.stringify([reminder.title, reminder.body, data]);
  return `${reminder.fireAt.getTime()}:${hashText(content)}`;
}

/** `content.data` d'un rappel : les données de l'appelant + nos deux champs techniques. */
export function reminderNotificationData(reminder: ReminderToSchedule): Record<string, string> {
  return {
    ...(reminder.data ?? {}),
    [REMINDER_KEY_FIELD]: reminder.key,
    [REMINDER_SIGNATURE_FIELD]: reminderSignature(reminder),
  };
}

/**
 * Reconnaît un de nos rappels parmi les notifications programmées du téléphone.
 * Renvoie `null` pour une notification qui n'est pas un rappel d'Escale.
 */
export function existingReminderFrom(
  identifier: string,
  data: Record<string, unknown> | null | undefined,
): ExistingReminder | null {
  const key = data?.[REMINDER_KEY_FIELD];
  if (typeof key === 'string' && key.length > 0) {
    const signature = data?.[REMINDER_SIGNATURE_FIELD];
    return { identifier, key, signature: typeof signature === 'string' ? signature : '' };
  }
  // Données perdues mais identifiant reconnaissable : sera reprogrammé proprement.
  if (identifier.startsWith(REMINDER_ID_PREFIX) && identifier.length > REMINDER_ID_PREFIX.length) {
    return { identifier, key: identifier.slice(REMINDER_ID_PREFIX.length), signature: '' };
  }
  return null;
}

/**
 * Calcule ce qu'il faut annuler et programmer pour que le téléphone contienne
 * exactement les rappels voulus :
 * - ignore les dates passées (ou à moins de 2 s), invalides, et les clés en double ;
 * - ne garde que les 60 plus proches ;
 * - ne touche pas aux rappels déjà programmés à l'identique (idempotent) ;
 * - un rappel modifié est reprogrammé sous le même identifiant (remplacement).
 */
export function planReminderSync(
  existing: ExistingReminder[],
  wanted: ReminderToSchedule[],
  now: Date,
): ReminderSyncPlan {
  const earliest = now.getTime() + MIN_REMINDER_LEAD_MS;
  const seen = new Set<string>();
  const candidates: ReminderToSchedule[] = [];
  let skipped = 0;

  for (const reminder of wanted) {
    const time = reminder.fireAt instanceof Date ? reminder.fireAt.getTime() : Number.NaN;
    if (!reminder.key || !Number.isFinite(time) || time <= earliest || seen.has(reminder.key)) {
      skipped += 1;
      continue;
    }
    seen.add(reminder.key);
    candidates.push(reminder);
  }

  candidates.sort((a, b) => {
    const delta = a.fireAt.getTime() - b.fireAt.getTime();
    if (delta !== 0) return delta;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
  const selected = candidates.slice(0, MAX_SCHEDULED_REMINDERS);
  skipped += candidates.length - selected.length;

  const signatures = new Map<string, string>();
  for (const reminder of selected) signatures.set(reminder.key, reminderSignature(reminder));

  // 1) Rappels existants identiques à ce qu'on veut : on les garde (un seul par clé).
  const keptKeys = new Set<string>();
  const keptIdentifiers = new Set<string>();
  for (const item of existing) {
    if (keptKeys.has(item.key)) continue;
    if (signatures.get(item.key) === item.signature) {
      keptKeys.add(item.key);
      keptIdentifiers.add(item.identifier);
    }
  }

  const schedule = selected.filter((reminder) => !keptKeys.has(reminder.key));
  const scheduleIdentifiers = new Set(schedule.map((reminder) => reminderIdentifier(reminder.key)));

  // 2) Le reste est soit remplacé en place (même identifiant), soit annulé.
  const cancel = new Set<string>();
  const replacedIdentifiers = new Set<string>();
  for (const item of existing) {
    if (keptIdentifiers.has(item.identifier)) continue;
    if (scheduleIdentifiers.has(item.identifier)) replacedIdentifiers.add(item.identifier);
    else cancel.add(item.identifier);
  }

  return {
    cancel: Array.from(cancel),
    schedule,
    replaced: Array.from(replacedIdentifiers),
    kept: keptKeys.size,
    skipped,
  };
}

// ---------------------------------------------------------------------------
// Documents : type de fichier, extension, nom
// ---------------------------------------------------------------------------

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'avif'];

const IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  avif: 'image/avif',
};

export const PDF_MIME = 'application/pdf';
export const PKPASS_MIME = 'application/vnd.apple.pkpass';
export const PKPASS_UTI = 'com.apple.pkpass';

const URI_SCHEME = /^(file|content|blob|https?|ph|assets-library):/i;

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Dernier segment d'un chemin (`dossier/nom.ext` → `nom.ext`). */
function baseName(path: string): string {
  const parts = path.trim().split(/[/\\]/);
  return parts[parts.length - 1] ?? '';
}

/** Dernier segment d'un nom, d'un chemin ou d'une URI (sans `?…` ni `#…` pour une URI). */
function lastSegment(nameOrUri: string): string {
  const text = nameOrUri.trim();
  if (/^data:/i.test(text)) return '';
  return baseName(URI_SCHEME.test(text) ? safeDecode(text.split(/[?#]/)[0] ?? '') : text);
}

/** Extension en minuscules, sans le point (`'pdf'`), ou `''` s'il n'y en a pas. */
export function extensionFromName(nameOrUri: string): string {
  const segment = lastSegment(nameOrUri);
  const dot = segment.lastIndexOf('.');
  if (dot <= 0 || dot === segment.length - 1) return '';
  const extension = segment.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]{1,8}$/.test(extension) ? extension : '';
}

/** Type MIME annoncé par une URI `data:…`. */
function dataUriMime(uri: string): string | null {
  const match = /^data:([^;,]+)[;,]/i.exec(uri.trim());
  return match?.[1] ?? null;
}

/**
 * Devine le type d'un fichier de billet à partir de son nom (ou URI) et, à
 * défaut, de son type MIME. Renvoie `null` si le type n'est pas géré.
 * L'extension passe d'abord : les `.pkpass` arrivent souvent en `application/octet-stream`.
 */
export function detectFileKind(nameOrUri: string, mimeType?: string | null): TicketFileKind | null {
  const extension = extensionFromName(nameOrUri);
  if (extension === 'pdf') return 'pdf';
  if (extension === 'pkpass') return 'pkpass';
  if (IMAGE_EXTENSIONS.includes(extension)) return 'image';

  const mime = (mimeType ?? dataUriMime(nameOrUri) ?? '').trim().toLowerCase();
  if (mime === PDF_MIME || mime === 'application/x-pdf') return 'pdf';
  if (mime === PKPASS_MIME) return 'pkpass';
  if (mime.startsWith('image/') && !mime.includes('svg')) return 'image';
  return null;
}

/**
 * Extension (sans point) à donner au fichier copié dans le dossier `tickets`.
 * Pour une image, l'extension de l'URI (le fichier réel) passe avant celle du
 * nom d'origine : une photo HEIC ré-encodée en JPEG s'appelle encore `IMG.HEIC`.
 */
export function ticketFileExtension(
  kind: TicketFileKind,
  uri: string,
  originalName?: string | null,
  mimeType?: string | null,
): string {
  if (kind === 'pdf') return 'pdf';
  if (kind === 'pkpass') return 'pkpass';
  for (const candidate of [uri, originalName ?? '']) {
    const extension = extensionFromName(candidate);
    if (IMAGE_EXTENSIONS.includes(extension)) return extension;
  }
  const mime = (mimeType ?? dataUriMime(uri) ?? '').trim().toLowerCase();
  const fromMime = Object.keys(IMAGE_MIME_BY_EXTENSION).find(
    (candidate) => IMAGE_MIME_BY_EXTENSION[candidate] === mime,
  );
  return fromMime ?? 'jpg';
}

/** Type MIME d'un fichier de billet (utile au partage et à l'aperçu sur Android). */
export function mimeTypeForTicketFile(kind: TicketFileKind | null, nameOrUri: string): string | null {
  if (kind === 'pdf') return PDF_MIME;
  if (kind === 'pkpass') return PKPASS_MIME;
  if (kind === 'image') return IMAGE_MIME_BY_EXTENSION[extensionFromName(nameOrUri)] ?? 'image/jpeg';
  return null;
}

// Caractères de contrôle (dont DEL) qui n'ont rien à faire dans un nom de fichier.
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

/** Extensions que l'app sait ranger dans un billet. */
function isKnownExtension(extension: string): boolean {
  return extension === 'pdf' || extension === 'pkpass' || IMAGE_EXTENSIONS.includes(extension);
}

function sameExtension(a: string, b: string): boolean {
  const canonical = (extension: string) => (extension === 'jpeg' ? 'jpg' : extension === 'tiff' ? 'tif' : extension);
  return canonical(a) === canonical(b);
}

/** Retire l'extension d'un nom si elle est connue (`IMG_1.HEIC` → `IMG_1`), sinon le laisse tel quel. */
function withoutKnownExtension(name: string): string {
  const extension = extensionFromName(name);
  return isKnownExtension(extension) ? name.slice(0, name.length - extension.length - 1) : name;
}

/**
 * Nom affiché d'un document importé : le nom d'origine nettoyé, terminé par
 * l'extension RÉELLE du fichier stocké (`extension`, sans point).
 * `fallbackBase` sert quand le système ne donne pas de nom.
 */
export function displayFileName(
  originalName: string | null | undefined,
  extension: string,
  fallbackBase = 'document',
): string {
  const cleaned = baseName(originalName ?? '')
    .replace(CONTROL_CHARS, '')
    .trim();
  const name = cleaned.length > 0 ? cleaned : fallbackBase;
  const current = extensionFromName(name);
  if (current && (sameExtension(current, extension) || !isKnownExtension(current))) return name;
  return `${withoutKnownExtension(name)}.${extension}`;
}

/**
 * Nom de fichier sûr pour la copie partagée (« Ouvrir avec… ») : sans
 * caractères interdits, de longueur raisonnable, et avec la VRAIE extension du
 * fichier stocké (c'est elle qui permet à iOS de reconnaître un .pkpass).
 */
export function shareFileName(fileName: string, storedPathOrUri: string): string {
  const extension = extensionFromName(storedPathOrUri);
  const cleaned = baseName(fileName)
    .replace(CONTROL_CHARS, '')
    .replace(/[<>:"|?*]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  const current = extensionFromName(cleaned);
  // Sans extension connue côté stockage (web), on garde le nom tel qu'il est.
  let base = extension && current !== extension ? withoutKnownExtension(cleaned) : cleaned;
  if (extension && current === extension) base = cleaned.slice(0, cleaned.length - extension.length - 1);
  base = base
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80)
    .trim();
  if (base.length === 0) base = 'document';
  if (!extension) return base;
  return `${base}.${extension}`;
}

// ---------------------------------------------------------------------------
// Codes-barres
// ---------------------------------------------------------------------------

const BARCODE_ALIASES: Record<string, string> = {
  qr: 'qr',
  qrcode: 'qr',
  aztec: 'aztec',
  azteccode: 'aztec',
  pdf417: 'pdf417',
  code128: 'code128',
  datamatrix: 'datamatrix',
};

/**
 * Uniformise un nom de format de code-barres, quelle que soit sa provenance :
 * `PKBarcodeFormatQR`, `org.iso.QRCode`, `QR_CODE`, `qr` → `'qr'` ; idem pour
 * `'aztec'`, `'pdf417'`, `'code128'`. Les autres formats sont renvoyés en
 * minuscules sans ponctuation (ex. `'ean13'`).
 */
export function normalizeBarcodeFormat(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^PKBarcodeFormat/i, '')
    .replace(/^(org\.iso\.|org\.gs1\.|com\.intermec\.)/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return BARCODE_ALIASES[cleaned] ?? cleaned;
}

// ---------------------------------------------------------------------------
// pkpass : décodage du texte
// ---------------------------------------------------------------------------

function decodeUtf16(bytes: Uint8Array, start: number, littleEndian: boolean): string {
  const chunks: string[] = [];
  let units: number[] = [];
  for (let index = start; index + 1 < bytes.length; index += 2) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1] ?? 0;
    units.push(littleEndian ? first | (second << 8) : (first << 8) | second);
    if (units.length >= 4096) {
      chunks.push(String.fromCharCode(...units));
      units = [];
    }
  }
  if (units.length > 0) chunks.push(String.fromCharCode(...units));
  return chunks.join('');
}

function decodeUtf8(bytes: Uint8Array, start: number): string {
  const chunks: string[] = [];
  let units: number[] = [];
  let index = start;
  const continuation = (): number => {
    const byte = bytes[index];
    if (byte === undefined || (byte & 0xc0) !== 0x80) return -1;
    index += 1;
    return byte & 0x3f;
  };
  while (index < bytes.length) {
    const lead = bytes[index] ?? 0;
    index += 1;
    let codePoint = 0xfffd;
    if (lead < 0x80) {
      codePoint = lead;
    } else if (lead >= 0xc2 && lead < 0xe0) {
      const b1 = continuation();
      if (b1 >= 0) codePoint = ((lead & 0x1f) << 6) | b1;
    } else if (lead >= 0xe0 && lead < 0xf0) {
      const b1 = continuation();
      const b2 = b1 >= 0 ? continuation() : -1;
      if (b2 >= 0) codePoint = ((lead & 0x0f) << 12) | (b1 << 6) | b2;
    } else if (lead >= 0xf0 && lead < 0xf5) {
      const b1 = continuation();
      const b2 = b1 >= 0 ? continuation() : -1;
      const b3 = b2 >= 0 ? continuation() : -1;
      if (b3 >= 0) codePoint = ((lead & 0x07) << 18) | (b1 << 12) | (b2 << 6) | b3;
    }
    if (codePoint > 0xffff) {
      const offset = codePoint - 0x10000;
      units.push(0xd800 + (offset >> 10), 0xdc00 + (offset & 0x3ff));
    } else {
      units.push(codePoint);
    }
    if (units.length >= 4096) {
      chunks.push(String.fromCharCode(...units));
      units = [];
    }
  }
  if (units.length > 0) chunks.push(String.fromCharCode(...units));
  return chunks.join('');
}

/**
 * Décode le texte d'un fichier de pass : UTF-8 (pass.json) ou UTF-16 avec ou
 * sans BOM (les fichiers `pass.strings` sont souvent en UTF-16).
 */
export function decodePassText(bytes: Uint8Array): string {
  const [b0, b1, b2, b3] = [bytes[0], bytes[1], bytes[2], bytes[3]];
  if (b0 === 0xff && b1 === 0xfe) return decodeUtf16(bytes, 2, true);
  if (b0 === 0xfe && b1 === 0xff) return decodeUtf16(bytes, 2, false);
  if (b0 === 0xef && b1 === 0xbb && b2 === 0xbf) return decodeUtf8(bytes, 3);
  // Sans BOM : un octet nul sur deux trahit de l'UTF-16.
  if (bytes.length >= 4 && b1 === 0 && b3 === 0 && b0 !== 0) return decodeUtf16(bytes, 0, true);
  if (bytes.length >= 4 && b0 === 0 && b2 === 0 && b1 !== 0) return decodeUtf16(bytes, 0, false);
  return decodeUtf8(bytes, 0);
}

/** Retire les virgules finales (`[1,2,]`, `{"a":1,}`) sans toucher au contenu des chaînes. */
function stripTrailingCommas(text: string): string {
  let result = '';
  let inString = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index] ?? '';
    if (inString) {
      result += char;
      if (char === '\\') {
        index += 1;
        result += text[index] ?? '';
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === ',') {
      let next = index + 1;
      while (next < text.length && /\s/.test(text[next] ?? '')) next += 1;
      if (text[next] === '}' || text[next] === ']') continue;
    }
    result += char;
  }
  return result;
}

/** `JSON.parse` tolérant : BOM en tête et virgules finales (fréquentes dans les pass.json). */
export function parseLooseJson(text: string): unknown {
  const cleaned = (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text).trim();
  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    try {
      return JSON.parse(stripTrailingCommas(cleaned)) as unknown;
    } catch {
      return null;
    }
  }
}

function unescapeStringsValue(text: string): string {
  return text.replace(/\\(U[0-9a-fA-F]{4}|u[0-9a-fA-F]{4}|.)/g, (_match, escape: string) => {
    if (escape.length === 5) return String.fromCharCode(Number.parseInt(escape.slice(1), 16));
    if (escape === 'n') return '\n';
    if (escape === 't') return '\t';
    if (escape === 'r') return '\r';
    return escape;
  });
}

/** Lit un fichier `pass.strings` (`"clé" = "valeur";`) : traductions des libellés du pass. */
export function parsePassStrings(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  const pair = /"((?:\\.|[^"\\])*)"\s*=\s*"((?:\\.|[^"\\])*)"\s*;/g;
  let match = pair.exec(text);
  while (match) {
    result[unescapeStringsValue(match[1] ?? '')] = unescapeStringsValue(match[2] ?? '');
    match = pair.exec(text);
  }
  return result;
}

/**
 * Choisit le fichier de traduction d'un pass : français, sinon anglais, sinon
 * le premier disponible. `paths` = chemins des entrées du ZIP.
 */
export function pickPassStringsPath(paths: string[]): string | null {
  const candidates = paths.filter((path) => /(^|\/)[^/]+\.lproj\/pass\.strings$/i.test(path));
  const byLanguage = (language: string) =>
    candidates.find((path) => new RegExp(`(^|/)${language}([-_][^/]*)?\\.lproj/`, 'i').test(path));
  return byLanguage('fr') ?? byLanguage('en') ?? candidates[0] ?? null;
}

// ---------------------------------------------------------------------------
// pkpass : lecture de pass.json
// ---------------------------------------------------------------------------

export type PassType = 'boardingPass' | 'eventTicket' | 'coupon' | 'storeCard' | 'generic';
export type PassFieldSection = 'header' | 'primary' | 'secondary' | 'auxiliary' | 'back';

export interface PassField {
  key: string;
  label: string;
  /** Valeur prête à afficher (les dates sont écrites `JJ/MM/AAAA HH:mm`). */
  value: string;
  /** Zone du pass d'où vient le champ. */
  section?: PassFieldSection;
}

export interface ParsedPass {
  organizationName: string;
  description: string;
  logoText: string;
  passType: PassType | null;
  /** `'air' | 'train' | 'bus' | 'boat' | 'generic'` pour une carte d'embarquement, sinon `null`. */
  transitType: string | null;
  relevantDate: ISODateTime | null;
  barcode: TicketBarcode | null;
  /** Champs dans l'ordre du pass : en-tête, principaux, secondaires, auxiliaires, puis verso (courts). */
  fields: PassField[];
}

const PASS_TYPES: PassType[] = ['boardingPass', 'eventTicket', 'coupon', 'storeCard', 'generic'];

const FIELD_SECTIONS: [string, PassFieldSection][] = [
  ['headerFields', 'header'],
  ['primaryFields', 'primary'],
  ['secondaryFields', 'secondary'],
  ['auxiliaryFields', 'auxiliary'],
  ['backFields', 'back'],
];

/** Au verso, on ne garde que les valeurs courtes (pas les conditions générales). */
const MAX_BACK_FIELD_LENGTH = 80;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

interface PassDate {
  iso: ISODateTime;
  hasTime: boolean;
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
}

const W3C_DATE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?)?$/i;

/**
 * Lit une date de pass (format W3C, secondes facultatives :
 * `2027-05-12T08:30+02:00`). Sans décalage horaire, la date est lue en UTC.
 */
export function parsePassDate(value: unknown): PassDate | null {
  if (typeof value !== 'string') return null;
  const match = W3C_DATE.exec(value.trim());
  if (!match) return null;
  const [, year = '', month = '', day = '', hour, minute, second, zone] = match;
  const hasTime = hour !== undefined && minute !== undefined;
  const numbers = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour ?? '0'),
    minute: Number(minute ?? '0'),
    second: Number(second ?? '0'),
  };
  if (numbers.month < 1 || numbers.month > 12 || numbers.day < 1 || numbers.day > 31) return null;
  if (numbers.hour > 23 || numbers.minute > 59 || numbers.second > 59) return null;

  let offsetMinutes = 0;
  if (zone && zone.toUpperCase() !== 'Z') {
    const digits = zone.slice(1).replace(':', '');
    const sign = zone.startsWith('-') ? -1 : 1;
    offsetMinutes = sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4) || '0'));
  }
  const utc =
    Date.UTC(numbers.year, numbers.month - 1, numbers.day, numbers.hour, numbers.minute, numbers.second) -
    offsetMinutes * 60_000;
  const date = new Date(utc);
  if (Number.isNaN(date.getTime())) return null;
  return {
    iso: date.toISOString(),
    hasTime,
    day,
    month,
    year,
    hour: hour ?? '00',
    minute: minute ?? '00',
  };
}

/** Écrit une date de champ comme Wallet le ferait, à l'heure indiquée dans le pass. */
function formatFieldDate(raw: string, dateStyle: unknown, timeStyle: unknown): string | null {
  const showDate = typeof dateStyle === 'string' && dateStyle !== 'PKDateStyleNone';
  const showTime = typeof timeStyle === 'string' && timeStyle !== 'PKDateStyleNone';
  if (!showDate && !showTime) return null;
  const date = parsePassDate(raw);
  if (!date) return null;
  const parts: string[] = [];
  if (showDate) parts.push(`${date.day}/${date.month}/${date.year}`);
  if (showTime && date.hasTime) parts.push(`${date.hour}:${date.minute}`);
  return parts.length > 0 ? parts.join(' ') : null;
}

function normalizeTransitType(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  return value.trim().replace(/^PKTransitType/i, '').toLowerCase();
}

function parseBarcodeEntry(entry: unknown): TicketBarcode | null {
  if (!isRecord(entry)) return null;
  const value = typeof entry.message === 'string' ? entry.message : '';
  const format = typeof entry.format === 'string' ? normalizeBarcodeFormat(entry.format) : '';
  if (value.length === 0 || format.length === 0) return null;
  return { format, value };
}

/** `barcodes` (récent, liste) passe avant `barcode` (ancien, unique). */
function parsePassBarcode(json: Record<string, unknown>): TicketBarcode | null {
  const candidates: unknown[] = Array.isArray(json.barcodes) ? [...json.barcodes] : [];
  candidates.push(json.barcode);
  for (const candidate of candidates) {
    const barcode = parseBarcodeEntry(candidate);
    if (barcode) return barcode;
  }
  return null;
}

/**
 * Transforme le contenu de `pass.json` en données simples. Renvoie `null` si
 * l'objet ne ressemble pas à un pass. `strings` = traductions facultatives
 * lues dans `xx.lproj/pass.strings`.
 */
export function parsePassJson(json: unknown, strings?: Record<string, string>): ParsedPass | null {
  if (!isRecord(json)) return null;
  const translate = (text: string): string => strings?.[text] ?? text;

  const passType = PASS_TYPES.find((type) => isRecord(json[type])) ?? null;
  const barcode = parsePassBarcode(json);
  const looksLikePass =
    passType !== null ||
    barcode !== null ||
    typeof json.passTypeIdentifier === 'string' ||
    typeof json.formatVersion === 'number';
  if (!looksLikePass) return null;

  const style = passType ? (json[passType] as Record<string, unknown>) : {};
  const fields: PassField[] = [];
  let firstFieldDate: ISODateTime | null = null;

  for (const [property, section] of FIELD_SECTIONS) {
    const list = style[property];
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (!isRecord(entry)) continue;
      const rawValue = asText(entry.value);
      if (rawValue.length === 0) continue;
      const formattedDate = formatFieldDate(rawValue, entry.dateStyle, entry.timeStyle);
      if (formattedDate && !firstFieldDate && section !== 'back') {
        const parsed = parsePassDate(rawValue);
        if (parsed?.hasTime) firstFieldDate = parsed.iso;
      }
      let value = formattedDate ?? translate(rawValue);
      if (typeof entry.value === 'number' && typeof entry.currencyCode === 'string') {
        value = `${value} ${entry.currencyCode}`;
      }
      if (section === 'back' && (value.length > MAX_BACK_FIELD_LENGTH || value.includes('\n'))) continue;
      fields.push({
        key: asText(entry.key),
        label: translate(asText(entry.label)),
        value,
        section,
      });
    }
  }

  return {
    organizationName: translate(asText(json.organizationName)),
    description: translate(asText(json.description)),
    logoText: translate(asText(json.logoText)),
    passType,
    transitType: passType === 'boardingPass' ? normalizeTransitType(style.transitType) : null,
    relevantDate: passRelevantDate(json) ?? firstFieldDate,
    barcode,
    fields,
  };
}

/** Date utile du pass : `relevantDate`, puis `relevantDates`, puis les « semantics ». */
function passRelevantDate(json: Record<string, unknown>): ISODateTime | null {
  const candidates: unknown[] = [json.relevantDate];
  if (Array.isArray(json.relevantDates)) {
    for (const entry of json.relevantDates) {
      if (isRecord(entry)) candidates.push(entry.date, entry.startDate);
    }
  }
  if (isRecord(json.semantics)) {
    const semantics = json.semantics;
    candidates.push(
      semantics.currentDepartureDate,
      semantics.originalDepartureDate,
      semantics.eventStartDate,
      semantics.currentBoardingDate,
      semantics.originalBoardingDate,
    );
  }
  for (const candidate of candidates) {
    const parsed = parsePassDate(candidate);
    if (parsed) return parsed.iso;
  }
  return null;
}

// ---------------------------------------------------------------------------
// pkpass : pré-remplissage d'un billet
// ---------------------------------------------------------------------------

export interface TicketDraftFromPass {
  type: TicketType;
  title: string;
  startsAt: ISODateTime | null;
  location: string;
  reference: string;
  seat: string;
  passengerName: string;
}

/** Minuscules, sans accents ni ponctuation : `N° de vol` → `ndevol`. */
function normalizeToken(text: string): string {
  const base = typeof text.normalize === 'function' ? text.normalize('NFD') : text;
  return base
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

// Clés et libellés courants des passes (anglais / français, quelques autres langues).
const FIELD_PATTERNS = {
  passenger:
    /^(passenger(name)?|pax(name)?|name|fullname|travell?er(name)?|customer(name)?|guest(name)?|(ticket|card)?holder(name)?|attendee(name)?|passager|nomdupassager|voyageur|nom|nomprenom|titulaire|client)$/,
  seat: /^(seat(no|nr|num|number)?|seats|siege|place|placeassise|numerodeplace|sitz(platz)?|asiento|posto)$/,
  coach: /^(coach|car|carriage|voiture|wagon|wagen|coche|carrozza)$/,
  section: /^(section|sec|sect|bloc|block|tribune|zone|area|categorie|category|niveau|level)$/,
  row: /^(row|rang|rangee|reihe|fila)$/,
  gate: /^(gate|boardinggate|porte|portedembarquement|puerta|flugsteig|platform|track|quai|voie)$/,
  terminal: /^(terminal|term)$/,
  transport:
    /^(flight(n|no|nr|num|number|code|newname)?|vol|n(o|um|umero)?(de)?vol|train(n|no|nr|num|number|umero)?|n(o|um|umero)?(de)?train|bus(n|no|nr|number)?|line|ligne)$/,
  booking:
    /^(pnr|booking(ref|reference|code|number|no|id)?|reservation(ref|reference|code|number|no)?|confirmation(code|number|no)?|conf|recordlocator|locator|dossier|ref(erence)?(dossier|dereservation|dedossier)?|n(o|um|umero)?(de)?(reservation|dossier))$/,
  order:
    /^(order(ref|number|no|id)?|commande|n(o|um|umero)?(de)?(commande|billet)|ticket(ref|number|no|id)?|eticket(number|no)?|billet)$/,
  origin:
    /^(origin|from|depart|departure|dep|departing|provenance|origine|(origin|departure|depart|from)(airport|station|city|code|name|location))$/,
  originLabel: /^(from|origin|origine|provenance|de)$/,
  destination:
    /^(destination|dest|to|arrive|arrival|arr|arriving|arrivee|(destination|arrival|arrive|to)(airport|station|city|code|name|location))$/,
  destinationLabel: /^(to|destination|a|vers)$/,
  event:
    /^(event(name|title)?|show|concert|title|titre|artist|artiste|match|game|spectacle|evenement|performance|film|movie)$/,
  venue:
    /^(venue(name)?|location|loc|lieu|salle|stade|stadium|theatre|theater|arena|address|adresse|where|site)$/,
  /** Libellés génériques d'un lieu de départ/arrivée : n'apportent pas d'information. */
  genericPlaceLabel:
    /^(from|origin|origine|provenance|de|depart|departure|dep|departing|to|destination|dest|a|vers|arrive|arrival|arr|arrivee)$/,
  lodging: /(hotel|hostel|resort|auberge|lodging|hebergement)/,
} as const;

type FieldRole = keyof typeof FIELD_PATTERNS;

/** Cherche un champ par sa clé puis par son libellé, d'abord au recto du pass. */
function findField(
  fields: PassField[],
  role: FieldRole,
  where: 'key' | 'label' | 'both' = 'both',
): PassField | undefined {
  const pattern = FIELD_PATTERNS[role];
  const front = fields.filter((field) => field.section !== 'back');
  for (const pool of [front, fields]) {
    if (where !== 'label') {
      const byKey = pool.find((field) => pattern.test(normalizeToken(field.key)));
      if (byKey) return byKey;
    }
    if (where !== 'key') {
      const byLabel = pool.find((field) => pattern.test(normalizeToken(field.label)));
      if (byLabel) return byLabel;
    }
  }
  return undefined;
}

/** `GATE 23` : le libellé vient du pass lui-même (aucun texte de l'app ici). */
function labelled(field: PassField): string {
  return `${field.label} ${field.value}`.trim();
}

/**
 * `SAN FRANCISCO (SFO)` quand la valeur est un code court et le libellé un vrai
 * nom de lieu ; sinon la valeur seule (`PARIS GARE DE LYON`).
 */
function placeText(field: PassField): string {
  const label = field.label.trim();
  const informative =
    label.length > 0 &&
    field.value.length <= 4 &&
    !/\d/.test(label) &&
    normalizeToken(label) !== normalizeToken(field.value) &&
    !FIELD_PATTERNS.genericPlaceLabel.test(normalizeToken(label));
  return informative ? `${label} (${field.value})` : field.value;
}

/** Assemble des valeurs non vides et distinctes : `AE 274 · X7K9QP`. */
function joinDistinct(values: (string | undefined)[]): string {
  const seen: string[] = [];
  for (const value of values) {
    if (value && !seen.includes(value)) seen.push(value);
  }
  return seen.join(' · ');
}

function ticketTypeOf(pass: ParsedPass, transport: PassField | undefined): TicketType {
  if (pass.passType === 'boardingPass') {
    if (pass.transitType === 'air') return 'flight';
    if (pass.transitType === 'train') return 'train';
    if (pass.transitType === 'bus') return 'bus';
    if (pass.transitType === 'boat') return 'boat';
    // Type de transport absent ou générique : on regarde le champ « vol / train ».
    const hint = transport ? normalizeToken(`${transport.key} ${transport.label}`) : '';
    if (/flight|vol/.test(hint)) return 'flight';
    if (/train/.test(hint)) return 'train';
    if (/bus/.test(hint)) return 'bus';
    return 'other';
  }
  if (pass.passType === 'eventTicket') return 'concert';
  const text = normalizeToken(`${pass.description} ${pass.organizationName} ${pass.logoText}`);
  return FIELD_PATTERNS.lodging.test(text) ? 'hotel' : 'other';
}

/**
 * Propose les valeurs d'un billet à partir d'un pass Wallet (l'utilisateur
 * peut tout corriger ensuite). Aucune chaîne de l'app : uniquement des textes
 * présents dans le pass.
 */
export function passToTicketDraft(pass: ParsedPass): TicketDraftFromPass {
  const { fields } = pass;
  const fallbackTitle = pass.description || pass.logoText || pass.organizationName;
  const isBoarding = pass.passType === 'boardingPass';
  const isEvent = pass.passType === 'eventTicket';

  const transport = findField(fields, 'transport');
  const booking = findField(fields, 'booking') ?? findField(fields, 'order');
  const seat = findField(fields, 'seat');

  /** Champs déjà utilisés pour le titre : ils ne peuvent pas être aussi le nom du voyageur. */
  const titleFields: (PassField | undefined)[] = [];
  let title = fallbackTitle;
  let location = '';
  let reference = booking?.value ?? '';

  if (isBoarding) {
    const primary = fields.filter((field) => field.section === 'primary');
    const origin =
      primary.length >= 2
        ? primary[0]
        : (findField(fields, 'origin', 'key') ?? findField(fields, 'originLabel', 'label'));
    const destination =
      primary.length >= 2
        ? primary[1]
        : (findField(fields, 'destination', 'key') ?? findField(fields, 'destinationLabel', 'label'));
    if (origin && destination) title = `${origin.value} → ${destination.value}`;
    titleFields.push(origin, destination);

    const terminal = findField(fields, 'terminal');
    const gate = findField(fields, 'gate');
    const parts: string[] = [];
    if (origin) parts.push(placeText(origin));
    if (terminal) parts.push(labelled(terminal));
    if (gate) parts.push(labelled(gate));
    location = parts.join(' · ');
    // Pour un trajet : n° de vol/train, suivi du n° de dossier quand le pass le donne.
    reference = joinDistinct([transport?.value, booking?.value]);
  } else if (isEvent) {
    const primary = fields.find((field) => field.section === 'primary');
    const event = findField(fields, 'event', 'key') ?? primary ?? findField(fields, 'event', 'label');
    if (event) title = event.value;
    titleFields.push(event);
    const others = fields.filter((field) => field !== event);
    location = findField(others, 'venue')?.value ?? '';
  } else {
    location = findField(fields, 'venue')?.value ?? '';
  }

  // Place : « 12A », ou « VOITURE 12 · PLACE 045 » quand il y a plusieurs repères.
  const seatParts = [
    isBoarding ? findField(fields, 'coach') : findField(fields, 'section'),
    isBoarding ? undefined : findField(fields, 'row'),
    seat,
  ].filter((field): field is PassField => field !== undefined);
  const seatText =
    seatParts.length === 1 && seatParts[0] === seat
      ? (seat?.value ?? '')
      : seatParts.map(labelled).join(' · ');

  const passenger = findField(
    fields.filter((field) => !titleFields.includes(field)),
    'passenger',
  );

  return {
    type: ticketTypeOf(pass, transport),
    title,
    startsAt: pass.relevantDate,
    location,
    reference,
    seat: seatText,
    passengerName: passenger?.value ?? '',
  };
}
