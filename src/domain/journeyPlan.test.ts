import { draftJourney, draftOf, draftProblem, journeyOf, placeOfCode, usualArrival, type JourneyDraft, type PlaceBook, type PlanSource } from './journeyPlan';
import { readWorldAirports } from './worldAirports';

const place = (name: string, latitude: number, longitude: number, timezone = 'Europe/Paris', aliases: string[] = []) => ({ name, latitude, longitude, timezone, aliases });
const airport = (code: string, name: string, latitude: number, longitude: number, timezone: string, aliases: string[]) => ({
  code,
  name,
  aliases,
  country: 'XX',
  point: { latitude, longitude },
  timezone,
});

const book: PlaceBook = {
  airports: [
    airport('AJA', 'Ajaccio', 41.92, 8.8, 'Europe/Paris', ['ajaccio']),
    airport('LUX', 'Luxembourg', 49.63, 6.21, 'Europe/Luxembourg', ['luxembourg']),
    airport('FCO', 'Rome', 41.8, 12.24, 'Europe/Rome', ['rome']),
    airport('CDG', 'Paris', 49.01, 2.55, 'Europe/Paris', ['paris']),
  ],
  towns: [
    place('Paris', 48.86, 2.35),
    place('Lyon', 45.76, 4.84),
    place('Aix-en-Provence', 43.53, 5.45),
    place('Porto', 41.15, -8.61, 'Europe/Lisbon'),
    place('Bâle', 47.56, 7.57, 'Europe/Zurich', ['basel']),
    place('Tokyo', 35.69, 139.69, 'Asia/Tokyo'),
    place('Luxembourg', 49.61, 6.13, 'Europe/Luxembourg'),
  ],
  stations: [place('Lyon Part Dieu', 45.76, 4.86), place('Paris Gare de Lyon', 48.84, 2.37), place('Lyon Perrache', 45.75, 4.83)],
  world: readWorldAirports({
    v: 1,
    countries: ['FR', 'JP', 'GR', 'CA', 'DE'],
    zones: ['Europe/Paris', 'Asia/Tokyo', 'Europe/Athens', 'America/Toronto', 'Europe/Berlin'],
    rows: [
      ['FSC', 'LFKF', 'Figari', 0, 4150, 910, 0],
      ['HND', 'RJTT', 'Tokyo', 1, 3555, 13978, 1],
      ['VOL', 'LGBL', 'Nea Anchialos', 2, 3922, 2279, 2],
      ['YUL', 'CYUL', 'Montreal', 3, 4547, -7374, 3],
      ['FRA', 'EDDF', 'Frankfurt', 4, 5003, 857, 4],
    ],
  }),
};

const source = (type: PlanSource['type'], title: string, more: Partial<PlanSource> = {}): PlanSource => ({
  type,
  title,
  startsAt: '2026-12-26T13:00:00.000Z',
  startTimezone: 'Europe/Paris',
  ...more,
});
const ends = (plan: PlanSource) => {
  const draft = draftJourney(plan, book);
  return [draft?.from?.name ?? null, draft?.to?.name ?? null];
};

