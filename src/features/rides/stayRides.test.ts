import { makeEvent } from '@/domain/testing';
import type { DraftDay, DraftSlot } from '@/domain/programDraft';

import { dayLegs, stayBases } from './stayRides';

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
