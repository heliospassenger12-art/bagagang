import { findDestination, type Destination } from './destinations';
import {
  cleanStopName,
  datedStops,
  daysByStop,
  focusStopName,
  stayAt,
  formatRoute,
  isRoadTrip,
  mainDestination,
  MAX_ROUTE_STOPS,
  moveStop,
  nightsBalance,
  parseRoute,
  routeLabel,
  routeLegs,
  withStop,
  routeSummary,
  routeTotal,
  stepNights,
  stopOnDay,
} from './roadTrip';
import { destinationCityName } from './transport';

const ROUTE = 'Lisbonne (2 nuits) → Porto (3 nuits) → Braga';

describe('étapes écrites dans la destination', () => {
  it('ajoute au bout l’étape choisie sur le globe', () => {
    expect(withStop('', 'Rome')).toBe('Rome');
    expect(withStop('Lisbonne', 'Porto')).toBe('Lisbonne → Porto');
    expect(withStop(ROUTE, 'Vigo')).toBe(`${ROUTE} → Vigo`);
    expect(withStop(ROUTE, 'Braga')).toBe(ROUTE);
    const full = Array.from({ length: MAX_ROUTE_STOPS }, (_, n) => `Ville ${n}`).join(' → ');
    expect(withStop(full, 'Vigo')).toBe(full);
  });

  it('lit les étapes et leurs nuits', () => {
    expect(parseRoute(ROUTE)).toEqual([
      { name: 'Lisbonne', nights: 2 },
      { name: 'Porto', nights: 3 },
      { name: 'Braga', nights: null },
    ]);
    expect(parseRoute('Nice ->  Gênes (1 nuit)')).toEqual([
      { name: 'Nice', nights: null },
      { name: 'Gênes', nights: 1 },
    ]);
  });

  it('une destination simple n\'est pas un road trip', () => {
    expect(parseRoute('Split, Croatie')).toEqual([]);
    expect(parseRoute('Aix-en-Provence')).toEqual([]);
    expect(parseRoute('Lisbonne → ')).toEqual([]);
    expect(isRoadTrip('Rome')).toBe(false);
    expect(isRoadTrip(ROUTE)).toBe(true);
  });

  it('écrit puis relit la même chose', () => {
    const stops = [
      { name: 'Lisbonne', nights: 2 },
      { name: '  ', nights: 4 },
      { name: 'Porto', nights: 0 },
      { name: 'Braga', nights: null },
    ];
    const text = formatRoute(stops);
    expect(text).toBe('Lisbonne (2 nuits) → Porto (0 nuit) → Braga');
    expect(parseRoute(text)).toEqual([stops[0], stops[2], stops[3]]);
  });

  it('nettoie un nom d\'étape et borne le nombre d\'étapes', () => {
    expect(cleanStopName('  Saint-Jacques (Galice) → ')).toBe('Saint-Jacques (Galice)');
    expect(cleanStopName('Sagres (2 nuits) (Faro)')).toBe('Sagres (Faro)');
    expect(cleanStopName('Sagres (Fa')).toBe('Sagres Fa');
    expect(cleanStopName('Sagres ()')).toBe('Sagres');
    const many = Array.from({ length: 12 }, (_, index) => ({ name: `Ville ${index + 1}`, nights: 1 }));
    expect(parseRoute(formatRoute(many))).toHaveLength(MAX_ROUTE_STOPS);
  });

  it('garde ce qui précise une ville, et ne le montre pas', () => {
    const text = formatRoute([
      { name: 'Sagres (Faro)', nights: 2 },
      { name: 'Lagos, Portugal', nights: null },
    ]);
    expect(text).toBe('Sagres (Faro) (2 nuits) → Lagos, Portugal');
    expect(parseRoute(text)).toEqual([
      { name: 'Sagres (Faro)', nights: 2 },
      { name: 'Lagos, Portugal', nights: null },
    ]);
    expect(routeLabel(text)).toBe('Sagres → Lagos');
    expect(mainDestination(text)).toBe('Sagres (Faro)');
  });

  it('tient dans une petite place sans couper un nom', () => {
    const route = 'Lisbonne (2 nuits) → Évora (1 nuit) → Sagres (Faro) (2 nuits) → Lagos, Portugal';
    expect(routeSummary(route, 60)).toBe('Lisbonne → Évora → Sagres → Lagos');
    expect(routeSummary(route, 24)).toBe('Lisbonne → Lagos');
    expect(routeSummary(route, 10)).toBe('Lisbonne');
    expect(routeSummary('Saint-Rémy-de-Provence', 24)).toBe('Saint-Rémy-de-Provence');
    expect(routeSummary('Saint-Rémy-de-Provence', 15)).toBe('Saint-Rémy');
    expect(routeSummary('Saint-Quentin-en-Yvelines', 24)).toBe('Saint-Quentin');
    expect(routeSummary('Split, Croatie', 24)).toBe('Split');
    expect(routeSummary('', 24)).toBe('');
  });

  it('donne un libellé sans les nuits, et la première étape', () => {
    expect(routeLabel(ROUTE)).toBe('Lisbonne → Porto → Braga');
    expect(routeLabel('Split, Croatie')).toBe('Split, Croatie');
    expect(mainDestination(ROUTE)).toBe('Lisbonne');
    expect(mainDestination('Lisbonne (2 nuits) → ')).toBe('Lisbonne');
    expect(mainDestination('Split, Croatie')).toBe('Split, Croatie');
  });

  it('ce qui cherche UNE ville prend la première étape', () => {
    const list: Destination[] = [
      { key: 'porto', name: 'Porto', country: 'PT' },
      { key: 'lisbon', name: 'Lisbonne', country: 'PT' },
    ];
    expect(findDestination(ROUTE, list)?.key).toBe('lisbon');
    expect(findDestination('Lisbonne → Porto', list)?.key).toBe('lisbon');
    expect(destinationCityName('Lisbonne → Porto')).toBe('Lisbonne');
  });
});

