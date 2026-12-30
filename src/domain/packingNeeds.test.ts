import { climateOf, needlessFor, seasonOfMonth } from './packingNeeds';

const trip = (countries: string[], latitudes: number[], months: number[]) => ({ countries, latitudes, months });

describe('ce dont un voyage peut se passer', () => {
  it('saisons : la nôtre, inversée au sud, chaude sous les tropiques, douce juste au-dessus', () => {
    expect([1, 3, 6, 9, 12].map((month) => seasonOfMonth(month))).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter']);
    // Sydney, Bangkok, les Canaries.
    expect([1, 4, 7, 10].map((month) => seasonOfMonth(month, -33.9))).toEqual(['summer', 'autumn', 'winter', 'spring']);
    expect([1, 7].map((month) => seasonOfMonth(month, 13.7))).toEqual(['hot', 'hot']);
    expect([1, 7].map((month) => seasonOfMonth(month, 28.1))).toEqual(['spring', 'summer']);
  });

  it('plusieurs étapes : toutes les saisons rencontrées ; Dubaï est chaud toute l’année', () => {
    expect(climateOf(trip(['FR', 'TH'], [48.9, 13.7], [1])).seasons).toEqual(['winter', 'hot']);
    expect(climateOf(trip(['AE'], [25.1], [1])).seasons).toEqual(['hot']);
    expect(climateOf(trip([], [], [1])).seasons).toEqual(['winter']);
  });

  it('soleil, moustiques et neige suivent les mois du lieu', () => {
    expect(climateOf(trip(['FR'], [45.9], [1]))).toMatchObject({ sun: false, mosquitoes: false, snow: true });
    expect(climateOf(trip(['FR'], [43.3], [7]))).toMatchObject({ sun: true, mosquitoes: true, snow: false });
    expect(climateOf(trip(['AU'], [-33.9], [1]))).toMatchObject({ sun: true, mosquitoes: true, snow: false });
    expect(climateOf(trip(['MQ'], [14.6], [2]))).toMatchObject({ sun: true, mosquitoes: true });
  });

  it('en France et dans ses départements d’outre-mer : ni papiers de l’étranger, ni adaptateur', () => {
    expect(needlessFor(trip(['FR'], [45.9], [7]))).toEqual(['abroad', 'healthCard', 'adapter']);
    expect(needlessFor(trip(['MQ'], [14.6], [7]))).toEqual(['abroad', 'healthCard', 'adapter']);
  });

  it('l’adaptateur s’en va seulement là où notre prise entre partout', () => {
    for (const country of ['ES', 'DE', 'MA', 'ID']) expect(needlessFor(trip([country], [40], [7]))).toContain('adapter');
    for (const country of ['GB', 'CH', 'IT', 'DK', 'US', 'JP']) expect(needlessFor(trip([country], [40], [7]))).not.toContain('adapter');
    expect(needlessFor(trip(['FR', 'GB'], [48, 51], [7]))).toEqual([]);
  });

  it('la carte européenne d’assurance maladie : Royaume-Uni et Suisse compris, pas au Maroc', () => {
    for (const country of ['GB', 'CH', 'IT']) expect(needlessFor(trip([country], [45], [7]))).not.toContain('healthCard');
    expect(needlessFor(trip(['MA'], [31], [7]))).toContain('healthCard');
  });

  it('dans le doute, tout reste', () => {
    expect(needlessFor(trip([], [], [7]))).toEqual([]);
    expect(needlessFor({ ...trip([], [], [7]), noTicket: true, noBooking: true })).toEqual(['tickets', 'booking']);
  });
});
