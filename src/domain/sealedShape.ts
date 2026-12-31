/**
 * La base vérifie chaque ligne en clair (types, valeurs permises, sommes justes). Elle ne peut plus le
 * faire quand le contenu est chiffré : les mêmes vérifications sont faites ICI, à la réception. Sans
 * elles, un participant malveillant pourrait envoyer une ligne qui fait planter l'app de tout le groupe
 * ou qui fausse les comptes.
 *
 * Fichier PUR. Les règles recopient les contraintes de `supabase/schema.sql` (comparées par un test).
 */
import { isStoredPaypalMe } from './payments';
import { isStoredPhone } from './phone';
import { checkEmail } from './profile';

type Row = Record<string, unknown>;
type Check = (value: unknown) => boolean;

const text: Check = (value) => typeof value === 'string';
const filled: Check = (value) => typeof value === 'string' && value.trim().length > 0;
const short = (max: number): Check => (value) => typeof value === 'string' && value.length <= max;
const flag: Check = (value) => typeof value === 'boolean';
const number = (min: number, max: number): Check => (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const whole = (min: number, max = Number.MAX_SAFE_INTEGER): Check => (value) => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const day: Check = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const moment: Check = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value));
const currency: Check = (value) => typeof value === 'string' && /^[A-Z]{3}$/.test(value);
const list = (max = 2000): Check => (value) => Array.isArray(value) && value.length <= max;
const texts: Check = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');
const object: Check = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const orNull = (check: Check): Check => (value) => value === null || check(value);

