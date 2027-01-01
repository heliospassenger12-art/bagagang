/**
 * « Emporter mes voyages » : sur iPhone, l'icône de l'écran d'accueil a SA mémoire, séparée de celle de Safari. Ce fichier PUR choisit ce
 * qui part, vérifie ce qui revient et le réunit avec ce qui est déjà là. Le texte illisible, son code et le presse-papiers :
 * `services/luggage.ts`.
 *
 * Partent : les voyages qui n'existent QUE dans ce navigateur (ceux en ligne reviennent avec le compte), leurs listes, dépenses, billets,
 * programme, messages écrits, envies et mon budget, ma fiche et mes réglages.
 * Ne partent JAMAIS : la session, les clés des voyages, « Mes papiers », les codes d'ouverture. Ni les fichiers (photos, films, cartes
 * postales, PDF des billets) : trop lourds pour un presse-papiers.
 */
import { cleanAvatar } from './avatar/options';
import { joinTripBudgets } from './budget';
import { checkedCard, checkedSecret } from './sealedShape';
import { CLEAR_COLUMNS, NEUTRAL_VALUES, parseRecoveryCode } from './sealing';
import { fromRemoteRow, remoteTableName, replaceIdEverywhere, toRemoteRow, type RemoteRow, type SyncedTable } from './sync';
import type { ID, TableName, Tables, Trip, User, UserProfile } from './types';
import { isUnnamed } from './users';

export type LuggageTables = { [K in TableName]: Record<ID, Tables[K]> };
type Row = Record<string, unknown>;
type Check = (value: unknown) => boolean;

/** Ce qui suit un voyage. Ni albums, ni médias, ni cartes, ni films : sans leurs fichiers, ils n'auraient rien à montrer. */
const TRIP_ROWS = ['subgroups', 'checklists', 'checklistItems', 'expenses', 'tickets', 'planEvents', 'messages', 'tripInterests'] as const;
type LuggageRows = { [K in 'users' | 'profiles' | 'trips' | (typeof TRIP_ROWS)[number]]: Tables[K][] };

export interface Luggage {
  /** Mon identifiant dans le navigateur que je quitte. */
  me: ID;
  rows: LuggageRows;
  settings: Row;
  /** J'ai un compte : son code de secours évite de le retaper une fois reconnecté. Jamais la session. */
  recoveryCode: string | null;
}

// ---------------------------------------------------------------------------
// Vérifications
// ---------------------------------------------------------------------------

const isRecord = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Tous nos identifiants sont des UUID : `replaceIdEverywhere` compte là-dessus. */
const id: Check = (value) => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const listOf = (check: Check, most = 5000): Check => (value) => Array.isArray(value) && value.length <= most && value.every(check);
const orNull = (check: Check): Check => (value) => value === null || check(value);
const oneOf = (...values: unknown[]): Check => (value) => values.includes(value);
const text: Check = (value) => typeof value === 'string';
const flag: Check = (value) => typeof value === 'boolean';
const moment: Check = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value));

/** Colonnes que le chiffrement laisse en clair, donc que `checkedSecret` ne regarde pas : en ligne, c'est la base qui les vérifie. */
const CLEAR: Record<string, Check> = {
  id, trip_id: id, owner_id: id, created_by: id, user_id: id, checklist_id: id, added_by: id, sender_id: id,
  ticket_id: orNull(id), plan_event_id: orNull(id), reply_to_id: orNull(id), attendee_subgroup_id: orNull(id),
  shared_with: listOf(id), member_ids: listOf(id), read_by: listOf(id), attendee_ids: orNull(listOf(id)),
  created_at: moment, updated_at: moment,
  base_currency: (value) => typeof value === 'string' && /^[A-Z]{3}$/.test(value),
  visibility: oneOf('private', 'group', 'custom'), mobility: oneOf('ideas', 'own'), status: oneOf('pending', 'sent', 'failed'),
  attendee_mode: orNull(oneOf('all', 'subgroup', 'people')),
};
/** Les fichiers ne voyagent pas : la ligne arrive sans eux, quoi que dise le texte collé. */
const NO_FILES: Record<string, RemoteRow> = {
  tickets: { file: null, file_kind: null, file_name: '' },
  messages: { media_file: null, media_thumbnail_file: null },
};

