import {
  followSource,
  instantOf,
  journeyNumber,
  journeyPhase,
  journeyText,
  journeyTimes,
  journeyTitle,
  placeName,
  readJourney,
  readSource,
  sameRide,
  shareDone,
  usualMinutes,
  withArrival,
  withDelay,
  withNewTimes,
  withoutDelay,
  type Journey,
} from './journey';
import { journeyLine, journeyTrack, onGround, spotAt } from './journeyPath';

const AJACCIO = { name: 'Ajaccio', latitude: 41.92, longitude: 8.8, timezone: 'Europe/Paris' };
const LUXEMBOURG = { name: 'Luxembourg', latitude: 49.62, longitude: 6.2, timezone: 'Europe/Luxembourg' };
const at = (time: string) => Date.parse(`2026-12-26T${time}:00.000Z`);

const flight: Journey = {
  vehicle: 'plane',
  from: AJACCIO,
  to: LUXEMBOURG,
  departsAt: '2026-12-26T13:00:00.000Z',
  arrivesAt: '2026-12-26T15:00:00.000Z',
  number: 'AF7690',
};

describe('ce qui arrive d’un autre téléphone', () => {
  it('garde un trajet correct tel quel', () => {
    expect(readJourney(flight)).toEqual(flight);
    expect(readJourney(JSON.parse(JSON.stringify(withDelay(flight, 30, at('12:00')))))).toEqual(withDelay(flight, 30, at('12:00')));
  });

  it('n’en garde que ce qu’il connaît : ni référence, ni place, ni adresse glissée en plus', () => {
    const read = readJourney({ ...flight, reference: 'ABC123', seat: '12A', from: { ...AJACCIO, address: '12 rue des Lilas' } });
    expect(read).toEqual(flight);
  });

  it('arrondit les points à un kilomètre', () => {
    const read = readJourney({ ...flight, from: { ...AJACCIO, latitude: 41.923611, longitude: 8.802917 } });
    expect(read?.from).toMatchObject({ latitude: 41.92, longitude: 8.8 });
  });

  it.each([
    ['rien', null],
    ['un véhicule inconnu', { ...flight, vehicle: 'fusée' }],
    ['un point impossible', { ...flight, to: { ...LUXEMBOURG, latitude: 412 } }],
    ['un point qui n’est pas un nombre', { ...flight, to: { ...LUXEMBOURG, longitude: '6.2' } }],
    ['un fuseau inventé', { ...flight, to: { ...LUXEMBOURG, timezone: 'Europe/Atlantide' } }],
    ['une arrivée avant le départ', { ...flight, arrivesAt: '2026-12-26T12:00:00.000Z' }],
    ['un trajet d’une semaine', { ...flight, arrivesAt: '2027-01-02T15:00:00.000Z' }],
    ['une date qui n’en est pas une', { ...flight, departsAt: 'demain' }],
    ['deux fois le même endroit', { ...flight, to: AJACCIO }],
    ['un lieu sans nom', { ...flight, from: { ...AJACCIO, name: '  ' } }],
  ])('refuse %s', (_name, value) => {
    expect(readJourney(value)).toBeNull();
  });

  it('nettoie un nom trop long ou piégé', () => {
    expect(placeName('  Porto\u202eVecchio\n ')).toBe('Porto Vecchio');
    expect(placeName('x'.repeat(200))).toHaveLength(48);
    expect(placeName(12)).toBe('');
  });

  it('lit un numéro de vol ou de train, rien d’autre', () => {
    expect(journeyNumber('af 7690')).toBe('AF7690');
    expect(journeyNumber('2471')).toBe('2471');
    expect(journeyNumber('Air France')).toBe('');
    expect(journeyNumber('ABCDEFGH123456')).toBe('');
  });

  it('écarte un retard ou une arrivée qui ne tiennent pas debout, sans perdre le trajet', () => {
    expect(readJourney({ ...flight, delay: { departure: -5, arrival: 1e9, at: 'x', done: 4 }, arrivedAt: 'hier' })).toEqual(flight);
  });

  it('« à bon port » dit après que le trajet s’est effacé : il ne revient pas sur la carte', () => {
    expect(readJourney({ ...flight, arrivedAt: '9999-01-01T00:00:00.000Z' })).toEqual(flight);
    expect(readJourney({ ...flight, arrivedAt: '2026-12-26T18:00:00.000Z' })).toEqual(flight);
    const late = withDelay(flight, 60, at('14:00'));
    expect(readJourney({ ...late, arrivedAt: '2026-12-26T18:30:00.000Z' })?.arrivedAt).toBe('2026-12-26T18:30:00.000Z');
  });
});

