import {
  ALL_DAYS,
  appleMapsDirectionsUrl,
  appleMapsPlaceUrl,
  appleMapsRouteUrl,
  appleMapsSearchUrl,
  buildItinerary,
  defaultDaySelection,
  endPointOf,
  eventPoints,
  formatCoordinates,
  formatCoordinatesPlain,
  formatDistance,
  googleMapsDirectionsUrl,
  googleMapsPlaceUrl,
  googleMapsRouteUrl,
  googleMapsSearchUrl,
  haversineMeters,
  isPlaced,
  isTransport,
  isValidLatitude,
  isValidLongitude,
  MAX_ROUTE_POINTS,
  missingPoints,
  parseCoordinates,
  pathLengthMeters,
  projectToSchema,
  regionForPoints,
  routeStops,
  samePoint,
  schemaScale,
  sequenceFor,
  sequenceSteps,
  sortByStart,
  spreadSchemaPoints,
  startPointOf,
  suggestedTravelMode,
  toGeoPoint,
  type GeoPoint,
} from './itinerary';
import { makeEvent, makeTrip } from './testing';
import type { PlanEvent } from './types';

// Lieux réels utilisés dans les tests.
const COLISEE: GeoPoint = { latitude: 41.8902, longitude: 12.4922 };
const TREVI: GeoPoint = { latitude: 41.9009, longitude: 12.4833 };
const VATICAN: GeoPoint = { latitude: 41.9065, longitude: 12.4536 };
const PANTHEON: GeoPoint = { latitude: 41.8986, longitude: 12.4769 };
const FIUMICINO: GeoPoint = { latitude: 41.8003, longitude: 12.2389 };
const CDG: GeoPoint = { latitude: 49.0097, longitude: 2.5479 };

/** Espace fine insécable utilisée dans les distances. */
const NNBSP = String.fromCharCode(0x202f);

let counter = 0;
/** Étape à Rome (fuseau de Rome, UTC+2 en mai). `time` est l'heure UTC. */
function step(day: string, time: string, overrides: Partial<PlanEvent> = {}): PlanEvent {
  counter += 1;
  return makeEvent({
    id: `e${counter}`,
    type: 'activity',
    title: `Étape ${counter}`,
    startsAt: `${day}T${time}:00.000Z`,
    startTimezone: 'Europe/Rome',
    location: '',
    endLocation: '',
    visibility: 'group',
    ...overrides,
  });
}

function at(point: GeoPoint): Pick<PlanEvent, 'latitude' | 'longitude'> {
  return { latitude: point.latitude, longitude: point.longitude };
}

function to(point: GeoPoint): Pick<PlanEvent, 'endLatitude' | 'endLongitude'> {
  return { endLatitude: point.latitude, endLongitude: point.longitude };
}