/** Une ligne relue, avec les mêmes exigences que pour une ligne reçue d'un autre téléphone ; `null` si elle n'est pas bonne. */
function checkedRow<K extends SyncedTable>(table: K, value: unknown, extra?: Partial<Tables[K]>): Tables[K] | null {
  if (!isRecord(value)) return null;
  const name = remoteTableName(table);
  const remote: RemoteRow = { ...toRemoteRow(table, value as unknown as Tables[K]), ...NO_FILES[name] };
  const clear: RemoteRow = {};
  for (const column of CLEAR_COLUMNS[name]) {
    if (CLEAR[column] && !CLEAR[column](remote[column] ?? null)) return null;
    if (column in remote) clear[column] = remote[column];
  }
  const rest = checkedSecret(name, remote, NEUTRAL_VALUES[name](remote));
  return rest && fromRemoteRow(table, { ...clear, ...rest }, extra);
}

function checkedUser(value: unknown): User | null {
  if (!isRecord(value) || !id(value.id) || !moment(value.createdAt) || !moment(value.updatedAt) || !flag(value.isSimulated)) return null;
  const card = checkedCard({ name: value.name, color: value.color, last_name: value.lastName, phone: value.phone, email: value.email, paypal_me: value.paypalMe });
  if (!card.name || !card.color) return null;
  return {
    id: value.id, createdAt: value.createdAt, updatedAt: value.updatedAt, isSimulated: value.isSimulated, name: card.name, color: card.color,
    lastName: card.last_name ?? null, phone: card.phone ?? null, email: card.email ?? null, paypalMe: card.paypal_me ?? null,
    avatar: cleanAvatar(value.avatar),
  } as User;
}

/** Le fil « Préparer le voyage » : ce que `PrepCard` lit. */
const prep: Check = (value) =>
  isRecord(value) && listOf(text)(value.skipped) && listOf(text)(value.celebrated) && flag(value.readySeen) &&
  [undefined, true, false].includes(value.byCar as boolean | undefined) && (value.ownWay === undefined || text(value.ownWay));

/** Mes réglages rangés par voyage, par liste ou par personne (la clé commence par cet identifiant), et ce que leur valeur a le droit d'être. */
const KEYED: Record<string, Check> = {
  hideDoneByChecklist: flag, dismissedStepsByTrip: listOf(text), skippedPlacesByKey: listOf(text), newsSeenByKey: moment, routeStopByTrip: text,
  companionsByKey: isRecord, assistanceAskedByKey: listOf(text), rentalStaysByKey: listOf(text), eventTastesByKey: listOf(text), prepByKey: prep, inspirationLikedByUser: listOf(text),
};
/** L'ordre des voyages et les voyages épinglés. */
const TRIP_LISTS = ['tripOrder', 'pinnedTripIds'] as const;
/** Mes préférences : reprises seulement si personne n'a encore réglé cette app-ci. */
const CHOICES: Record<string, Check> = {
  themePreference: oneOf('system', 'light', 'dark'), moreContrast: flag, sounds: flag, vibrations: flag, catalogAutoOff: flag,
  organizeView: oneOf('agenda', 'list'), planningView: oneOf('agenda', 'list'),
  discoverRadiusKm: (value) => typeof value === 'number' && value >= 1 && value <= 100,
};

/** Garde les réglages connus, bien formés, qui parlent de moi, d'un voyage ou d'une liste du bagage. */
function checkedSettings(source: Row, me: ID, tripIds: ReadonlySet<ID>, listIds: ReadonlySet<ID>): Row {
  const out: Row = {};
  const about = (key: string) => {
    const [first, person] = key.split(':');
    return (tripIds.has(first) || listIds.has(first) || first === me) && (person === undefined || person === me);
  };
  for (const [name, check] of Object.entries(KEYED)) {
    const kept = isRecord(source[name]) ? Object.entries(source[name]).filter(([key, value]) => about(key) && check(value)) : [];
    if (kept.length > 0) out[name] = Object.fromEntries(kept);
  }
  for (const name of TRIP_LISTS) out[name] = Array.isArray(source[name]) ? source[name].filter((one) => tripIds.has(one)) : [];
  for (const [name, check] of Object.entries(CHOICES)) if (check(source[name])) out[name] = source[name];
  return out;
}

