/**
 * Ce dont un voyage peut se passer, vu de France (comme `entryRules.ts`) : pas d'adaptateur là où nos prises entrent, pas d'anti-moustiques
 * en janvier à Annecy, pas de billets quand on prend la voiture. Fonctions PURES.
 *
 * Dans le doute (pays inconnu, logement pas encore choisi), la ligne RESTE : mieux vaut la rayer que l'oublier.
 */
export const PACKING_NEEDS = ['abroad', 'healthCard', 'adapter', 'tickets', 'booking', 'night', 'sun', 'mosquitoes'] as const;
export type PackingNeed = (typeof PACKING_NEEDS)[number];

export type Season = 'winter' | 'spring' | 'summer' | 'autumn' | 'hot';
/** `hot` : chaud toute l'année. */
export const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn', 'hot'];

/** La France et ses départements d'outre-mer : mêmes papiers, mêmes prises. */
const FRANCE = new Set(['FR', 'GP', 'MQ', 'GF', 'RE', 'YT']);

const codes = (text: string): ReadonlySet<string> => new Set(text.split(' '));

/** Carte européenne d'assurance maladie : Union européenne, Islande, Liechtenstein, Norvège, Suisse, Royaume-Uni (ameli.fr et cleiss.fr, décembre 2026). */
const HEALTH_CARD = codes('AT BE BG CH CY CZ DE DK EE ES FI GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK');

/**
 * Là où toutes les prises sont de type C, E ou F : la nôtre y entre. Relevé du 30 décembre 2026, pays où concordent la liste de la CEI
 * (« World plugs », citée par Wikipédia) et Wikidata (P2853). Absents : Italie, Suisse, Danemark… où elle n'entre pas partout.
 */
const SAME_PLUGS = codes(
  'AD AL AM AT AZ BA BE BF BG BI BJ BY CF CG CI CM CV CZ DE DJ DZ EE EG ES FI GE GQ GR HR HU ID IR IS KG KM KR KZ LT LU LV MA MC MD ME MK ML MN NC NL NO PL PT RO RS RU SE SI SK SR ST TN TR UA XK',
);

/** Pays où il fait chaud toute l'année, même si leur latitude ne le dit pas. */
const HOT = new Set(['TH', 'AE']);

/** Latitude de nos étés et de nos hivers, quand on ne sait pas où l'on va. */
const HERE = 45;
const TROPIC = 23.5;

/** Saison d'un mois (1 à 12) à cette latitude : inversée dans l'hémisphère sud, chaude toute l'année sous les tropiques, hivers doux juste au-dessus. */
export function seasonOfMonth(month: number, latitude = HERE): Season {
  const away = Math.abs(latitude);
  if (away < TROPIC) return 'hot';
  const local = localMonth(month, latitude);
  if (local === 12 || local <= 2) return away < 30 ? 'spring' : 'winter';
  if (local <= 5) return 'spring';
  if (local <= 8) return 'summer';
  return 'autumn';
}

const localMonth = (month: number, latitude: number) => (latitude < 0 ? ((month + 5) % 12) + 1 : month);

export interface NeedsInput {
  /** Pays du voyage (codes « FR ») ; vide : inconnu. */
  countries: readonly string[];
  /** Latitudes des étapes connues. */
  latitudes: readonly number[];
  /** Mois du voyage (1 à 12). */
  months: readonly number[];
  /** 0 : on rentre le soir même. */
  nights?: number;
  /** Pas de billet à prendre (« On se débrouille », « Pas besoin »). */
  noTicket?: boolean;
  /** Rien à réserver pour dormir (chez soi, chez des proches). */
  noBooking?: boolean;
}

export interface TripClimate {
  seasons: Season[];
  /** De quoi craindre le soleil, les moustiques ; de quoi skier. */
  sun: boolean;
  mosquitoes: boolean;
  snow: boolean;
}

export function climateOf({ countries, latitudes, months }: NeedsInput): TripClimate {
  const places = latitudes.length > 0 ? latitudes : [HERE];
  const always = countries.length > 0 && countries.every((country) => HOT.has(country));
  const seasons = new Set<Season>(always ? ['hot'] : places.flatMap((latitude) => months.map((month) => seasonOfMonth(month, latitude))));
  const hot = seasons.has('hot');
  const some = (from: number, to: number) => places.some((latitude) => months.some((month) => localMonth(month, latitude) >= from && localMonth(month, latitude) <= to));
  return {
    seasons: SEASONS.filter((season) => seasons.has(season)),
    sun: hot || some(4, 9) || places.some((latitude) => Math.abs(latitude) < 35),
    mosquitoes: hot || some(5, 10),
    snow: some(12, 12) || some(1, 4),
  };
}

/** Les lignes à retirer. */
export function needlessFor(input: NeedsInput): PackingNeed[] {
  const { countries } = input;
  const climate = climateOf(input);
  const known = countries.length > 0;
  const away = countries.filter((country) => !FRANCE.has(country));
  const useless: Record<PackingNeed, boolean> = {
    abroad: known && away.length === 0,
    healthCard: known && !away.some((country) => HEALTH_CARD.has(country)),
    adapter: known && away.every((country) => SAME_PLUGS.has(country)),
    tickets: input.noTicket === true,
    booking: input.noBooking === true || input.nights === 0,
    night: input.nights === 0,
    sun: !climate.sun,
    mosquitoes: !climate.mosquitoes,
  };
  return PACKING_NEEDS.filter((need) => useless[need]);
}