describe('les deux villes d’un vol', () => {
  it.each([
    ['Vol AF7690 Ajaccio → Luxembourg', ['Ajaccio', 'Luxembourg']],
    ['Vol Ajaccio Luxembourg', ['Ajaccio', 'Luxembourg']],
    ['Vol AF7690 - Ajaccio - Luxembourg', ['Ajaccio', 'Luxembourg']],
    ['Vol de Rome à Paris', ['Rome', 'Paris']],
    ['Vol pour Rome', [null, 'Rome']],
    ['Vol depuis Rome', ['Rome', null]],
    ['Vol → Rome', [null, 'Rome']],
    ['Vol AC834 YUL → FRA', ['Montreal', 'Frankfurt']],
    ['Vol Figari → Luxembourg', ['Figari', 'Luxembourg']],
    ['Vol Ajaccio → Bâle', ['Ajaccio', 'Bâle']],
  ])('« %s »', (title, expected) => {
    expect(ends(source('flight', title))).toEqual(expected);
  });

  it('ne prend pas un mot de trois lettres pour un aéroport (« VOL » est en Grèce)', () => {
    expect(ends(source('flight', 'VOL AF123 → LUX'))).toEqual([null, 'Luxembourg']);
    expect(ends(source('flight', 'VOL 26 DEC'))).toEqual([null, null]);
  });

  it('croit d’abord le billet scanné, puis les aéroports placés', () => {
    const barcode = 'M1DUPONT/LEA          EABCDEF AJALUXLG 8312 360Y012A0001 100';
    expect(ends(source('flight', 'Vacances', { barcode }))).toEqual(['Ajaccio', 'Luxembourg']);
    expect(draftJourney(source('flight', 'Vacances', { barcode }), book)?.number).toBe('LG8312');
    expect(ends(source('flight', 'Retour', { latitude: 41.92, longitude: 8.8, endLatitude: 49.63, endLongitude: 6.21 }))).toEqual(['Ajaccio', 'Luxembourg']);
    expect(ends(source('flight', 'Retour', { location: 'Aéroport d’Ajaccio Napoléon-Bonaparte', endLocation: 'Luxembourg' }))).toEqual(['Ajaccio', 'Luxembourg']);
  });

  it('une seule ville écrite deux fois : on ne devine pas l’autre', () => {
    expect(ends(source('flight', 'Vol pour Rome', { location: 'Aéroport de Rome' }))).toEqual(['Rome', null]);
  });

  it('retrouve un aéroport par son code, avec le nom français s’il existe', () => {
    expect(placeOfCode('LUX', book)).toMatchObject({ name: 'Luxembourg', timezone: 'Europe/Luxembourg' });
    expect(placeOfCode('HND', book)).toMatchObject({ name: 'Tokyo', timezone: 'Asia/Tokyo' });
    expect(placeOfCode('ZZZ', book)).toBeNull();
    expect(placeOfCode(undefined, book)).toBeNull();
  });
});

describe('les deux villes des autres trajets', () => {
  it.each([
    ['train', 'TGV 6612 Paris Gare de Lyon → Lyon Part-Dieu', ['Paris Gare de Lyon', 'Lyon Part Dieu']],
    ['train', 'Train Paris-Lyon', ['Paris', 'Lyon']],
    ['bus', 'Bus Paris → Bâle', ['Paris', 'Bâle']],
    ['bus', 'FlixBus Lyon - Basel', ['Lyon', 'Bâle']],
    ['car', 'Gare de Lyon → Aix-en-Provence', ['Paris', 'Aix-en-Provence']],
    ['boat', 'Ferry vers Porto-Vecchio', [null, null]],
  ] as const)('%s « %s »', (type, title, expected) => {
    expect(ends(source(type, title))).toEqual(expected);
  });

  it('un trajet en voiture part de la VILLE d’à côté, jamais du point de la maison', () => {
    const draft = draftJourney(source('car', 'En route', { latitude: 45.7712, longitude: 4.8903, endLocation: '3 rue de Paris, Lyon' }), book);
    expect(draft?.from).toEqual({ name: 'Lyon', latitude: 45.76, longitude: 4.84, timezone: 'Europe/Paris' });
    const home = draftJourney(source('car', 'En route', { latitude: 45.7712, longitude: 4.8903, endLocation: '3 rue de Lyon, Paris' }), book);
    expect(home).toMatchObject({ from: { name: 'Lyon' }, to: { name: 'Paris' } });
    expect(JSON.stringify(home)).not.toMatch(/45\.77|4\.89|rue/);
  });

  it('un point loin de toute ville connue reste à dire', () => {
    expect(ends(source('car', 'En route', { latitude: 44.2, longitude: 3.1 }))).toEqual([null, null]);
  });

  it('une visite n’est pas un trajet', () => {
    expect(draftJourney(source('activity', 'Paris → Lyon'), book)).toBeNull();
  });
});

