import {
  decodeSkiResort,
  findSkiResort,
  isSkiDestinationKey,
  isSkiSeason,
  searchSkiResorts,
  skiAltitudes,
  skiResortAsDestination,
  skiSearchQuery,
  skiSeason,
  topSkiResorts,
  type SkiResortRow,
} from './skiResorts';

// Stations inventées : seuls la forme des lignes et les règles sont testés ici.
const ROWS: SkiResortRow[] = [
  ['Q1', 'Val Blanche', 'FR', 45.3, 6.58, 1850, 3230, 30, 'https://valblanche.example/', 'Val Blanche', 'White Valley'],
  ['Q2', 'Les Sapins', 'FR', 45.9, 6.8, 1100, 0, 5, 'http://sapins.example/', '', ''],
  ['Q3', 'Valmont', 'CH', 46.1, 7.2, 0, 0, 12, '', '', 'Valberg|Monte Val'],
  ['Q4', 'Val Blanche', 'IT', 45.0, 7.0, 1500, 1500, 2, '', '', ''],
  ['Q5', 'Åre du Nord', 'SE', 63.4, 13.1, 380, 1270, 40, 'https://are.example/', '', ''],
];
const RESORTS = ROWS.map(decodeSkiResort);

describe('stations de ski', () => {
  it('décode une ligne : altitudes inconnues à `null`, lien en https seulement', () => {
    expect(RESORTS[0]).toMatchObject({ id: 'Q1', name: 'Val Blanche', country: 'FR', low: 1850, high: 3230, website: 'https://valblanche.example/', aliases: ['White Valley'] });
    // Un site qui n'est pas en https n'est jamais ouvert ; une seule altitude = pas de « haut ».
    expect(RESORTS[1]).toMatchObject({ low: 1100, high: null, website: null, wikipedia: null, aliases: [] });
    expect(RESORTS[2]).toMatchObject({ low: null, high: null, aliases: ['Valberg', 'Monte Val'] });
    // Deux altitudes égales : une seule est annoncée.
    expect(RESORTS[3]).toMatchObject({ low: 1500, high: null });
    expect(skiAltitudes(RESORTS[0]!)).toEqual({ low: 1850, high: 3230 });
    expect(skiAltitudes(RESORTS[2]!)).toBeNull();
  });

  it('retrouve une station par son nom exact, sans accents ni pays, la plus connue d’abord', () => {
    expect(findSkiResort('val blanche', RESORTS)?.id).toBe('Q1');
    expect(findSkiResort('Val Blanche, France', RESORTS)?.id).toBe('Q1');
    expect(findSkiResort('White Valley', RESORTS)?.id).toBe('Q1');
    expect(findSkiResort('are du nord', RESORTS)?.id).toBe('Q5');
    // Road trip : la première étape.
    expect(findSkiResort('Les Sapins (2 nuits) → Valmont', RESORTS)?.id).toBe('Q2');
    expect(findSkiResort('Val', RESORTS)).toBeNull();
    expect(findSkiResort('', RESORTS)).toBeNull();
  });

  it('propose pendant la saisie : début du nom d’abord, puis début d’un mot, par notoriété', () => {
    expect(searchSkiResorts('va', RESORTS)).toEqual([]);
    expect(searchSkiResorts('val', RESORTS).map((resort) => resort.id)).toEqual(['Q1', 'Q3', 'Q4']);
    expect(searchSkiResorts('sap', RESORTS).map((resort) => resort.id)).toEqual(['Q2']);
    expect(searchSkiResorts('nord', RESORTS).map((resort) => resort.id)).toEqual(['Q5']);
    // Le nom est déjà complet : cette station n'est plus proposée.
    expect(searchSkiResorts('Valmont', RESORTS)).toEqual([]);
    expect(searchSkiResorts('val', RESORTS, 2)).toHaveLength(2);
    expect(topSkiResorts(RESORTS, 2).map((resort) => resort.id)).toEqual(['Q5', 'Q1']);
  });

  it('devient une destination : le pays règle fuseau, devise et papiers', () => {
    const destination = skiResortAsDestination(RESORTS[2]!);
    expect(destination).toEqual({ key: 'ski-Q3', name: 'Valmont', country: 'CH', aliases: ['Valberg', 'Monte Val'] });
    expect(isSkiDestinationKey(destination.key)).toBe(true);
    expect(isSkiDestinationKey('paris')).toBe(false);
  });

  it('nomme la saison de ski : de juillet à juin', () => {
    expect(skiSeason('2026-12-22')).toBe('2026-2027');
    expect(skiSeason('2027-02-10')).toBe('2026-2027');
    expect(skiSeason('2027-06-30')).toBe('2026-2027');
    expect(skiSeason('2027-07-01')).toBe('2027-2028');
    expect(skiSeason('pas une date')).toBe('');
    // Au sud de l'équateur, l'hiver tient dans une année.
    expect(skiSeason('2027-07-15', -33)).toBe('2027');
    expect(skiSeason('2026-12-15', -33)).toBe('2027');
  });

  it('repère un séjour d’hiver : de décembre à avril', () => {
    expect(['2026-12-01', '2027-01-15', '2027-04-30'].map((day) => isSkiSeason(day))).toEqual([true, true, true]);
    expect(['2027-05-01', '2027-08-10', '2027-11-30', 'pas une date'].map((day) => isSkiSeason(day))).toEqual([false, false, false, false]);
    expect(['2027-07-15', '2027-01-15'].map((day) => isSkiSeason(day, -33))).toEqual([true, false]);
  });

  it('prépare des recherches web neutres : sujet, station, saison pour les prix seulement', () => {
    const resort = RESORTS[0]!;
    expect(skiSearchQuery('passes', resort, '2027-02-10')).toBe('forfait ski tarifs Val Blanche 2026-2027');
    expect(skiSearchQuery('lodging', resort, '2027-02-10')).toBe('logement location Val Blanche 2026-2027');
    expect(skiSearchQuery('pistes', resort, '2027-02-10')).toBe('plan des pistes Val Blanche');
    expect(skiSearchQuery('snow', resort, null)).toBe('enneigement bulletin neige Val Blanche');
    expect(skiSearchQuery('passes', resort, null)).toBe('forfait ski tarifs Val Blanche');
  });
});