/** Fuseau horaire connu de l'appareil : un nom inventé ferait échouer l'affichage des heures. */
const zone: Check = (value) => {
  if (typeof value !== 'string' || value.length > 60) return false;
  try {
    new Intl.DateTimeFormat('fr', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

const ONE_OF = {
  trip_type: ['beach', 'boat', 'ski', 'trek', 'city', 'weekend', 'other'],
  cover_key: ['beach', 'city', 'mountain', 'party', 'nature', 'food'],
  checklist_kind: ['packing', 'todo'],
  checklist_category: ['clothes', 'toiletries', 'documents', 'electronics', 'health', 'gear', 'tasks', 'misc'],
  split_mode: ['equal', 'shares', 'amounts'],
  expense_category: ['lodging', 'transport', 'food', 'groceries', 'activities', 'shopping', 'other'],
  expense_kind: ['expense', 'settlement'],
  media_kind: ['photo', 'video'],
  message_kind: ['text', 'photo', 'video', 'attachment', 'system'],
  plan_event_type: ['flight', 'train', 'bus', 'car', 'boat', 'lodging', 'activity', 'other'],
  ticket_type: ['flight', 'train', 'bus', 'boat', 'concert', 'hotel', 'other'],
  montage_status: ['draft', 'exported', 'done'],
  montage_format: ['9:16', '1:1', '16:9'],
} as const;
/** Pour le test qui les compare à la base. */
export const SEALED_ENUMS: Record<string, readonly string[]> = ONE_OF;
const oneOf = (name: keyof typeof ONE_OF): Check => (value) => (ONE_OF[name] as readonly unknown[]).includes(value);

const latitude = orNull(number(-90, 90));
const longitude = orNull(number(-180, 180));
const size = orNull(whole(0));

const SHAPES: Record<string, Record<string, Check>> = {
  trips: {
    name: filled, destination: text, start_date: day, end_date: day, type: oneOf('trip_type'), cover_key: oneOf('cover_key'), timezone: zone,
  },
  expenses: {
    kind: oneOf('expense_kind'), title: filled, amount_minor: whole(1), currency, rate_to_base: number(Number.MIN_VALUE, 1e10),
    paid_by: filled, split_mode: oneOf('split_mode'), shares: list(200), category: oneOf('expense_category'), date: day, note: text,
  },
  subgroups: { name: (value) => filled(value) && short(40)(value), color: (value) => ['coral', 'violet', 'green', 'amber', 'blue'].includes(value as string) },
  checklists: { title: filled, kind: oneOf('checklist_kind'), template_key: orNull(text) },
  checklist_items: {
    label: filled, category: oneOf('checklist_category'), quantity: whole(1), done: flag, done_by: orNull(text), done_at: orNull(moment),
    sort_index: whole(Number.MIN_SAFE_INTEGER),
  },
  tickets: {
    type: oneOf('ticket_type'), title: filled, file_name: text, barcode: orNull(object), starts_at: orNull(moment), timezone: orNull(zone),
    location: text, reference: text, seat: text, passenger_name: text, notes: text,
  },
  plan_events: {
    type: oneOf('plan_event_type'), title: filled, starts_at: moment, start_timezone: zone, ends_at: orNull(moment), end_timezone: orNull(zone),
    location: text, end_location: text, reference: text, notes: text, reminders: list(50), latitude, longitude, end_latitude: latitude,
    end_longitude: longitude,
  },
  albums: { name: filled, description: text, cover_key: oneOf('cover_key') },
  media: { kind: oneOf('media_kind'), width: whole(0), height: whole(0), duration_ms: size, size_bytes: size, taken_at: moment },
  messages: {
    kind: oneOf('message_kind'), text, media_width: size, media_height: size, duration_ms: size, attachment: orNull(object),
  },
  postcards: { title: filled, design: object, sends: list() },
  montages: {
    title: filled, format: oneOf('montage_format'), intro: text, status: oneOf('montage_status'), exported_at: orNull(moment),
    export_album_name: orNull(text), result_duration_ms: size, edit: object,
  },
  montage_clips: { transition: orNull(text), caption: short(200), duration_ms: orNull(whole(0, 600_000)) },
  trip_interests: { themes: texts, wishes: list(), maybes: list(60), ideas: list(40), budget: orNull(object) },
  profiles: {
    home_currency: orNull(currency), themes: texts, home_label: orNull(short(120)), home_latitude: latitude, home_longitude: longitude,
    car_consumption_l100: orNull(number(1, 40)), fuel_price_minor: orNull(whole(1, 10_000)), airport_access_off: flag,
  },
};

/**
 * Champs que la base ne connaît pas : ils ne voyagent QUE dans le contenu chiffré, sans aucun changement de
 * la base. Jamais obligatoires : absents ou faux, ils sont laissés de côté et la ligne reste bonne (une app
 * plus ancienne ne les écrit pas, et les ignore à la lecture). Jamais dans `NEUTRAL_VALUES` : ils partiraient
 * comme des colonnes, que la base refuserait. Un voyage en ligne en clair s'en passe (`withoutSealedOnly`).
 */
const SEALED_ONLY: Record<string, Record<string, Check>> = {
  // Mes budgets par voyage, privés (`UserProfile.tripBudgets`) : la fiche est scellée avec MA clé, personne d'autre ne la lit.
  profiles: {
    trip_budgets: (value) =>
      object(value) &&
      Object.keys(value as Row).length <= 200 &&
      Object.values(value as Row).every((one) => object(one) && size((one as Row).minMinor) && size((one as Row).maxMinor)),
  },
  // `guests` : prénoms des amis sans l'app que la dépense cite ; `edited_*` : qui l'a modifiée, et quand.
  expenses: {
    guests: (value) =>
      list(200)(value) &&
      (value as unknown[]).every((one) => object(one) && filled((one as Row).id) && filled((one as Row).name) && short(60)((one as Row).name)),
    edited_by: filled,
    edited_at: moment,
  },
  // Dernier changement d'heure : par qui, quand, et le début d'avant (`stepVoices.ts`).
  plan_events: { moved_by: filled, moved_at: moment, moved_from: moment },
};

/** La même ligne, sans les champs que la base ne connaît pas (voyage envoyé en clair). */
export function withoutSealedOnly(table: string, row: Row): Row {
  const only = SEALED_ONLY[table];
  return only ? Object.fromEntries(Object.entries(row).filter(([column]) => !Object.hasOwn(only, column))) : row;
}

/** Vérifications qui portent sur plusieurs colonnes à la fois. */
const WHOLE_ROW: Record<string, (row: Row) => boolean> = {
  trips: (row) => (row.end_date as string) >= (row.start_date as string),
  // Les parts font exactement le total : sinon les comptes du groupe seraient faux.
  expenses: (row) => {
    const shares = row.shares as { userId?: unknown; amountMinor?: unknown; weight?: unknown }[];
    if (shares.length === 0) return false;
    let total = 0;
    for (const share of shares) {
      if (typeof share !== 'object' || share === null || typeof share.userId !== 'string' || !whole(0)(share.amountMinor)) return false;
      if (typeof share.weight !== 'number' || !Number.isFinite(share.weight)) return false;
      total += share.amountMinor as number;
    }
    return total === row.amount_minor;
  },
  checklist_items: (row) => (row.done ? row.done_by !== null && row.done_at !== null : row.done_by === null && row.done_at === null),
  plan_events: (row) =>
    (row.ends_at === null || Date.parse(row.ends_at as string) >= Date.parse(row.starts_at as string)) &&
    (row.latitude === null) === (row.longitude === null) &&
    (row.end_latitude === null) === (row.end_longitude === null),
  profiles: (row) => (row.home_latitude === null) === (row.home_longitude === null),
};

/**
 * Contenu déchiffré → les colonnes attendues, vérifiées ; `null` si l'une ne va pas (la base aurait refusé
 * la ligne). Une colonne absente prend sa valeur neutre ; une colonne inconnue est laissée de côté.
 */
export function checkedSecret(table: string, secret: Row, neutral: Row): Row | null {
  const shape = SHAPES[table];
  if (!shape) return null;
  const out: Row = {};
  for (const [column, check] of Object.entries(shape)) {
    const value = Object.hasOwn(secret, column) ? secret[column] : neutral[column];
    if (!check(value)) return null;
    out[column] = value;
  }
  for (const [column, check] of Object.entries(SEALED_ONLY[table] ?? {})) {
    if (Object.hasOwn(secret, column) && check(secret[column])) out[column] = secret[column];
  }
  return !WHOLE_ROW[table] || WHOLE_ROW[table](out) ? out : null;
}

/** De 1 à `max` signes, comme la base les compte (un émoji = un signe). */
const letters = (max: number): Check => (value) => {
  if (typeof value !== 'string' || value.length > 8 * max) return false;
  const count = [...value.trim()].length;
  return count >= 1 && count <= max;
};

/** La carte d'une personne : les mêmes règles que les colonnes de `users`. */
const CARD: Record<string, Check> = {
  name: letters(60),
  color: (value) => typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value),
  last_name: letters(40),
  phone: isStoredPhone,
  email: (value) => {
    const found = typeof value === 'string' && value.length <= 254 ? checkEmail(value) : null;
    return !!found?.ok && found.email === value;
  },
  paypal_me: isStoredPaypalMe,
};

/**
 * Ce qu'une carte déchiffrée dit de vrai : chaque valeur que la base aurait acceptée ; les autres MANQUENT. La couleur
 * entre dans le dessin de l'avatar et le numéro dans un lien d'appel : une carte trafiquée ne doit rien y glisser.
 */
export function checkedCard(card: Row): Row {
  return Object.fromEntries(Object.entries(CARD).flatMap(([column, check]) => (Object.hasOwn(card, column) && check(card[column]) ? [[column, card[column]]] : [])));
}

/** Colonnes vérifiées d'une table, pour les tests. */
export const checkedColumns = (table: string): string[] => Object.keys(SHAPES[table] ?? {});