describe('points GPS', () => {
  it('valide les bornes : latitude -90..90, longitude -180..180', () => {
    expect(isValidLatitude(90)).toBe(true);
    expect(isValidLatitude(-90)).toBe(true);
    expect(isValidLatitude(90.0001)).toBe(false);
    expect(isValidLatitude(Number.NaN)).toBe(false);
    expect(isValidLatitude('41')).toBe(false);
    expect(isValidLatitude(null)).toBe(false);
    expect(isValidLongitude(180)).toBe(true);
    expect(isValidLongitude(-180.5)).toBe(false);
    expect(isValidLongitude(Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('ne fabrique un point que si les DEUX valeurs sont valables, arrondies à 6 décimales', () => {
    expect(toGeoPoint(41.89021234567, 12.49223456789)).toEqual({ latitude: 41.890212, longitude: 12.492235 });
    expect(toGeoPoint(41.89, null)).toBeNull();
    expect(toGeoPoint(undefined, 12.49)).toBeNull();
    expect(toGeoPoint(120, 12.49)).toBeNull();
    expect(toGeoPoint(0, 0)).toEqual({ latitude: 0, longitude: 0 });
    expect(Object.is(toGeoPoint(-0.0000001, 0)?.latitude, -0)).toBe(false);
  });

  it('lit le point d’une étape ; l’arrivée ne compte que pour un transport', () => {
    const visit = makeEvent({ type: 'activity', ...at(COLISEE), ...to(TREVI) });
    expect(startPointOf(visit)).toEqual(COLISEE);
    expect(endPointOf(visit)).toBeNull();
    expect(eventPoints(visit)).toEqual([COLISEE]);

    const flight = makeEvent({ type: 'flight', ...at(CDG), ...to(FIUMICINO) });
    expect(eventPoints(flight)).toEqual([CDG, FIUMICINO]);
    expect(missingPoints(flight)).toEqual({ start: false, end: false });

    const unplaced = makeEvent({ type: 'train' });
    expect(eventPoints(unplaced)).toEqual([]);
    expect(missingPoints(unplaced)).toEqual({ start: true, end: true });
    expect(missingPoints(makeEvent({ type: 'lodging' }))).toEqual({ start: true, end: false });
    // Une moitié de point (latitude seule) n'est pas un point.
    expect(startPointOf(makeEvent({ latitude: 41.9, longitude: null }))).toBeNull();
  });

  it('« sur la carte » : un point suffit, l’arrivée seule d’un transport aussi (règle de l’écran Hors ligne)', () => {
    expect(isPlaced(makeEvent({ type: 'flight', ...to(FIUMICINO) }))).toBe(true);
    expect(isPlaced(makeEvent({ type: 'flight', ...at(CDG) }))).toBe(true);
    expect(isPlaced(makeEvent({ type: 'activity', ...at(COLISEE) }))).toBe(true);
    // Une activité n'a pas d'arrivée : une vieille arrivée restée en base ne la place pas.
    expect(isPlaced(makeEvent({ type: 'activity', ...to(TREVI) }))).toBe(false);
    expect(isPlaced(makeEvent({ type: 'train' }))).toBe(false);
    // Le compteur de l'itinéraire suit exactement la même règle.
    const events = [
      step('2027-05-12', '05:10', { type: 'flight', ...to(FIUMICINO) }),
      step('2027-05-12', '09:00', { type: 'activity', ...to(TREVI) }),
      step('2027-05-12', '11:00', at(COLISEE)),
    ];
    expect(sequenceSteps(events).placedCount).toBe(events.filter(isPlaced).length);
    expect(events.filter(isPlaced)).toHaveLength(2);
  });

  it('reconnaît les transports', () => {
    expect((['flight', 'train', 'bus', 'car', 'boat'] as const).every(isTransport)).toBe(true);
    expect((['lodging', 'activity', 'other'] as const).some(isTransport)).toBe(false);
  });

  it('compare deux points', () => {
    expect(samePoint(COLISEE, { ...COLISEE })).toBe(true);
    expect(samePoint(COLISEE, TREVI)).toBe(false);
    expect(samePoint(null, null)).toBe(true);
    expect(samePoint(COLISEE, null)).toBe(false);
  });
});

describe('distances à vol d’oiseau', () => {
  it('mesure Colisée → fontaine de Trevi (environ 1,4 km)', () => {
    const meters = haversineMeters(COLISEE, TREVI);
    expect(meters).toBeGreaterThan(1350);
    expect(meters).toBeLessThan(1450);
    expect(haversineMeters(TREVI, COLISEE)).toBeCloseTo(meters, 6);
    expect(haversineMeters(COLISEE, COLISEE)).toBe(0);
  });

  it('mesure Paris CDG → Rome Fiumicino (environ 1 100 km)', () => {
    const km = haversineMeters(CDG, FIUMICINO) / 1000;
    expect(km).toBeGreaterThan(1090);
    expect(km).toBeLessThan(1115);
  });

  it('traverse la ligne de changement de date par le plus court', () => {
    const km = haversineMeters({ latitude: 0, longitude: 179.5 }, { latitude: 0, longitude: -179.5 }) / 1000;
    expect(km).toBeGreaterThan(110);
    expect(km).toBeLessThan(112);
  });

  it('additionne les segments d’un tracé', () => {
    expect(pathLengthMeters([])).toBe(0);
    expect(pathLengthMeters([COLISEE])).toBe(0);
    expect(pathLengthMeters([COLISEE, TREVI, VATICAN])).toBeCloseTo(
      haversineMeters(COLISEE, TREVI) + haversineMeters(TREVI, VATICAN),
      6,
    );
  });

  it('écrit les distances en français', () => {
    expect(formatDistance(0)).toBe(`0${NNBSP}m`);
    expect(formatDistance(846)).toBe(`850${NNBSP}m`);
    expect(formatDistance(994)).toBe(`990${NNBSP}m`);
    expect(formatDistance(997)).toBe(`1,0${NNBSP}km`);
    expect(formatDistance(1234)).toBe(`1,2${NNBSP}km`);
    expect(formatDistance(9960)).toBe(`10${NNBSP}km`);
    expect(formatDistance(12_400)).toBe(`12${NNBSP}km`);
    expect(formatDistance(1_105_300)).toBe(`1${NNBSP}105${NNBSP}km`);
    expect(formatDistance(Number.NaN)).toBe('');
    expect(formatDistance(-5)).toBe('');
  });
});

describe('suite d’étapes', () => {
  it('trie par heure et garde l’ordre d’origine à heure égale', () => {
    const a = step('2027-05-13', '10:00');
    const b = step('2027-05-13', '08:00');
    const c = step('2027-05-13', '10:00');
    const broken = step('2027-05-13', '09:00', { startsAt: 'jamais' });
    expect(sortByStart([a, b, c, broken]).map((event) => event.id)).toEqual([b.id, a.id, c.id, broken.id]);
  });

  it('numérote les étapes et mesure la distance depuis l’étape précédente', () => {
    const first = step('2027-05-13', '08:00', at(COLISEE));
    const second = step('2027-05-13', '12:00', at(PANTHEON));
    const third = step('2027-05-13', '15:00', at(TREVI));
    const sequence = sequenceSteps([first, second, third]);

    expect(sequence.steps.map((entry) => entry.number)).toEqual([1, 2, 3]);
    expect(sequence.steps.map((entry) => entry.day)).toEqual(['2027-05-13', '2027-05-13', '2027-05-13']);
    expect(sequence.steps[0]).toMatchObject({ distanceFromPrevious: null, previousNumber: null, legMeters: null });
    expect(sequence.steps[1].distanceFromPrevious).toBeCloseTo(haversineMeters(COLISEE, PANTHEON), 6);
    expect(sequence.steps[1].previousNumber).toBe(1);
    expect(sequence.steps[2].previousNumber).toBe(2);
    expect(sequence.path).toEqual([COLISEE, PANTHEON, TREVI]);
    expect(sequence.placedCount).toBe(3);
    expect(sequence.totalMeters).toBeCloseTo(pathLengthMeters([COLISEE, PANTHEON, TREVI]), 6);
    expect(sequence.transportMeters).toBe(0);
  });

  it('une étape sans point garde son numéro mais ne casse pas le tracé', () => {
    const first = step('2027-05-13', '08:00', at(COLISEE));
    const lunch = step('2027-05-13', '12:00');
    const third = step('2027-05-13', '15:00', at(TREVI));
    const sequence = sequenceSteps([first, lunch, third]);

    expect(sequence.steps[1]).toMatchObject({ number: 2, start: null, end: null, distanceFromPrevious: null });
    // La distance de l'étape 3 est mesurée depuis l'étape 1, la dernière qui a un point.
    expect(sequence.steps[2].previousNumber).toBe(1);
    expect(sequence.steps[2].distanceFromPrevious).toBeCloseTo(haversineMeters(COLISEE, TREVI), 6);
    expect(sequence.path).toEqual([COLISEE, TREVI]);
    expect(sequence.placedCount).toBe(2);
  });

  it('un transport ajoute son trajet départ → arrivée, et la suite repart de l’arrivée', () => {
    const flight = step('2027-05-12', '05:10', { type: 'flight', startTimezone: 'Europe/Paris', ...at(CDG), ...to(FIUMICINO) });
    const flat = step('2027-05-12', '13:00', { type: 'lodging', ...at(TREVI) });
    const sequence = sequenceSteps([flight, flat]);

    expect(sequence.path).toEqual([CDG, FIUMICINO, TREVI]);
    expect(sequence.steps[0].legMeters).toBeCloseTo(haversineMeters(CDG, FIUMICINO), 6);
    expect(sequence.steps[1].distanceFromPrevious).toBeCloseTo(haversineMeters(FIUMICINO, TREVI), 6);
    expect(sequence.transportMeters).toBeCloseTo(haversineMeters(CDG, FIUMICINO), 6);
    expect(sequence.totalMeters).toBeCloseTo(pathLengthMeters([CDG, FIUMICINO, TREVI]), 6);
  });

  it('un transport dont seule l’arrivée est placée compte pour un point', () => {
    const train = step('2027-05-12', '09:00', { type: 'train', ...to(TREVI) });
    const after = step('2027-05-12', '11:00', at(COLISEE));
    const sequence = sequenceSteps([train, after]);
    expect(sequence.steps[0]).toMatchObject({ start: null, end: TREVI, legMeters: null });
    expect(sequence.path).toEqual([TREVI, COLISEE]);
    expect(sequence.placedCount).toBe(2);
  });

  it('une suite vide ne contient rien', () => {
    expect(sequenceSteps([])).toEqual({ steps: [], path: [], placedCount: 0, totalMeters: 0, transportMeters: 0 });
  });
});

describe('itinéraire jour par jour', () => {
  // Voyage du 12 au 15 mai 2027, participants : me, lea, malik.
  const trip = makeTrip();

  it('range chaque étape au jour qu’il fait DANS SON fuseau et numérote par jour', () => {
    // 22:30 UTC le 12 = 00:30 le 13 à Rome → jour 2.
    const lateNight = step('2027-05-12', '22:30', at(TREVI));
    const morning = step('2027-05-13', '07:00', at(COLISEE));
    const arrival = step('2027-05-12', '13:00', at(VATICAN));
    const itinerary = buildItinerary([lateNight, morning, arrival], trip, 'me');

    expect(itinerary.days.map((day) => [day.day, day.dayNumber, day.steps.length])).toEqual([
      ['2027-05-12', 1, 1],
      ['2027-05-13', 2, 2],
      ['2027-05-14', 3, 0],
      ['2027-05-15', 4, 0],
    ]);
    const second = itinerary.days[1];
    expect(second.steps.map((entry) => [entry.number, entry.event.id])).toEqual([
      [1, lateNight.id],
      [2, morning.id],
    ]);
    expect(second.totalMeters).toBeCloseTo(haversineMeters(TREVI, COLISEE), 6);
    // Vue « tout le voyage » : numérotation continue, dans l'ordre des instants.
    expect(itinerary.all.steps.map((entry) => [entry.number, entry.event.id])).toEqual([
      [1, arrival.id],
      [2, lateNight.id],
      [3, morning.id],
    ]);
    expect(itinerary.all.totalMeters).toBeCloseTo(pathLengthMeters([VATICAN, TREVI, COLISEE]), 6);
  });

  it('signale les jours hors des dates du voyage (vol la veille, retour le lendemain)', () => {
    const eve = step('2027-05-11', '18:00', { type: 'flight', ...at(CDG), ...to(FIUMICINO) });
    const after = step('2027-05-16', '09:00', at(COLISEE));
    const itinerary = buildItinerary([eve, after], trip, 'me');
    expect(itinerary.days[0]).toMatchObject({ day: '2027-05-11', kind: 'before', dayNumber: null });
    expect(itinerary.days[1]).toMatchObject({ day: '2027-05-12', kind: 'trip', dayNumber: 1 });
    expect(itinerary.days[itinerary.days.length - 1]).toMatchObject({ day: '2027-05-16', kind: 'after', dayNumber: null });
  });

  it('ignore les événements d’un autre voyage et ceux dont la date est illisible', () => {
    const other = step('2027-05-13', '09:00', { tripId: 'autre', ...at(COLISEE) });
    const broken = step('2027-05-13', '09:00', { startsAt: 'jamais', ...at(COLISEE) });
    const itinerary = buildItinerary([other, broken], trip, 'me');
    expect(itinerary.all.steps).toHaveLength(0);
    expect(itinerary.days.every((day) => day.steps.length === 0)).toBe(true);
  });

  it('ne liste que les jours qui ont des étapes quand le voyage est très long', () => {
    const long = makeTrip({ startDate: '2027-01-01', endDate: '2027-12-31' });
    const only = step('2027-05-13', '09:00', at(COLISEE));
    expect(buildItinerary([only], long, 'me').days.map((day) => day.day)).toEqual(['2027-05-13']);
    expect(buildItinerary([only], long, 'me').days[0].dayNumber).toBe(133);
  });

  it('accepte un voyage aux dates inversées ou invalides sans tourner en rond', () => {
    const reversed = makeTrip({ startDate: '2027-05-15', endDate: '2027-05-12' });
    expect(buildItinerary([], reversed, 'me').days.map((day) => day.day)).toEqual(['2027-05-15']);
    const invalid = makeTrip({ startDate: '', endDate: '' });
    const only = step('2027-05-13', '09:00', at(COLISEE));
    expect(buildItinerary([only], invalid, 'me').days).toMatchObject([{ day: '2027-05-13', dayNumber: null }]);
  });

  describe('confidentialité', () => {
    const mine = step('2027-05-13', '07:00', { ownerId: 'me', visibility: 'private', ...at(COLISEE) });
    // Étape PRIVÉE de Léa, en plein milieu de la journée, loin des autres.
    const secret = step('2027-05-13', '10:00', { ownerId: 'lea', visibility: 'private', ...at(VATICAN) });
    const shared = step('2027-05-13', '14:00', { ownerId: 'malik', visibility: 'group', ...at(TREVI) });
    const forLea = step('2027-05-13', '18:00', {
      ownerId: 'malik',
      visibility: 'custom',
      sharedWith: ['lea'],
      ...at(PANTHEON),
    });
    const events = [mine, secret, shared, forLea];

    it('ne montre à chacun que ses étapes visibles', () => {
      const ids = (viewer: string) => buildItinerary(events, trip, viewer).all.steps.map((entry) => entry.event.id);
      expect(ids('me')).toEqual([mine.id, shared.id]);
      expect(ids('lea')).toEqual([secret.id, shared.id, forLea.id]);
      expect(ids('malik')).toEqual([shared.id, forLea.id]);
      // Quelqu'un qui ne participe pas au voyage ne voit rien, même ce qui est partagé au groupe.
      expect(ids('intrus')).toEqual([]);
    });

    it('une étape privée d’un autre ne se devine pas : ni numéro, ni distance, ni total, ni zone de carte', () => {
      const day = buildItinerary(events, trip, 'me').days.find((entry) => entry.day === '2027-05-13');
      const expected = sequenceSteps([mine, shared]);
      expect(day?.steps.map((entry) => entry.number)).toEqual([1, 2]);
      expect(day?.steps[1].previousNumber).toBe(1);
      expect(day?.steps[1].distanceFromPrevious).toBeCloseTo(haversineMeters(COLISEE, TREVI), 6);
      expect(day?.totalMeters).toBeCloseTo(expected.totalMeters, 6);
      expect(day?.path).toEqual([COLISEE, TREVI]);
      expect(day?.placedCount).toBe(2);
      // La zone de carte est exactement celle des deux étapes visibles : le Vatican n'y pèse pas.
      expect(regionForPoints(day?.path ?? [])).toEqual(regionForPoints([COLISEE, TREVI]));
      expect(JSON.stringify(day)).not.toContain(secret.id);
      expect(JSON.stringify(buildItinerary(events, trip, 'me'))).not.toContain(secret.title);
    });

    it('la même journée, vue par Léa, compte son étape privée', () => {
      const day = buildItinerary(events, trip, 'lea').days.find((entry) => entry.day === '2027-05-13');
      expect(day?.steps.map((entry) => entry.event.id)).toEqual([secret.id, shared.id, forLea.id]);
      expect(day?.totalMeters).toBeCloseTo(pathLengthMeters([VATICAN, TREVI, PANTHEON]), 6);
    });

    it('un jour qui ne contient que des étapes cachées apparaît vide, comme n’importe quel jour libre', () => {
      const onlySecret = step('2027-05-14', '10:00', { ownerId: 'lea', visibility: 'private', ...at(VATICAN) });
      const day = buildItinerary([onlySecret], trip, 'me').days.find((entry) => entry.day === '2027-05-14');
      expect(day).toMatchObject({ steps: [], path: [], placedCount: 0, totalMeters: 0 });
    });

    it('une étape partagée puis repassée en privé disparaît de l’itinéraire des autres', () => {
      const event = step('2027-05-13', '09:00', { ownerId: 'me', visibility: 'group', ...at(COLISEE) });
      expect(buildItinerary([event], trip, 'lea').all.steps).toHaveLength(1);
      expect(buildItinerary([{ ...event, visibility: 'private' }], trip, 'lea').all.steps).toHaveLength(0);
    });
  });

  describe('jour ouvert par défaut', () => {
    const first = step('2027-05-13', '09:00', at(COLISEE));
    const itinerary = buildItinerary([first], trip, 'me');

    it('aujourd’hui quand le voyage est en cours', () => {
      expect(defaultDaySelection(itinerary, trip, '2027-05-14')).toBe('2027-05-14');
      expect(defaultDaySelection(itinerary, trip, '2027-05-12')).toBe('2027-05-12');
    });

    it('sinon le premier jour qui a des étapes', () => {
      expect(defaultDaySelection(itinerary, trip, '2027-04-01')).toBe('2027-05-13');
      expect(defaultDaySelection(itinerary, trip, '2027-06-01')).toBe('2027-05-13');
    });

    it('sinon le premier jour du voyage, ou « tout le voyage » s’il n’y a aucun jour', () => {
      expect(defaultDaySelection(buildItinerary([], trip, 'me'), trip, '2027-04-01')).toBe('2027-05-12');
      const noDates = makeTrip({ startDate: '', endDate: '' });
      expect(defaultDaySelection(buildItinerary([], noDates, 'me'), noDates, '2027-04-01')).toBe(ALL_DAYS);
    });

    it('rend les étapes du choix', () => {
      expect(sequenceFor(itinerary, '2027-05-13').steps).toHaveLength(1);
      expect(sequenceFor(itinerary, '2027-05-14').steps).toHaveLength(0);
      expect(sequenceFor(itinerary, ALL_DAYS)).toBe(itinerary.all);
      expect(sequenceFor(itinerary, '1999-01-01').steps).toEqual([]);
    });
  });
});

describe('zone de carte', () => {
  it('renvoie null sans point', () => {
    expect(regionForPoints([])).toBeNull();
    expect(regionForPoints([{ latitude: Number.NaN, longitude: 3 }])).toBeNull();
  });

  it('un seul point : petite zone centrée dessus', () => {
    expect(regionForPoints([COLISEE])).toEqual({ ...COLISEE, latitudeDelta: 0.01, longitudeDelta: 0.01 });
    expect(regionForPoints([COLISEE, COLISEE], { minDelta: 0.02 })).toMatchObject({ latitudeDelta: 0.02 });
  });

  it('englobe tous les points avec une marge', () => {
    const region = regionForPoints([COLISEE, VATICAN, TREVI]);
    expect(region).not.toBeNull();
    if (!region) return;
    expect(region.latitude).toBeCloseTo((41.8902 + 41.9065) / 2, 5);
    expect(region.longitude).toBeCloseTo((12.4536 + 12.4922) / 2, 5);
    expect(region.latitudeDelta).toBeCloseTo((41.9065 - 41.8902) * 1.4, 6);
    expect(region.longitudeDelta).toBeCloseTo((12.4922 - 12.4536) * 1.4, 6);
    for (const point of [COLISEE, VATICAN, TREVI]) {
      expect(Math.abs(point.latitude - region.latitude)).toBeLessThan(region.latitudeDelta / 2);
      expect(Math.abs(point.longitude - region.longitude)).toBeLessThan(region.longitudeDelta / 2);
    }
  });

  it('transport : le départ ET l’arrivée restent dans la zone', () => {
    const flight = makeEvent({ type: 'flight', ...at(CDG), ...to(FIUMICINO) });
    const region = regionForPoints(eventPoints(flight));
    expect(region?.latitudeDelta).toBeGreaterThan(49.0097 - 41.8003);
    expect(region?.longitudeDelta).toBeGreaterThan(12.2389 - 2.5479);
    expect(region?.latitude).toBeCloseTo(45.405, 3);
  });

  it('passe la ligne de changement de date par le plus court', () => {
    const region = regionForPoints([
      { latitude: -17, longitude: 179 },
      { latitude: -18, longitude: -179 },
    ]);
    expect(region?.longitude).toBe(180);
    expect(region?.longitudeDelta).toBeCloseTo(2 * 1.4, 6);
  });

  it('reste dans les bornes du globe', () => {
    const region = regionForPoints([
      { latitude: 89, longitude: -170 },
      { latitude: -89, longitude: 10 },
      { latitude: 0, longitude: 120 },
    ]);
    expect(region).not.toBeNull();
    if (!region) return;
    expect(region.latitudeDelta).toBeLessThanOrEqual(170);
    expect(region.longitudeDelta).toBeLessThanOrEqual(360);
    expect(Math.abs(region.latitude) + region.latitudeDelta / 2).toBeLessThanOrEqual(90);
  });
});

describe('schéma sans fond de carte', () => {
  const box = { width: 300, height: 200, padding: 20 };

  it('place un point seul au centre', () => {
    expect(projectToSchema([COLISEE], box)).toEqual([{ x: 150, y: 100 }]);
    expect(projectToSchema([COLISEE, COLISEE], box)).toEqual([
      { x: 150, y: 100 },
      { x: 150, y: 100 },
    ]);
    expect(projectToSchema([], box)).toEqual([]);
  });

  it('garde le nord en haut, l’est à droite, et reste dans le cadre', () => {
    const [colisee, vatican, trevi] = projectToSchema([COLISEE, VATICAN, TREVI], box);
    // Le Vatican est au nord-ouest du Colisée.
    expect(vatican.y).toBeLessThan(colisee.y);
    expect(vatican.x).toBeLessThan(colisee.x);
    expect(trevi.x).toBeGreaterThan(vatican.x);
    for (const point of [colisee, vatican, trevi]) {
      expect(point.x).toBeGreaterThanOrEqual(box.padding - 0.001);
      expect(point.x).toBeLessThanOrEqual(box.width - box.padding + 0.001);
      expect(point.y).toBeGreaterThanOrEqual(box.padding - 0.001);
      expect(point.y).toBeLessThanOrEqual(box.height - box.padding + 0.001);
    }
  });

  it('respecte les proportions du terrain', () => {
    const [a, b, c] = projectToSchema([COLISEE, VATICAN, TREVI], box);
    const drawn = Math.hypot(a.x - b.x, a.y - b.y) / Math.hypot(a.x - c.x, a.y - c.y);
    const real = haversineMeters(COLISEE, VATICAN) / haversineMeters(COLISEE, TREVI);
    expect(drawn / real).toBeGreaterThan(0.97);
    expect(drawn / real).toBeLessThan(1.03);
  });

  it('aligne des points de même latitude sur une ligne horizontale', () => {
    const [left, right] = projectToSchema(
      [
        { latitude: 10, longitude: 1 },
        { latitude: 10, longitude: 2 },
      ],
      box,
    );
    expect(left.y).toBeCloseTo(100, 6);
    expect(right.y).toBeCloseTo(100, 6);
    expect(left.x).toBeCloseTo(20, 6);
    expect(right.x).toBeCloseTo(280, 6);
  });

  it('écarte les pastilles qui se chevauchent sans sortir du cadre', () => {
    // Paris, puis deux lieux de Rome distants de quelques kilomètres : confondus à cette échelle.
    const raw = projectToSchema([CDG, FIUMICINO, TREVI, TREVI], box);
    expect(Math.hypot(raw[1].x - raw[2].x, raw[1].y - raw[2].y)).toBeLessThan(10);
    const spread = spreadSchemaPoints(raw, 30, box);
    for (let i = 0; i < spread.length; i += 1) {
      for (let j = i + 1; j < spread.length; j += 1) {
        expect(Math.hypot(spread[i].x - spread[j].x, spread[i].y - spread[j].y)).toBeGreaterThan(24);
      }
      expect(spread[i].x).toBeGreaterThanOrEqual(box.padding);
      expect(spread[i].x).toBeLessThanOrEqual(box.width - box.padding);
      expect(spread[i].y).toBeGreaterThanOrEqual(box.padding);
      expect(spread[i].y).toBeLessThanOrEqual(box.height - box.padding);
    }
    // Les points d'origine ne sont pas modifiés.
    expect(raw[1]).not.toBe(spread[1]);
  });

  it('propose une barre d’échelle « ronde »', () => {
    const points = [COLISEE, VATICAN, TREVI];
    const drawn = projectToSchema(points, box);
    const scale = schemaScale(points, drawn, 60);
    expect(scale).not.toBeNull();
    if (!scale) return;
    // Le Colisée et le Vatican sont à 3,7 km : 60 points d'écran valent entre 500 m et 1 km.
    expect([500, 1000]).toContain(scale.meters);
    expect(scale.pixels).toBeGreaterThan(24);
    expect(scale.pixels).toBeLessThan(150);
    const metersPerPixel = haversineMeters(COLISEE, VATICAN) / Math.hypot(drawn[0].x - drawn[1].x, drawn[0].y - drawn[1].y);
    expect(scale.pixels * metersPerPixel).toBeCloseTo(scale.meters, 3);
    expect(schemaScale([COLISEE], projectToSchema([COLISEE], box), 60)).toBeNull();
    expect(schemaScale([COLISEE, COLISEE], projectToSchema([COLISEE, COLISEE], box), 60)).toBeNull();
    expect(schemaScale([], [], 60)).toBeNull();
  });

  it('ne déplace rien quand les pastilles sont déjà espacées', () => {
    const raw = projectToSchema([COLISEE, VATICAN], box);
    expect(spreadSchemaPoints(raw, 30, box)).toEqual(raw);
    expect(spreadSchemaPoints([{ x: 5, y: 5 }], 30, box)).toEqual([{ x: 5, y: 5 }]);
  });
});

describe('lecture de coordonnées saisies ou collées', () => {
  const ROME = { latitude: 41.9028, longitude: 12.4964 };

  it.each([
    ['41.9028, 12.4964'],
    ['41.9028,12.4964'],
    ['  41.9028   12.4964  '],
    ['41.9028;12.4964'],
    ['(41.9028, 12.4964)'],
    ['+41.9028, +12.4964'],
    ['lat: 41.9028, lng: 12.4964'],
    ['Latitude : 41,9028 Longitude : 12,4964'],
  ])('degrés décimaux : %s', (text) => {
    expect(parseCoordinates(text)).toEqual(ROME);
  });

  it.each([['41,9028, 12,4964'], ['41,9028 12,4964'], ['41,9028 ; 12,4964'], ['41,9028,12,4964']])(
    'virgule décimale française : %s',
    (text) => {
      expect(parseCoordinates(text)).toEqual(ROME);
    },
  );

  it('deux nombres entiers séparés par une virgule', () => {
    expect(parseCoordinates('41,12')).toEqual({ latitude: 41, longitude: 12 });
    expect(parseCoordinates('48 2')).toEqual({ latitude: 48, longitude: 2 });
  });

  it('coordonnées négatives (hémisphère sud, ouest), y compris le signe moins typographique', () => {
    expect(parseCoordinates('-33.8688, 151.2093')).toEqual({ latitude: -33.8688, longitude: 151.2093 });
    expect(parseCoordinates('40.7128, -74.0060')).toEqual({ latitude: 40.7128, longitude: -74.006 });
    expect(parseCoordinates('−22,9068 −43,1729')).toEqual({ latitude: -22.9068, longitude: -43.1729 });
  });

  it.each([
    [`41°54'10.1"N 12°29'47.0"E`],
    [`41° 54' 10.1" N, 12° 29' 47.0" E`],
    ['41° 54′ 10,1″ N 12° 29′ 47,0″ E'],
    [`N 41° 54' 10.1" E 12° 29' 47.0"`],
    [`12°29'47.0"E 41°54'10.1"N`],
    [`41°54'10.1" 12°29'47.0"`],
    [`41°54'10.1'' Nord, 12°29'47.0'' Est`],
  ])('degrés-minutes-secondes : %s', (text) => {
    const point = parseCoordinates(text);
    expect(point?.latitude).toBeCloseTo(41.902806, 5);
    expect(point?.longitude).toBeCloseTo(12.496389, 5);
  });

  it('degrés et minutes décimales, degrés décimaux avec lettres', () => {
    const minutes = parseCoordinates(`N 41° 54.168' E 12° 29.784'`);
    expect(minutes?.latitude).toBeCloseTo(41.9028, 4);
    expect(minutes?.longitude).toBeCloseTo(12.4964, 4);
    expect(parseCoordinates('41.9028° N, 12.4964° E')).toEqual(ROME);
    expect(parseCoordinates('41,9028° N, 12,4964° E')).toEqual(ROME);
    expect(parseCoordinates('41.9028 N 12.4964 E')).toEqual(ROME);
    expect(parseCoordinates('41.9028°, 12.4964°')).toEqual(ROME);
  });

  it('sud et ouest (« O » ou « W ») donnent des valeurs négatives', () => {
    const rio = parseCoordinates(`22°54'24"S 43°10'22"O`);
    expect(rio?.latitude).toBeCloseTo(-22.906667, 5);
    expect(rio?.longitude).toBeCloseTo(-43.172778, 5);
    expect(parseCoordinates('40.7128° N, 74.0060° W')).toEqual({ latitude: 40.7128, longitude: -74.006 });
    expect(parseCoordinates('40,7128° Nord, 74,0060° Ouest')).toEqual({ latitude: 40.7128, longitude: -74.006 });
  });

  it.each([
    ['https://maps.apple.com/?ll=41.9028,12.4964&q=Rome'],
    ['https://maps.apple.com/?q=Colis%C3%A9e&ll=41.9028,12.4964&z=16'],
    ['https://maps.apple.com/place?coordinate=41.9028,12.4964&name=Rome'],
    ['maps.apple.com/?ll=41.9028%2C12.4964'],
    ['https://maps.apple.com/?q=41.9028,12.4964'],
    ['https://maps.google.com/?q=41.9028,12.4964'],
    ['https://www.google.com/maps?q=loc:41.9028,12.4964'],
    ['https://www.google.com/maps/search/?api=1&query=41.9028%2C12.4964'],
    ['https://www.google.com/maps/@41.9028,12.4964,15z'],
    ['https://www.google.com/maps/place/41.9028,12.4964'],
    ['https://www.google.com/maps/dir/?api=1&destination=41.9028,12.4964&travelmode=walking'],
    ['geo:41.9028,12.4964'],
    ['geo:41.9028,12.4964?z=15'],
    ['Rome, Italie https://maps.apple.com/?ll=41.9028,12.4964&q=Rome'],
  ])('lien Plans / Google Maps : %s', (text) => {
    expect(parseCoordinates(text)).toEqual(ROME);
  });

  it('préfère la position exacte du lieu au centre de la vue dans un lien Google Maps', () => {
    const link =
      'https://www.google.com/maps/place/Colosseum/@41.8902102,12.4896506,17z/data=!3m1!4b1!4m6!3m5!1s0x132f61b6532013ad:0x28f1c82e908503c4!8m2!3d41.8902102!4d12.4922309';
    expect(parseCoordinates(link)).toEqual({ latitude: 41.89021, longitude: 12.492231 });
  });

  it('relit ce que l’app affiche', () => {
    expect(parseCoordinates(formatCoordinates(ROME))).toEqual(ROME);
    expect(parseCoordinates(formatCoordinatesPlain(ROME))).toEqual(ROME);
    const south = { latitude: -22.90680, longitude: -43.17290 };
    expect(parseCoordinates(formatCoordinates(south))).toEqual(south);
  });

  it.each([
    [''],
    ['   '],
    ['Rome'],
    ['41.9028'],
    ['41.9028, 12.4964, 7'],
    ['41,9028,12'],
    ['91, 12'],
    ['41, 181'],
    ['-90.5, 0'],
    ['41°61\'10"N 12°29\'47"E'],
    ['41°54\'10"N 42°29\'47"N'],
    ['41°54\'10"N'],
    ['https://maps.app.goo.gl/AbCdEf123'],
    ['https://maps.apple.com/?q=Colis%C3%A9e'],
    ['https://www.google.com/maps/@141.9028,12.4964,15z'],
    ['12 rue de la Paix, 75002 Paris'],
  ])('refuse un texte qui n’est pas une position : « %s »', (text) => {
    expect(parseCoordinates(text)).toBeNull();
  });

  it('ne plante pas sur une valeur qui n’est pas du texte', () => {
    expect(parseCoordinates(undefined as unknown as string)).toBeNull();
    expect(parseCoordinates('https://maps.apple.com/?ll=%E0%A4%A')).toBeNull();
  });
});

describe('affichage des coordonnées', () => {
  it('écrit à la française, avec les lettres N / S / E / O', () => {
    expect(formatCoordinates(COLISEE)).toBe('41,89020° N, 12,49220° E');
    expect(formatCoordinates({ latitude: -22.9068, longitude: -43.1729 })).toBe('22,90680° S, 43,17290° O');
    expect(formatCoordinates({ latitude: 0, longitude: 0 })).toBe('0,00000° N, 0,00000° E');
  });

  it('propose une forme courte à copier', () => {
    expect(formatCoordinatesPlain(COLISEE)).toBe('41.8902, 12.4922');
    expect(formatCoordinatesPlain({ latitude: -22.90681234, longitude: -43.1 })).toBe('-22.906812, -43.1');
  });
});

describe('liens « Y aller »', () => {
  it('Plans d’Apple : à pied, en voiture, en transports', () => {
    expect(appleMapsDirectionsUrl(COLISEE, 'walking')).toBe('https://maps.apple.com/?daddr=41.8902,12.4922&dirflg=w');
    expect(appleMapsDirectionsUrl(COLISEE, 'driving')).toBe('https://maps.apple.com/?daddr=41.8902,12.4922&dirflg=d');
    expect(appleMapsDirectionsUrl(COLISEE, 'transit')).toBe('https://maps.apple.com/?daddr=41.8902,12.4922&dirflg=r');
    expect(appleMapsDirectionsUrl(' 12 rue de l’Été,  Lyon & co ', 'walking')).toBe('https://maps.apple.com/?daddr=12%20rue%20de%20l%E2%80%99%C3%89t%C3%A9%2C%20Lyon%20%26%20co&dirflg=w');
  });

  it('Google Maps : à pied, en voiture, en transports', () => {
    expect(googleMapsDirectionsUrl(COLISEE, 'walking')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=41.8902,12.4922&travelmode=walking',
    );
    expect(googleMapsDirectionsUrl(COLISEE, 'driving')).toContain('travelmode=driving');
    expect(googleMapsDirectionsUrl(COLISEE, 'transit')).toContain('travelmode=transit');
  });

  it('simple repère, avec le nom du lieu encodé', () => {
    expect(appleMapsPlaceUrl(COLISEE, 'Colisée & forum')).toBe(
      'https://maps.apple.com/?ll=41.8902,12.4922&q=Colis%C3%A9e%20%26%20forum',
    );
    expect(appleMapsPlaceUrl(COLISEE)).toBe('https://maps.apple.com/?ll=41.8902,12.4922&q=41.8902%2C12.4922');
    expect(googleMapsPlaceUrl(COLISEE)).toBe('https://www.google.com/maps/search/?api=1&query=41.8902,12.4922');
  });

  it('cherche des mots dans une VILLE, sans aucune coordonnée, et sans répéter son nom', () => {
    expect(appleMapsSearchUrl(' médecin ', 'Annecy')).toBe('https://maps.apple.com/?q=m%C3%A9decin%20Annecy');
    expect(googleMapsSearchUrl('restaurant  végan', 'Lyon')).toBe('https://www.google.com/maps/search/?api=1&query=restaurant%20v%C3%A9gan%20Lyon');
    expect(googleMapsSearchUrl('hôpital annecy', 'Annecy')).toBe('https://www.google.com/maps/search/?api=1&query=h%C3%B4pital%20annecy');
    expect(appleMapsSearchUrl('médecin & co', '')).toBe('https://maps.apple.com/?q=m%C3%A9decin%20%26%20co');
  });

  it('les liens fabriqués sont relus par parseCoordinates', () => {
    expect(parseCoordinates(appleMapsDirectionsUrl(COLISEE, 'walking'))).toEqual(COLISEE);
    expect(parseCoordinates(googleMapsDirectionsUrl(COLISEE, 'transit'))).toEqual(COLISEE);
    expect(parseCoordinates(appleMapsPlaceUrl(COLISEE, 'Colisée'))).toEqual(COLISEE);
    expect(parseCoordinates(googleMapsPlaceUrl(COLISEE))).toEqual(COLISEE);
  });

  it('journée dans Google Maps : départ, arrivée et étapes intermédiaires', () => {
    expect(googleMapsRouteUrl([COLISEE, PANTHEON, TREVI, VATICAN], 'walking')).toBe(
      'https://www.google.com/maps/dir/?api=1&origin=41.8902,12.4922&destination=41.9065,12.4536' +
        '&waypoints=41.8986,12.4769%7C41.9009,12.4833&travelmode=walking',
    );
    expect(googleMapsRouteUrl([COLISEE, TREVI], 'driving')).toBe(
      'https://www.google.com/maps/dir/?api=1&origin=41.8902,12.4922&destination=41.9009,12.4833&travelmode=driving',
    );
  });

  it('journée dans Plans : départ, arrivée et étapes intermédiaires', () => {
    expect(appleMapsRouteUrl([COLISEE, PANTHEON, TREVI], 'transit')).toBe(
      'https://maps.apple.com/directions?source=41.8902,12.4922&destination=41.9009,12.4833&waypoint=41.8986,12.4769&mode=transit',
    );
  });

  it('il faut au moins deux lieux différents pour un itinéraire', () => {
    expect(googleMapsRouteUrl([], 'walking')).toBeNull();
    expect(googleMapsRouteUrl([COLISEE], 'walking')).toBeNull();
    expect(googleMapsRouteUrl([COLISEE, { ...COLISEE }], 'walking')).toBeNull();
    expect(appleMapsRouteUrl([COLISEE], 'walking')).toBeNull();
  });

  it('retire les lieux répétés à la suite (arrivée d’un train = lieu de l’étape suivante)', () => {
    expect(routeStops([CDG, FIUMICINO, FIUMICINO, TREVI, TREVI])).toEqual({
      points: [CDG, FIUMICINO, TREVI],
      truncated: false,
    });
    // Repasser plus tard au même endroit reste une étape.
    expect(routeStops([TREVI, COLISEE, TREVI]).points).toHaveLength(3);
  });

  it('au-delà de la limite du lien, garde le départ, l’arrivée et des étapes réparties', () => {
    const many: GeoPoint[] = Array.from({ length: 25 }, (_, index) => ({ latitude: 41 + index / 100, longitude: 12 }));
    const stops = routeStops(many);
    expect(stops.truncated).toBe(true);
    expect(stops.points).toHaveLength(MAX_ROUTE_POINTS);
    expect(stops.points[0]).toEqual(many[0]);
    expect(stops.points[stops.points.length - 1]).toEqual(many[24]);
    const url = googleMapsRouteUrl(many, 'driving') ?? '';
    expect(url.split('%7C')).toHaveLength(MAX_ROUTE_POINTS - 2);
  });

  it('propose la marche pour une balade, la voiture au-delà', () => {
    expect(suggestedTravelMode(0)).toBe('walking');
    expect(suggestedTravelMode(7999)).toBe('walking');
    expect(suggestedTravelMode(25_000)).toBe('driving');
  });
});
