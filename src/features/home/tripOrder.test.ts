import { applyOrder, moveItem, shiftedIndex } from './tripOrder';

const ids = (list: { id: string }[]) => list.map((item) => item.id).join('');
const rows = ['a', 'b', 'c', 'd'].map((id) => ({ id }));

describe('ordre des voyages', () => {
  it('garde l’ordre des dates tant que rien n’est choisi', () => {
    expect(ids(applyOrder(rows, []))).toBe('abcd');
  });

  it('suit l’ordre choisi ; un nouveau voyage prend sa place par date, un voyage supprimé est ignoré', () => {
    expect(ids(applyOrder(rows, ['a', 'parti', 'd', 'c']))).toBe('abdc');
    expect(ids(applyOrder(rows, ['c', 'b', 'a']))).toBe('cbad');
  });

  it('déplace un élément, et les places affichées pendant le geste donnent le même résultat', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
    for (let from = 0; from < 4; from += 1) {
      for (let to = 0; to < 4; to += 1) {
        const shown: string[] = [];
        rows.forEach((row, index) => {
          shown[shiftedIndex(index, from, to)] = row.id;
        });
        expect(shown).toEqual(moveItem(rows.map((row) => row.id), from, to));
      }
    }
  });
});
