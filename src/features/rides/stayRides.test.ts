import { makeEvent } from '@/domain/testing';
import type { DraftDay, DraftSlot } from '@/domain/programDraft';

import { dayLegs, daysNearPlace, stayBases } from './stayRides';

const TZ = 'Europe/Paris';
const at = (hour: string, day = '2027-01-24') => `${day}T${hour}:00.000Z`;
const wish = (key: string, latitude: number | null, hour: string): DraftSlot => ({
  kind: 'wish', day: '2027-01-24', startsAt: at(hour), endsAt: at(hour), reason: null,
  wish: { key, title: key, votes: 1, outdoor: null, durationMin: 60, point: latitude === null ? null : { latitude, longitude: 6.13 } },
});
const day = (slots: DraftSlot[]): DraftDay => ({ day: '2027-01-24', weather: null, slots, planned: [], free: [] });
const options = { rowKey: (slot: DraftSlot) => (slot.kind === 'wish' ? slot.wish.key : 'x'), kept: () => true, events: [], timezone: TZ, homeName: 'Logement' };
const lodging = makeEvent({ id: 'nuit', type: 'lodging', startsAt: at('15:00', '2027-01-23'), endsAt: at('09:00', '2027-01-26'), latitude: 45.95, longitude: 6.13 });

it('d’un endroit au suivant ; une ligne sans lieu ne coupe pas la chaîne', () => {
  const legs = dayLegs(day([wish('A', 45.9, '08:30'), wish('sans lieu', null, '11:00'), wish('B', 45.92, '13:00')]), options);
  expect([...legs].map(([key, leg]) => [key, leg.from.name, leg.to.name])).toEqual([['B', 'A', 'B']]);
});

it('ce que l’on a décoché ne compte plus ; au même endroit ou très loin, aucun trajet', () => {
  const slots = [wish('A', 45.9, '08:30'), wish('B', 45.92, '11:00'), wish('C', 45.92, '13:00'), wish('D', 48, '16:00')];
  expect([...dayLegs(day(slots), options).keys()]).toEqual(['B']);
  expect([...dayLegs(day(slots), { ...options, kept: (slot) => slot.kind === 'wish' && slot.wish.key !== 'B' }).keys()]).toEqual(['C']);
});

it('le matin, on part du logement où l’on a dormi, jamais le jour de l’arrivée', () => {
  const slots = [wish('A', 45.9, '08:30')];
  const legs = dayLegs(day(slots), { ...options, events: [lodging] });
  expect(legs.get('A')?.from).toEqual({ name: 'Logement', point: { latitude: 45.95, longitude: 6.13, home: true } });
  expect(dayLegs({ ...day(slots), day: '2027-01-23' }, { ...options, events: [lodging] }).size).toBe(0);
});

it('les journées partent du logement, sinon du centre ; en road trip, de l’étape du jour', () => {
  const trip = { destination: 'Annecy', startDate: '2027-01-23', timezone: TZ };
  const center = { latitude: 45.9, longitude: 6.12 };
  const bases = stayBases(['2027-01-23', '2027-01-27'], trip, [lodging], center, () => null);
  expect(bases['2027-01-23']).toMatchObject({ latitude: 45.95 });
  expect(bases['2027-01-27']).toEqual(center);
  const road = stayBases(['2027-01-23', '2027-01-25'], { ...trip, destination: 'Lyon (2 nuits) → Annecy (2 nuits)' }, [], center, (name) => (name === 'Lyon' ? { latitude: 45.76, longitude: 4.83 } : center));
  expect(road).toEqual({ '2027-01-23': { latitude: 45.76, longitude: 4.83 }, '2027-01-25': center });
});

describe('les jours où l’on est près d’un lieu', () => {
  const POINTS: Record<string, { latitude: number; longitude: number }> = {
    Lisbonne: { latitude: 38.72, longitude: -9.14 },
    Évora: { latitude: 38.57, longitude: -7.91 },
    Sagres: { latitude: 37.01, longitude: -8.94 },
  };
  const pointOf = (name: string) => POINTS[name] ?? null;
  const days = ['2027-05-14', '2027-05-15', '2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19'];
  const near = (destination: string, place: string) =>
    daysNearPlace(POINTS[place], days, { destination, startDate: '2027-05-14', timezone: 'Europe/Lisbon' }, [], pointOf);

  it('road trip : ceux de sa ville, l’après-midi quand on arrive', () => {
    const route = 'Lisbonne (3 nuits) → Évora (2 nuits) → Sagres';
    expect(near(route, 'Lisbonne')).toEqual([{ day: '2027-05-14' }, { day: '2027-05-15' }, { day: '2027-05-16' }]);
    expect(near(route, 'Évora')).toEqual([{ day: '2027-05-17', from: 14 * 60 }, { day: '2027-05-18' }]);
    expect(near(route, 'Sagres')).toEqual([{ day: '2027-05-19', from: 14 * 60 }]);
  });

  it('une ville où l’on ne fait que passer : le jour où l’on y passe', () => {
    expect(near('Lisbonne (3 nuits) → Évora (0 nuit) → Sagres (2 nuits)', 'Évora')).toEqual([{ day: '2027-05-17' }]);
  });

  it('nuits pas décidées : à partir du jour où l’on arrive', () => {
    expect(near('Lisbonne (3 nuits) → Évora → Sagres', 'Évora')).toEqual([{ day: '2027-05-17', from: 14 * 60 }, { day: '2027-05-18' }, { day: '2027-05-19' }]);
  });

  it('rien de décidé, ou voyage simple : tous les jours se valent', () => {
    expect(near('Lisbonne → Évora → Sagres', 'Évora')).toHaveLength(days.length);
    expect(near('Lisbonne', 'Évora')).toHaveLength(days.length);
  });
});