// ---------------------------------------------------------------------------
// Faire et défaire la valise
// ---------------------------------------------------------------------------

/** Ma fiche, avec mes budgets de ces voyages-là seulement. */
function forTrips({ tripBudgets, ...profile }: UserProfile, trips: readonly Trip[]): UserProfile {
  const tripIds = new Set(trips.map((trip) => trip.id));
  const kept = Object.entries(tripBudgets ?? {}).filter(([tripId]) => tripIds.has(tripId));
  return kept.length > 0 ? { ...profile, tripBudgets: Object.fromEntries(kept) } : profile;
}

/** Ce qui part. `trips` : mes voyages qui n'existent que sur cet appareil. */
export function packLuggage(tables: LuggageTables, session: Row, me: ID, trips: readonly Trip[], recoveryCode: string | null): Luggage {
  const tripIds = new Set(trips.map((trip) => trip.id));
  const people = new Set([me, ...trips.flatMap((trip) => trip.memberIds)]);
  const rows = {
    users: Object.values(tables.users).filter((user) => people.has(user.id)),
    profiles: Object.values(tables.profiles).filter((profile) => profile.userId === me).map((profile) => forTrips(profile, trips)),
    trips: [...trips],
  } as LuggageRows;
  for (const table of TRIP_ROWS) {
    (rows as Record<string, unknown[]>)[table] = Object.values(tables[table]).filter((row) => tripIds.has(row.tripId));
  }
  // Une photo du chat sans sa photo serait un message vide.
  rows.messages = rows.messages.filter((message) => !message.mediaFile);
  rows.tickets = rows.tickets.map((ticket) => ({ ...ticket, file: null, fileKind: null, fileName: '' }));
  return { me, rows, settings: checkedSettings(session, me, tripIds, new Set(rows.checklists.map((list) => list.id))), recoveryCode };
}

/** Relit un bagage collé : tout ce qui n'est pas bien formé est laissé de côté. `null` : ce n'en est pas un. */
export function readLuggage(value: unknown): Luggage | null {
  if (!isRecord(value) || !id(value.me) || !isRecord(value.rows)) return null;
  const me = value.me as ID;
  const raw = value.rows;
  const all = <T>(name: string, read: (one: unknown) => T | null): T[] =>
    (Array.isArray(raw[name]) ? raw[name] : []).map(read).filter((row): row is NonNullable<Awaited<T>> => row !== null);

  const users = all('users', checkedUser);
  const people = new Set(users.map((user) => user.id));
  if (!people.has(me)) return null;
  const trips = all('trips', (one) => {
    const memberIds = isRecord(one) && listOf(id)(one.memberIds) ? (one.memberIds as ID[]) : [];
    return memberIds.includes(me) && memberIds.every((member) => people.has(member)) ? checkedRow('trips', one, { memberIds }) : null;
  });
  const tripIds = new Set(trips.map((trip) => trip.id));
  const profiles = all('profiles', (one) => checkedRow('profiles', one)).filter((profile) => profile.userId === me).map((profile) => forTrips(profile, trips));
  const rows = { users, trips, profiles } as LuggageRows;
  for (const table of TRIP_ROWS) {
    (rows as Record<string, unknown[]>)[table] = all(table, (one) => checkedRow(table, one)).filter((row) => tripIds.has(row.tripId));
  }
  const listIds = new Set(rows.checklists.map((list) => list.id));
  rows.checklistItems = rows.checklistItems.filter((item) => listIds.has(item.checklistId));
  return {
    me,
    rows,
    settings: checkedSettings(isRecord(value.settings) ? value.settings : {}, me, tripIds, listIds),
    recoveryCode: typeof value.recoveryCode === 'string' ? parseRecoveryCode(value.recoveryCode) : null,
  };
}

/**
 * Le bagage sans ces voyages-là : ceux qui sont EN LIGNE ici. Une vieille copie ne connaît pas les amis arrivés depuis ; mise à la place du
 * voyage, la synchro croirait qu'on les retire.
 */