describe('dates et nuits', () => {
  const stops = parseRoute('Lisbonne (2 nuits) → Porto (3 nuits) → Braga (1 nuit) → Vigo');

  it('déroule les dates depuis le premier jour', () => {
    const dated = datedStops(stops, '2027-07-10');
    expect(dated.map((stop) => [stop.arrival, stop.departure])).toEqual([
      ['2027-07-10', '2027-07-12'],
      ['2027-07-12', '2027-07-15'],
      ['2027-07-15', '2027-07-16'],
      ['2027-07-16', null],
    ]);
    expect(datedStops(parseRoute('A → B (1 nuit)'), '2027-07-10')[1]).toMatchObject({ arrival: null, departure: null });
    expect(datedStops(stops, null)[0]).toMatchObject({ arrival: null, departure: null });
  });

  it('compte les nuits à placer ou en trop', () => {
    expect(nightsBalance(stops, '2027-07-10', '2027-07-18')).toEqual({ total: 8, planned: 6, left: 2, undecided: 1 });
    expect(nightsBalance(stops, '2027-07-10', '2027-07-14')?.left).toBe(-2);
    expect(nightsBalance(stops, null, '2027-07-14')).toBeNull();
  });

  it('trouve l\'étape du jour', () => {
    const dated = datedStops(parseRoute('Lisbonne (2 nuits) → Porto (3 nuits)'), '2027-07-10');
    expect(stopOnDay(dated, '2027-07-09')).toBeNull();
    expect(stopOnDay(dated, '2027-07-10')?.name).toBe('Lisbonne');
    expect(stopOnDay(dated, '2027-07-12')?.name).toBe('Porto');
    expect(stopOnDay(dated, '2027-07-15')?.name).toBe('Porto');
    expect(stopOnDay(dated, '2027-07-16')).toBeNull();
  });

  it('nuits pas décidées : le jour où l’on arrive, et la dernière étape jusqu’à la fin du voyage', () => {
    const last = datedStops(parseRoute(ROUTE), '2027-07-10');
    const on = (day: string) => stopOnDay(last, day, '2027-07-20')?.name ?? null;
    expect([on('2027-07-14'), on('2027-07-15'), on('2027-07-20'), on('2027-07-21')]).toEqual(['Porto', 'Braga', 'Braga', null]);
    const middle = datedStops(parseRoute('Lisbonne (2 nuits) → Porto → Braga'), '2027-07-10');
    expect(stopOnDay(middle, '2027-07-12', '2027-07-20')?.name).toBe('Porto');
    expect(stopOnDay(middle, '2027-07-13', '2027-07-20')).toBeNull();
    expect(focusStopName(ROUTE, '2027-07-10', '2027-07-18', null, '2027-07-20')).toBe('Braga');
    expect(focusStopName(ROUTE, '2027-07-10', '2027-08-18', null, '2027-07-20')).toBe('Lisbonne');
  });

  it('range les jours par ville', () => {
    const trip = { destination: 'Lisbonne (1 nuit) → Porto (1 nuit) → Lisbonne', startDate: '2027-07-10', endDate: '2027-07-13' };
    const days = ['2027-07-10', '2027-07-11', '2027-07-12', '2027-07-13'];
    expect(daysByStop(trip, days, 'Lisbonne')).toEqual([
      { name: 'Lisbonne', days: ['2027-07-10', '2027-07-12', '2027-07-13'] },
      { name: 'Porto', days: ['2027-07-11'] },
    ]);
    expect(daysByStop({ ...trip, destination: 'Rome' }, days, 'Rome')).toEqual([{ name: 'Rome', days }]);
    expect(daysByStop({ ...trip, destination: 'Rome → Naples' }, days, 'Rome')).toEqual([{ name: 'Rome', days }]);
  });

  it('choisit la ville du moment', () => {
    expect(focusStopName(ROUTE, '2027-07-10', '2027-06-01')).toBe('Lisbonne');
    expect(focusStopName(ROUTE, '2027-07-10', '2027-07-13')).toBe('Porto');
    expect(focusStopName(ROUTE, '2027-07-10', '2027-07-13', 'Braga')).toBe('Braga');
    expect(focusStopName(ROUTE, '2027-07-10', '2027-07-13', 'Madrid')).toBe('Porto');
    expect(focusStopName('Split, Croatie', '2027-07-10', '2027-07-13', 'Braga')).toBe('Split, Croatie');
  });
});

