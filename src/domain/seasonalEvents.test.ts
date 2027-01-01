import {
  easterSunday,
  eventsDuringStay,
  eventsNear,
  nextOccurrence,
  nthWeekday,
  occurrenceIn,
  splitByStay,
  upcomingEvents,
  type SeasonalEvent,
  type SeasonalWindow,
} from './seasonalEvents';

/** Rendez-vous inventés pour les tests (les vrais sont dans le fichier généré). */
function event(id: string, window: SeasonalWindow, extra: Partial<SeasonalEvent> = {}): SeasonalEvent {
  return {
    id,
    city: 'ville',
    name: id,
    kind: 'celebration',
    themes: ['localCulture'],
    window,
    description: 'Une fête.',
    wikipedia: 'Fête',
    ...extra,
  };
}

const fixed = event('fixe', { type: 'dates', from: '03-15', until: '03-19' });
const newYear = event('nouvel-an', { type: 'dates', from: '12-31', until: '01-01' });
const holyWeek = event('semaine-sainte', { type: 'easter', from: -7, until: 0 });
const lastMonday = event('dernier-lundi', { type: 'nth', month: 8, nth: -1, weekday: 1, from: -1, until: 0 });
const usual = event('habituel', { type: 'usual', from: { month: 9, part: 'mid' }, until: { month: 10, part: 'early' } });
const winter = event('hiver', { type: 'usual', from: { month: 12, part: 'early' }, until: { month: 1, part: 'mid' } });
const august = event('aout', { type: 'usual', from: { month: 8 }, until: { month: 8 } });
const evenYears = event('paires', { type: 'dates', from: '08-12', until: '08-15' }, { years: 'even' });

describe('calendrier des rendez-vous éphémères', () => {
  it('calcule le dimanche de Pâques', () => {
    expect(easterSunday(2024)).toBe('2024-03-31');
    expect(easterSunday(2025)).toBe('2025-04-20');
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
    expect(easterSunday(2038)).toBe('2038-04-25');
  });

  it('trouve le n-ième jour de semaine d’un mois, et le dernier', () => {
    expect(nthWeekday(2027, 4, 3, 1)).toBe('2027-04-19'); // 3e lundi d'avril
    expect(nthWeekday(2027, 11, 4, 4)).toBe('2027-11-25'); // 4e jeudi de novembre
    expect(nthWeekday(2027, 8, -1, 1)).toBe('2027-08-30'); // dernier lundi d'août
    expect(nthWeekday(2027, 11, 1, 0)).toBe('2027-11-07'); // 1er dimanche de novembre
  });

  it('donne l’édition d’une année selon la règle', () => {
    expect(occurrenceIn(fixed, 2027)).toEqual({ start: '2027-03-15', end: '2027-03-19', exact: true });
    expect(occurrenceIn(newYear, 2027)).toEqual({ start: '2027-12-31', end: '2028-01-01', exact: true });
    expect(occurrenceIn(holyWeek, 2027)).toEqual({ start: '2027-03-21', end: '2027-03-28', exact: true });
    expect(occurrenceIn(lastMonday, 2027)).toEqual({ start: '2027-08-29', end: '2027-08-30', exact: true });
  });

  it('garde large une période habituelle : pas de jour précis', () => {
    expect(occurrenceIn(usual, 2027)).toEqual({ start: '2027-09-11', end: '2027-10-10', exact: false });
    expect(occurrenceIn(winter, 2027)).toEqual({ start: '2027-12-01', end: '2028-01-20', exact: false });
    expect(occurrenceIn(august, 2027)).toEqual({ start: '2027-08-01', end: '2027-08-31', exact: false });
  });

  it('saute les années sans édition (une année sur deux)', () => {
    expect(occurrenceIn(evenYears, 2027)).toBeNull();
    expect(occurrenceIn(evenYears, 2028)).toEqual({ start: '2028-08-12', end: '2028-08-15', exact: true });
    expect(nextOccurrence(evenYears, '2027-01-10')?.start).toBe('2028-08-12');
  });

  it('refuse une règle illisible plutôt que d’inventer', () => {
    expect(occurrenceIn(event('x', { type: 'dates', from: '13-40', until: '13-41' }), 2027)).toBeNull();
    expect(occurrenceIn(event('x', { type: 'usual', from: { month: 0 }, until: { month: 14 } }), 2027)).toBeNull();
    expect(occurrenceIn(event('x', { type: 'nth', month: 2, nth: 5, weekday: 1, from: 0, until: 0 }), 2027)).toBeNull();
  });
});