describe('où il en est', () => {
  it('passe de « prévu » à « fini »', () => {
    expect(journeyPhase(flight, Date.parse('2026-12-24T13:00:00Z'))).toBe('planned');
    expect(journeyPhase(flight, at('08:00'))).toBe('soon');
    expect(journeyPhase(flight, at('14:00'))).toBe('moving');
    expect(journeyPhase(flight, at('15:30'))).toBe('due');
    expect(journeyPhase(flight, at('18:30'))).toBe('over');
  });

  it('ne dit « arrivé » que si la personne l’a dit', () => {
    const landed = withArrival(flight, at('14:50'));
    expect(journeyPhase(landed, at('14:51'))).toBe('arrived');
    expect(journeyPhase(landed, at('18:00'))).toBe('over');
  });

  it('une arrivée dite « dans le futur » attend son heure (l’horloge de l’autre téléphone avance)', () => {
    const early = withArrival(flight, at('14:50'));
    expect(journeyPhase(early, at('14:45'))).toBe('moving');
    const far = { ...flight, arrivedAt: '9999-01-01T00:00:00.000Z' };
    expect([at('14:00'), at('15:30'), at('18:30')].map((now) => journeyPhase(far, now))).toEqual(['moving', 'due', 'over']);
  });

  it('avance régulièrement, et l’inverse retombe sur le même instant', () => {
    expect(shareDone(flight, at('12:00'))).toBe(0);
    expect(shareDone(flight, at('14:00'))).toBeCloseTo(0.5);
    expect(shareDone(flight, at('16:00'))).toBe(1);
    expect(instantOf(flight, 0.5)).toBe(at('14:00'));
    expect(instantOf(flight, 0)).toBe(at('13:00'));
    expect(instantOf(flight, 1)).toBe(at('15:00'));
  });
});

describe('le retard', () => {
  it('avant le départ : tout se décale', () => {
    const late = withDelay(flight, 30, at('12:00'));
    expect(journeyTimes(late)).toEqual({ start: at('13:30'), end: at('15:30') });
    expect(journeyPhase(late, at('13:10'))).toBe('soon');
    expect(journeyTimes(withDelay(late, 15, at('12:10')))).toEqual({ start: at('13:45'), end: at('15:45') });
    expect(withoutDelay(late, at('12:20'))).toEqual(flight);
  });

  it('en route : l’arrivée recule, le véhicule ne revient pas en arrière', () => {
    const now = at('14:00');
    const late = withDelay(flight, 60, now);
    expect(journeyTimes(late)).toEqual({ start: at('13:00'), end: at('16:00') });
    expect(shareDone(late, now)).toBeCloseTo(shareDone(flight, now));
    expect(shareDone(late, at('15:00'))).toBeCloseTo(0.75);
    expect(instantOf(late, 0.75)).toBeCloseTo(at('15:00'), -2);
    // Impossible de l'effacer en route : il sauterait en avant.
    expect(withoutDelay(late, now)).toBe(late);
  });

  it('annoncé après l’heure prévue : compté à partir de maintenant', () => {
    const late = withDelay(flight, 15, at('15:20'));
    expect(journeyTimes(late).end).toBe(at('15:35'));
    expect(journeyPhase(late, at('15:21'))).toBe('moving');
  });

  it('deux retards de suite gardent la place atteinte', () => {
    const one = withDelay(flight, 30, at('14:00'));
    const two = withDelay(one, 30, at('14:30'));
    expect(shareDone(two, at('14:30'))).toBeCloseTo(shareDone(one, at('14:30')));
    expect(journeyTimes(two).end).toBe(at('16:00'));
  });
});

describe('quand le billet change', () => {
  it('suit la nouvelle heure et oublie l’ancien retard', () => {
    const moved = withNewTimes(withDelay(flight, 30, at('12:00')), '2026-12-27T13:00:00.000Z', null);
    expect(moved).toEqual({ ...flight, departsAt: '2026-12-27T13:00:00.000Z', arrivesAt: '2026-12-27T15:00:00.000Z' });
  });

  it('ne touche à rien si l’heure est la même', () => {
    const late = withDelay(flight, 30, at('12:00'));
    expect(withNewTimes(late, flight.departsAt, flight.arrivesAt)).toBe(late);
  });

  it('une arrivée écrite remplace l’arrivée estimée', () => {
    expect(withNewTimes({ ...flight, estimated: true }, flight.departsAt, '2026-12-26T15:20:00.000Z').estimated).toBeUndefined();
    expect(withNewTimes({ ...flight, estimated: true }, '2026-12-26T14:00:00.000Z', null).estimated).toBe(true);
  });
});