describe('distances et formulaire', () => {
  const lisbon = { latitude: 38.72, longitude: -9.14 };
  const porto = { latitude: 41.15, longitude: -8.61 };

  it('mesure les tronçons connus, à vol d\'oiseau', () => {
    const legs = routeLegs([lisbon, porto, null]);
    expect(legs).toHaveLength(2);
    expect(Math.round((legs[0]?.meters ?? 0) / 1000)).toBeGreaterThan(260);
    expect(Math.round((legs[0]?.meters ?? 0) / 1000)).toBeLessThan(290);
    expect(legs[1]?.meters).toBeNull();
    expect(routeTotal(legs).complete).toBe(false);
    expect(routeTotal(routeLegs([lisbon, porto])).complete).toBe(true);
    expect(routeTotal([]).complete).toBe(false);
  });

  it('donne les jours passés dans une étape, sinon tout le voyage', () => {
    // ROUTE : Lisbonne (2 nuits) puis Porto… à partir du 10 juillet.
    expect(stayAt(ROUTE, '2027-07-10', '2027-07-20', 'Lisbonne')).toEqual({ start: '2027-07-10', end: '2027-07-12' });
    expect(stayAt('Rome', '2027-07-10', '2027-07-20', 'Rome')).toEqual({ start: '2027-07-10', end: '2027-07-20' });
    expect(stayAt(ROUTE, '2027-07-10', '2027-07-20', 'Braga')).toEqual({ start: '2027-07-15', end: '2027-07-20' });
    expect(stayAt(ROUTE, '2027-07-10', '2027-07-20', 'Ville absente')).toEqual({ start: '2027-07-10', end: '2027-07-20' });
    // Une étape qui déborde du voyage s'arrête au dernier jour ; sans dates lisibles, rien.
    expect(stayAt('A (5 nuits) → B', '2027-07-10', '2027-07-12', 'A')).toEqual({ start: '2027-07-10', end: '2027-07-12' });
    expect(stayAt(ROUTE, '', '2027-07-20', 'Lisbonne')).toBeNull();
    expect(stayAt(ROUTE, '2027-07-20', '2027-07-10', 'Lisbonne')).toBeNull();
  });

  it('déplace une étape et règle ses nuits', () => {
    expect(moveStop(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveStop(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
    expect(moveStop(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(stepNights(null, 1)).toBe(1);
    expect(stepNights(null, -1)).toBeNull();
    expect(stepNights(1, -1)).toBe(0);
    expect(stepNights(0, -1)).toBeNull();
    expect(stepNights(30, 1)).toBe(30);
  });
});
