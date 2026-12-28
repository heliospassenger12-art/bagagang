import { cardInView } from './cardInView';

const card = { first: 16, width: 236, gap: 12, count: 5 };
const content = 16 + 5 * 248 + 4;
const at = (offset: number, viewport = 390) => cardInView(offset, viewport, content, card);

describe('la carte de lieu qu’on regarde', () => {
  it('va de la première à la dernière sans en sauter une', () => {
    expect(at(0)).toBe(0);
    expect(at(content - 390)).toBe(4);
    const seen = Array.from({ length: content - 390 }, (_, offset) => at(offset));
    expect([...new Set(seen)]).toEqual([0, 1, 2, 3, 4]);
  });

  it('une carte amenée au milieu est bien celle qu’on regarde', () => {
    for (const index of [1, 2, 3]) expect(at(16 + index * 248 - (390 - 236) / 2)).toBe(index);
  });

  it('tient bon quand tout est visible, rebondit ou manque', () => {
    expect(at(0, 2000)).toBe(0);
    expect(at(-40)).toBe(0);
    expect(cardInView(0, 390, 390, { ...card, count: 0 })).toBe(-1);
  });
});