export function withoutTrips(luggage: Luggage, left: ReadonlySet<ID>): Luggage {
  const { me } = luggage;
  const trips = luggage.rows.trips.filter((trip) => !left.has(trip.id));
  const people = new Set([me, ...trips.flatMap((trip) => trip.memberIds)]);
  const rows = {
    ...luggage.rows,
    trips,
    users: luggage.rows.users.filter((user) => people.has(user.id)),
    profiles: luggage.rows.profiles.map((profile) => forTrips(profile, trips)),
  };
  for (const table of TRIP_ROWS) (rows as Record<string, unknown>)[table] = rows[table].filter((row) => !left.has(row.tripId));
  return { ...luggage, rows, settings: checkedSettings(luggage.settings, me, new Set(trips.map((trip) => trip.id)), new Set(rows.checklists.map((list) => list.id))) };
}

/** Complète une fiche sans jamais remplacer ce qui y est écrit. */
function completed<T extends object>(mine: T, other: T | undefined): T {
  const blank = (value: unknown) => value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
  const missing = Object.entries(other ?? {}).filter(([key, value]) => blank((mine as Row)[key]) && !blank(value));
  return missing.length > 0 ? { ...mine, ...Object.fromEntries(missing) } : mine;
}

/**
 * Réunit le bagage et ce qui est déjà là. `me` : qui utilise cette app-ci (`null` : première ouverture, `freshId` devient mon identifiant).
 * `signedIn` : connecté ici, ma fiche en ligne fait foi ; la copie n'y ajoute que mes budgets de ces voyages, qu'elle ne peut pas connaître.
 * Le même voyage des deux côtés (repris une deuxième fois) : pour chaque élément, le plus récent reste. Un voyage en ligne ici n'entre
 * jamais dans ce mélange (`withoutTrips`).
 */
export function joinLuggage(
  here: { tables: LuggageTables; session: Row; me: ID | null; signedIn?: boolean },
  luggage: Luggage,
  freshId: ID,
): { tables: LuggageTables; session: Row; me: ID } {
  const me = here.me ?? freshId;
  const { rows, settings } = replaceIdEverywhere(luggage, luggage.me, me);
  const tables = { ...here.tables };
  for (const table of ['trips', ...TRIP_ROWS] as const) {
    const joined = { ...(tables[table] as Record<ID, Trip>) };
    for (const row of rows[table] as (Trip & { tripId?: ID })[]) {
      const before = joined[row.id] as (typeof row) | undefined;
      // Un élément d'ici ne passe jamais dans un autre voyage : ce serait un texte fabriqué.
      if (!before || (before.tripId === row.tripId && before.updatedAt < row.updatedAt)) joined[row.id] = row;
    }
    (tables as Record<string, unknown>)[table] = joined;
  }

  tables.users = { ...Object.fromEntries(rows.users.map((user) => [user.id, user])), ...here.tables.users };
  const mine = here.tables.users[me];
  const found = rows.users.find((user) => user.id === me);
  // Où l'on est payé ne change jamais tout seul.
  const packed = found && { ...found, paypalMe: null };
  if (mine && !here.signedIn) tables.users[me] = completed(isUnnamed(mine) && packed ? { ...mine, name: packed.name } : mine, packed);

  const profile: UserProfile | undefined = Object.values(here.tables.profiles).find((one) => one.userId === me);
  const [other] = rows.profiles;
  const next = profile && !here.signedIn ? completed(profile, other) : (profile ?? other);
  const tripBudgets = joinTripBudgets(other?.tripBudgets, profile?.tripBudgets);
  if (next) tables.profiles = { ...here.tables.profiles, [next.id]: tripBudgets ? { ...next, tripBudgets } : next };

  const session: Row = { ...here.session, deviceUserId: me, currentUserId: me, onboardingDone: true };
  for (const name of Object.keys(KEYED)) if (settings[name]) session[name] = { ...(settings[name] as object), ...((here.session[name] as object | undefined) ?? {}) };
  for (const name of TRIP_LISTS) session[name] = [...new Set([...((here.session[name] as ID[] | undefined) ?? []), ...(settings[name] as ID[])])];
  if (!here.me) for (const name of Object.keys(CHOICES)) if (name in settings) session[name] = settings[name];
  return { tables, session, me };
}
