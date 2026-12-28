/**
 * Sports à voir en tribune (« Matchs à voir ») : logique PURE, testée dans sports.test.ts.
 *
 * Les matchs datés viennent de `fixtures.ts` ; aucune source libre ne les donne tous. Ici, l'app sait
 * nommer les sports, reconnaître ceux d'un stade d'après OpenStreetMap, et c'est tout. Jamais un
 * match, une date ni un prix inventé : pour les dates, l'écran ouvre une recherche web neutre.
 */

/** Du plus suivi en Europe au plus rare : c'est l'ordre d'affichage. */
export const SPECTATOR_SPORTS = [
  'football',
  'rugby',
  'basketball',
  'handball',
  'volleyball',
  'iceHockey',
  'tennis',
  'cycling',
  'motorsport',
  'athletics',
  'combat',
  'horseRacing',
  'fieldHockey',
  'waterPolo',
  'swimming',
  'winterSports',
  'tableTennis',
  'badminton',
  'golf',
  'americanFootball',
  'baseball',
  'cricket',
  'floorball',
  'gymnastics',
  'darts',
] as const;

export type SpectatorSport = (typeof SPECTATOR_SPORTS)[number];

/** Sports montrés d'office ; les autres sont rangés derrière « Plus de sports ». */
export const MAIN_SPORTS_COUNT = 8;

/**
 * Étiquette `sport` d'OpenStreetMap → sport de l'app. `hockey` seul n'y est pas : l'étiquette ne dit
 * pas s'il s'agit de glace ou de gazon, on ne devine pas.
 */
const OSM_SPORTS: Readonly<Record<string, SpectatorSport>> = {
  soccer: 'football',
  futsal: 'football',
  rugby: 'rugby',
  rugby_union: 'rugby',
  rugby_league: 'rugby',
  basketball: 'basketball',
  handball: 'handball',
  team_handball: 'handball',
  volleyball: 'volleyball',
  beachvolleyball: 'volleyball',
  ice_hockey: 'iceHockey',
  tennis: 'tennis',
  cycling: 'cycling',
  bmx: 'cycling',
  motor: 'motorsport',
  karting: 'motorsport',
  motocross: 'motorsport',
  speedway: 'motorsport',
  athletics: 'athletics',
  running: 'athletics',
  boxing: 'combat',
  martial_arts: 'combat',
  judo: 'combat',
  wrestling: 'combat',
  karate: 'combat',
  taekwondo: 'combat',
  horse_racing: 'horseRacing',
  equestrian: 'horseRacing',
  field_hockey: 'fieldHockey',
  water_polo: 'waterPolo',
  swimming: 'swimming',
  skiing: 'winterSports',
  ski_jumping: 'winterSports',
  biathlon: 'winterSports',
  ice_skating: 'winterSports',
  curling: 'winterSports',
  table_tennis: 'tableTennis',
  badminton: 'badminton',
  golf: 'golf',
  american_football: 'americanFootball',
  baseball: 'baseball',
  softball: 'baseball',
  cricket: 'cricket',
  floorball: 'floorball',
  gymnastics: 'gymnastics',
  darts: 'darts',
};

export function isSpectatorSport(value: unknown): value is SpectatorSport {
  return typeof value === 'string' && (SPECTATOR_SPORTS as readonly string[]).includes(value);
}

/** Sports d'un stade d'après son étiquette `sport` (« soccer;athletics »), dans l'ordre d'affichage, sans doublon. */
export function sportsFromOsm(tag: string | null | undefined): SpectatorSport[] {
  if (!tag) return [];
  const found = new Set<SpectatorSport>();
  for (const one of tag.split(';')) {
    const key = one.trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(OSM_SPORTS, key)) found.add(OSM_SPORTS[key]);
  }
  return SPECTATOR_SPORTS.filter((sport) => found.has(sport));
}

/** Liste lue sur le téléphone ou venue d'ailleurs : seulement des sports connus, dans l'ordre, sans doublon. */
export function normalizeSports(values: unknown): SpectatorSport[] {
  if (!Array.isArray(values)) return [];
  const wanted = new Set(values.filter(isSpectatorSport));
  return SPECTATOR_SPORTS.filter((sport) => wanted.has(sport));
}

/** Nombre de places écrit dans OpenStreetMap (« 54 000 », « 54000 »), ou `null`. Entre 100 et 250 000 seulement. */
export function capacityFromOsm(tag: string | null | undefined): number | null {
  if (!tag) return null;
  const digits = tag.replace(/[\s.,\u00a0\u202f']/g, '');
  if (!/^\d{3,6}$/.test(digits)) return null;
  const value = Number(digits);
  return value >= 100 && value <= 250_000 ? value : null;
}