describe('les heures', () => {
  it('celles d’un billet sont celles de chaque ville, même rangées dans le fuseau du voyage', () => {
    // Écrit « départ 10:30, arrivée 07:05 » dans un voyage à Tokyo.
    const draft = draftJourney(
      source('flight', 'Vol Paris → Tokyo', {
        startsAt: '2026-12-26T01:30:00.000Z',
        startTimezone: 'Asia/Tokyo',
        endsAt: '2026-12-26T22:05:00.000Z',
        endTimezone: 'Asia/Tokyo',
      }),
      { ...book, airports: [...book.airports, airport('HND', 'Tokyo', 35.55, 139.78, 'Asia/Tokyo', ['tokyo'])] },
    );
    expect(draft).toMatchObject({ departure: { day: 26, hour: 10, minute: 30 }, arrival: { day: 27, hour: 7, minute: 5 } });
    expect(journeyOf(draft as JourneyDraft)).toMatchObject({ departsAt: '2026-12-26T09:30:00.000Z', arrivesAt: '2026-12-26T22:05:00.000Z' });
  });

  it('sans heure d’arrivée, elle est estimée, et on le dit', () => {
    const draft = draftJourney(source('flight', 'Vol Ajaccio → Luxembourg'), book) as JourneyDraft;
    expect(draft.arrival).toBeNull();
    expect(usualArrival(draft)).toMatchObject({ day: 26, hour: 15 });
    expect(journeyOf(draft)?.estimated).toBe(true);
  });

  it('n’en croit pas une impossible : la date du retour, ou une arrivée avant le départ', () => {
    for (const endsAt of ['2027-01-03T10:00:00.000Z', '2026-12-26T12:00:00.000Z']) {
      expect(draftJourney(source('flight', 'Vol Ajaccio → Luxembourg', { endsAt }), book)?.arrival).toBeNull();
      expect(draftJourney(source('flight', 'Vacances', { endsAt }), book)?.arrival).toBeNull();
    }
  });
});

describe('le numéro', () => {
  const number = (type: PlanSource['type'], title: string, reference = '') => draftJourney(source(type, title, { reference }), book)?.number;

  it('vient du titre', () => {
    expect(number('flight', 'Vol AF 7690 Ajaccio → Luxembourg')).toBe('AF7690');
    expect(number('train', 'TGV 6612 Paris → Lyon')).toBe('6612');
    expect(number('train', 'Paris → Lyon, train 2026')).toBe('2026');
    expect(number('bus', 'Bus 1234 Paris → Lyon')).toBe('');
  });

  it('n’est jamais le numéro du dossier, une date, une heure ou un prix', () => {
    for (const reference of ['QX4T8P', 'AB1234', 'LG 8312']) expect(number('flight', 'Vol Ajaccio → Luxembourg', reference)).toBe('');
    expect(number('train', 'TGV Paris → Lyon', '482915')).toBe('');
    // Le dossier recopié dans le titre non plus.
    expect(number('train', 'Train 482915 Paris → Lyon', 'n° 482 915')).toBe('');
    expect(number('train', 'Train 6612 Paris → Lyon', 'TKRB7W')).toBe('6612');
    expect(number('train', 'Paris → Lyon 26 décembre 2026, 120 €, 14:050', 'TKRB7W')).toBe('');
  });
});

describe('avant de le montrer', () => {
  const draft = draftJourney(source('flight', 'Vol AF7690 Ajaccio → Luxembourg', { endsAt: '2026-12-26T15:00:00.000Z' }), book) as JourneyDraft;

  it('dit ce qui manque, dans l’ordre de l’écran', () => {
    expect(draftProblem(draft)).toBeNull();
    expect(draftProblem({ ...draft, from: null })).toBe('from');
    expect(draftProblem({ ...draft, to: null })).toBe('to');
    expect(draftProblem({ ...draft, to: draft.from })).toBe('same');
    expect(draftProblem({ ...draft, departure: null })).toBe('departure');
    expect(draftProblem({ ...draft, arrival: { year: 2026, month: 12, day: 26, hour: 9, minute: 0 } })).toBe('arrival');
  });

  it('se rouvre tel qu’il a été montré', () => {
    const journey = journeyOf(draft)!;
    expect(journeyOf(draftOf(journey))).toEqual(journey);
  });
});
