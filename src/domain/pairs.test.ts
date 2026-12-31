import { pairs } from './pairs';

it('range deux par deux, la dernière seule', () => {
  expect(pairs([])).toEqual([]);
  expect(pairs([1, 2])).toEqual([[1, 2]]);
  expect(pairs([1, 2, 3])).toEqual([[1, 2], [3]]);
});