describe('quand l’événement bouge', () => {
  // L'heure de l'événement a été lue dans un autre fuseau que celui de la ville : on compare les écarts, pas les heures.
  const before = { startsAt: '2026-12-26T05:00:00.000Z', endsAt: '2026-12-26T07:00:00.000Z' };

  it('suit le départ, et l’arrivée du même coup', () => {
    expect(followSource(flight, before, { startsAt: '2026-12-26T06:30:00.000Z', endsAt: '2026-12-26T08:30:00.000Z' })).toMatchObject({
      departsAt: '2026-12-26T14:30:00.000Z',
      arrivesAt: '2026-12-26T16:30:00.000Z',
    });
  });

  it('suit l’arrivée seule', () => {
    expect(followSource(flight, before, { ...before, endsAt: '2026-12-26T07:20:00.000Z' })).toMatchObject({ departsAt: flight.departsAt, arrivesAt: '2026-12-26T15:20:00.000Z' });
  });

  it('une arrivée impossible ne casse pas le trajet : il garde sa durée', () => {
    expect(followSource(flight, before, { startsAt: '2026-12-27T05:00:00.000Z', endsAt: '2026-12-26T01:00:00.000Z' })).toMatchObject({
      departsAt: '2026-12-27T13:00:00.000Z',
      arrivesAt: '2026-12-27T15:00:00.000Z',
    });
  });

  it('ne dit rien quand rien n’a changé, ni une fois arrivé', () => {
    expect(followSource(flight, before, { ...before })).toBeNull();
    expect(followSource(flight, before, { ...before, endsAt: null })).toBeNull();
    expect(followSource(withArrival(flight, at('15:00')), before, { startsAt: '2026-12-26T06:30:00.000Z', endsAt: null })).toBeNull();
  });

  it('relit les heures d’origine reçues d’un autre téléphone', () => {
    expect(readSource(before)).toEqual(before);
    expect(readSource({ startsAt: before.startsAt, endsAt: 'demain' })).toEqual({ startsAt: before.startsAt, endsAt: null });
    expect(readSource({ endsAt: before.endsAt })).toBeNull();
    expect(readSource(null)).toBeNull();
  });
});

describe('ce que le chat en dit', () => {
  it('les deux villes, puis l’heure de départ là-bas, retard compris', () => {
    expect(journeyTitle(flight)).toBe('✈️ Ajaccio → Luxembourg');
    expect(journeyText(flight)).toBe('✈️ Ajaccio → Luxembourg · sam. 26 déc. · 14:00');
    expect(journeyText(withDelay(flight, 30, at('12:00')))).toBe('✈️ Ajaccio → Luxembourg · sam. 26 déc. · 14:30');
  });
});

describe('plusieurs personnes dans le même véhicule', () => {
  it('même vol, même voiture ; pas le train d’après', () => {
    expect(sameRide(flight, { ...flight })).toBe(true);
    expect(sameRide(flight, { ...flight, number: 'AF7692' })).toBe(false);
    expect(sameRide({ ...flight, number: undefined }, { ...flight, departsAt: '2026-12-26T13:05:00.000Z' })).toBe(true);
    expect(sameRide({ ...flight, number: undefined }, { ...flight, departsAt: '2026-12-26T14:05:00.000Z' })).toBe(false);
    expect(sameRide(flight, { ...flight, vehicle: 'train' })).toBe(false);
    expect(sameRide(flight, { ...flight, to: AJACCIO, from: LUXEMBOURG })).toBe(false);
  });
});

describe('durée estimée', () => {
  it('reste proche des vrais horaires', () => {
    // Ajaccio → Luxembourg, 880 km : 1 h 40 ; Paris → Strasbourg, 400 km en TGV : autour de 2 h 30 en comptant les détours.
    expect(usualMinutes('plane', 880)).toBe(100);
    expect(usualMinutes('train', 400)).toBeGreaterThanOrEqual(105);
    expect(usualMinutes('train', 400)).toBeLessThanOrEqual(165);
    expect(usualMinutes('car', 380)).toBeGreaterThan(300);
    expect(usualMinutes('car', 1)).toBe(10);
  });
});

