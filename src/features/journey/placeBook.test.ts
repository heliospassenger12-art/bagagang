import { draftJourney } from '@/domain/journeyPlan';

import { readingBook } from './placeBook';

const book = readingBook({ destination: 'Avignon', timezone: 'Europe/Paris' }, { rails: null, world: null });
const arrival = (type: 'train' | 'flight', title: string) =>
  draftJourney({ type, title, startsAt: '2027-01-22T08:00:00.000Z', startTimezone: 'Europe/Paris' } as Parameters<typeof draftJourney>[0], book)?.to?.latitude ?? 0;

it('un nom partagé : la ville de France, sauf si le pays ou l’avion en dit une autre', () => {
  expect(arrival('train', 'Lyon → Valence')).toBeCloseTo(44.93, 1);
  expect(arrival('train', 'Barcelone → Valencia')).toBeCloseTo(39.47, 1);
  expect(arrival('flight', 'Paris → Valence')).toBeCloseTo(39.47, 0);
  expect(arrival('train', 'Paris → Strasbourg')).toBeCloseTo(48.58, 1);
});