describe('pendant le séjour ou plus tard dans l’année', () => {
  const all = [fixed, newYear, holyWeek, lastMonday, usual, winter, august, evenYears];

  it('retient ce qui croise les dates du séjour, dans l’ordre', () => {
    const found = eventsDuringStay(all, '2027-03-18', '2027-03-22');
    expect(found.map((item) => item.event.id)).toEqual(['fixe', 'semaine-sainte']);
    expect(found[0].occurrence).toEqual({ start: '2027-03-15', end: '2027-03-19', exact: true });
  });

  it('ne retient rien la veille ni le lendemain', () => {
    expect(eventsDuringStay([fixed], '2027-03-10', '2027-03-14')).toEqual([]);
    expect(eventsDuringStay([fixed], '2027-03-20', '2027-03-25')).toEqual([]);
    expect(eventsDuringStay([fixed], '2027-03-19', '2027-03-25')).toHaveLength(1);
  });

  it('suit un séjour à cheval sur deux années', () => {
    expect(eventsDuringStay(all, '2027-12-30', '2028-01-02').map((item) => item.event.id)).toEqual(['hiver', 'nouvel-an']);
    // Arrivée le 1er janvier : l'édition commencée le 31 décembre compte encore.
    expect(eventsDuringStay([newYear], '2028-01-01', '2028-01-03')[0].occurrence.start).toBe('2027-12-31');
  });

  it('marque « peut-être » une période habituelle qui croise le séjour', () => {
    const found = eventsDuringStay([usual], '2027-10-08', '2027-10-12');
    expect(found).toHaveLength(1);
    expect(found[0].occurrence.exact).toBe(false);
    expect(eventsDuringStay([usual], '2027-10-11', '2027-10-15')).toEqual([]);
  });

  it('refuse des dates de séjour illisibles ou inversées', () => {
    expect(eventsDuringStay(all, '', '2027-03-22')).toEqual([]);
    expect(eventsDuringStay(all, '2027-03-22', '2027-03-18')).toEqual([]);
  });

  it('donne la prochaine édition, celle en cours comprise', () => {
    expect(nextOccurrence(fixed, '2027-03-17')?.start).toBe('2027-03-15');
    expect(nextOccurrence(fixed, '2027-03-20')?.start).toBe('2028-03-15');
    expect(nextOccurrence(newYear, '2028-01-01')?.start).toBe('2027-12-31');
    expect(nextOccurrence(fixed, 'pas une date')).toBeNull();
  });

  it('range les rendez-vous d’une ville dans l’ordre du calendrier', () => {
    const elsewhere = event('ailleurs', { type: 'dates', from: '01-05', until: '01-06' }, { city: 'autre' });
    const list = upcomingEvents(eventsNear([...all, elsewhere], 'ville', null), '2027-06-01');
    expect(list.map((item) => item.event.id)).toEqual(['aout', 'dernier-lundi', 'habituel', 'hiver', 'nouvel-an', 'fixe', 'semaine-sainte', 'paires']);
    expect(upcomingEvents(eventsNear(all, null, null), '2027-06-01')).toEqual([]);
  });

  it('montre une fête hors des villes du catalogue à qui loge à moins de 40 km', () => {
    const parade = event('defile', { type: 'dates', from: '07-04', until: '07-04' }, { city: '', at: [34.15, -118.14] });
    const near = (latitude: number, longitude: number) => eventsNear([parade], null, { latitude, longitude }).length;
    expect(near(34.05, -118.24)).toBe(1); // Los Angeles
    expect(near(32.72, -117.16)).toBe(0); // San Diego
    expect(eventsNear([parade], 'ville', null)).toEqual([]);
  });

  it('sépare « pendant le séjour » du reste de l’année, sans doublon', () => {
    const { during, later } = splitByStay(all, { start: '2027-08-28', end: '2027-09-12' }, '2027-06-01');
    expect(during.map((item) => item.event.id)).toEqual(['aout', 'dernier-lundi', 'habituel']);
    expect(later.map((item) => item.event.id)).toEqual(['hiver', 'nouvel-an', 'fixe', 'semaine-sainte', 'paires']);
    expect(splitByStay(all, null, '2027-06-01').during).toEqual([]);
    expect(splitByStay(all, null, '2027-06-01').later).toHaveLength(all.length);
    expect(splitByStay(eventsNear(all, undefined, null), null, '2027-06-01')).toEqual({ during: [], later: [] });
  });
});
