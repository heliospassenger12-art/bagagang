/** Ne pas envoyer quelqu'un devant une porte close : horaires écrits, derniers départs, saison ; et où l'on dort ce soir. */
import { stayOn } from './stayNights';
import { mayStartAt, oftenShutThen } from './visitHours';

const DAY = '2027-01-18'; // un lundi

it('les horaires écrits commandent ; sans eux, un musée ne commence pas après 16 h', () => {
  expect(mayStartAt({ kind: 'museum', hours: 'Tu-Su 10:00-18:00' }, DAY, 600, 120)).toBe(false);
  expect(mayStartAt({ kind: 'museum', hours: 'Mo-Su 10:00-18:00' }, DAY, 1020, 120)).toBe(true);
  expect(mayStartAt({ kind: 'monument' }, DAY, 990, 60)).toBe(false);
  expect(mayStartAt({ kind: 'monument' }, DAY, 960, 60)).toBe(true);
  expect(mayStartAt({ kind: 'viewpoint' }, DAY, 1080, 60)).toBe(true);
});

it('gorges, grottes et parcs de plein air : à vérifier à la mauvaise saison de leur hémisphère', () => {
  const gorge = { name: 'Gorges du Fier', kind: 'monument', latitude: 45.9 };
  expect(oftenShutThen(gorge, DAY)).toBe(true);
  expect(oftenShutThen(gorge, '2027-07-01')).toBe(false);
  expect(oftenShutThen({ ...gorge, hours: 'Mo-Su 10:00-18:00' }, DAY)).toBe(false);
  expect(oftenShutThen({ name: 'Wet’n’Wild', kind: 'waterPark', latitude: -33 }, DAY)).toBe(false);
  expect(oftenShutThen({ name: 'Wet’n’Wild', kind: 'waterPark', latitude: -33 }, '2027-07-01')).toBe(true);
  expect(oftenShutThen({ name: 'Louvre', kind: 'museum', latitude: 48.8 }, DAY)).toBe(false);
});

it('ce soir : le logement de la nuit, le dernier arrivé, rien le matin du départ', () => {
  const stay = (from: string, to: string | null) => ({ type: 'lodging' as const, startsAt: `${from}T14:00:00.000Z`, startTimezone: 'Europe/Paris', endsAt: to ? `${to}T09:00:00.000Z` : null, endTimezone: null });
  const one = stay('2027-01-10', '2027-01-12');
  const two = stay('2027-01-12', null);
  expect(stayOn([two, one], '2027-01-11')).toBe(one);
  expect(stayOn([one], '2027-01-12')).toBeNull();
  expect(stayOn([one, two], '2027-01-12')).toBe(two);
  expect(stayOn([one, two], '2027-01-20')).toBe(two);
  expect(stayOn([one], '2027-01-09')).toBeNull();
});