describe('le chemin', () => {
  it('un vol part du sol, monte, redescend et arrive à l’heure', () => {
    const track = journeyTrack(flight);
    expect(track[0]).toEqual([8.8, 41.92, 0, at('13:00')]);
    expect(track[track.length - 1]).toEqual([6.2, 49.62, 0, at('15:00')]);
    expect(Math.max(...track.map((point) => point[2]))).toBeGreaterThan(9000);
    expect(spotAt(track, at('14:00')).metres).toBeGreaterThan(9000);
    for (let i = 1; i < track.length; i++) expect(track[i][3]).toBeGreaterThanOrEqual(track[i - 1][3]);
    expect(onGround(flight, at('13:04'))).toBe(true);
    expect(onGround(flight, at('14:00'))).toBe(false);
    expect(onGround(flight, at('14:59'))).toBe(true);
  });

  it('attend au départ et s’arrête à l’arrivée', () => {
    const track = journeyTrack(flight);
    expect(spotAt(track, at('09:00'))).toEqual({ lon: 8.8, lat: 41.92, metres: 0 });
    expect(spotAt(track, at('20:00'))).toEqual({ lon: 6.2, lat: 49.62, metres: 0 });
  });

  it('suit les rails quand on les connaît, sinon une courbe entre les deux villes', () => {
    const train: Journey = { ...flight, vehicle: 'train' };
    const rails = [[8.8, 41.92], [7, 44], [6.5, 47], [6.2, 49.62]] as const;
    const track = journeyTrack(train, rails);
    expect(track.map((point) => [point[0], point[1]])).toEqual(rails.map((point) => [...point]));
    expect(track[0][3]).toBe(at('13:00'));
    expect(track[3][3]).toBe(at('15:00'));
    const curve = journeyLine(train);
    expect(curve[0][0]).toBeCloseTo(8.8);
    expect(curve[curve.length - 1][1]).toBeCloseTo(49.62);
    expect(journeyTrack(train).every((point) => point[2] === 0)).toBe(true);
  });

  it('va moins vite là où les rails sont lents : en ville, au pas ; en pleine campagne, à toute allure', () => {
    const train: Journey = { ...flight, vehicle: 'train' };
    // Quatre points à la même distance l'un de l'autre, mais le premier bout prend la moitié du temps.
    const rails = [[6, 45], [6, 46], [6, 47], [6, 48]] as const;
    const even = journeyTrack(train, rails);
    const paced = journeyTrack(train, rails, [0, 600, 900, 1200]);
    expect(paced[1][3]).toBeGreaterThan(even[1][3]);
    expect(paced[1][3]).toBeGreaterThan(at('13:55'));
    expect([paced[0][3], paced[3][3]]).toEqual([at('13:00'), at('15:00')]);
    // Des durées qui ne vont pas avec le tracé ne servent pas.
    expect(journeyTrack(train, rails, [0, 10])).toEqual(even);
    expect(journeyTrack(train, rails, [0, 0, 0, 0])).toEqual(even);
  });

  it('un retard en route ne fait pas bouger le véhicule à l’instant où on le dit', () => {
    const now = at('14:00');
    const [before, after] = [journeyTrack(flight), journeyTrack(withDelay(flight, 45, now))].map((track) => spotAt(track, now));
    // À un kilomètre près, sur près de neuf cents.
    expect(Math.abs(after.lon - before.lon)).toBeLessThan(0.01);
    expect(Math.abs(after.lat - before.lat)).toBeLessThan(0.01);
  });

  it('passe le Pacifique sans faire le tour de la Terre', () => {
    const pacific: Journey = {
      ...flight,
      from: { name: 'Tokyo', latitude: 35.55, longitude: 139.78, timezone: 'Asia/Tokyo' },
      to: { name: 'Los Angeles', latitude: 33.94, longitude: -118.41, timezone: 'America/Los_Angeles' },
      arrivesAt: '2026-12-26T23:00:00.000Z',
    };
    const track = journeyTrack(pacific);
    for (let ms = at('13:00'); ms <= at('23:00'); ms += 600_000) {
      const { lon } = spotAt(track, ms);
      expect(Math.abs(lon)).toBeGreaterThan(115);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });
});
