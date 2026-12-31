import { MOST_LEVELS, tooDeep } from './depth';

/** « [[[…]]] » : `levels` étages. */
const nested = (levels: number): unknown => JSON.parse('['.repeat(levels) + ']'.repeat(levels));

it('compte les étages, sur toutes les branches', () => {
  for (const flat of [null, undefined, 'texte', 3, true]) expect(tooDeep(flat, 0)).toBe(false);
  expect(tooDeep({}, 0)).toBe(true);
  expect(tooDeep({ a: 1, b: 'x' }, 1)).toBe(false);
  expect(tooDeep({ a: 1, b: { c: [{ d: null }] } }, 4)).toBe(false);
  expect(tooDeep({ a: 1, b: { c: [{ d: null }] } }, 3)).toBe(true);
  expect(tooDeep(nested(MOST_LEVELS))).toBe(false);
  expect(tooDeep(nested(MOST_LEVELS + 1))).toBe(true);
});

it('ne plante pas sur un contenu fait pour cela, ni sur un très large', () => {
  expect(tooDeep(nested(200_000))).toBe(true);
  expect(tooDeep(Array.from({ length: 200_000 }, (_, id) => ({ id })))).toBe(false);
});
