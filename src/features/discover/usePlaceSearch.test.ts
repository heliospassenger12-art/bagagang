/** Sous la recherche d'Explorer : une seule phrase, qui dit ce que la réponse ne sait pas. */
import type { SearchAnswer } from '@/domain/explorerSearch';

import { searchLine } from './usePlaceSearch';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const answer = (extra: Partial<SearchAnswer>): SearchAnswer => ({ found: [], near: [], note: null, ignored: '', outside: false, emergency: false, dated: false, ...extra });

it('un mot laissé de côté se dit avant tout ; sinon d’où vient la réponse', () => {
  expect(searchLine(answer({}), false)).toBeNull();
  expect(searchLine(answer({ ignored: 'terrasse', note: 'price' }), false)).toContain('terrasse');
  expect(searchLine(answer({ note: 'diet' }), false)).toMatch(/OpenStreetMap/);
  expect(searchLine(answer({ note: 'allergy' }), false)).toMatch(/OpenStreetMap/);
  expect(searchLine(answer({ note: 'pet' }), true)).not.toBe(searchLine(answer({ note: 'pet' }), false));
  for (const note of ['indoor', 'baby', 'child', 'price', 'hours'] as const) expect(searchLine(answer({ note }), false)).toBeTruthy();
});
