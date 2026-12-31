import { sameContent } from './sameContent';
import { makeAlbum } from './testing';

describe('sameContent', () => {
  it('reconnaît la même valeur, simple ou vide', () => {
    expect(sameContent(3, 3)).toBe(true);
    expect(sameContent('a', 'b')).toBe(false);
    expect(sameContent(null, undefined)).toBe(true);
    expect(sameContent(null, 0)).toBe(false);
    expect(sameContent('', null)).toBe(false);
    expect(sameContent(Number.NaN, Number.NaN)).toBe(true);
  });

  it('ne regarde pas l’ordre des champs, à aucun étage', () => {
    expect(sameContent({ a: 1, b: { c: [1, { d: 2, e: 3 }] } }, { b: { c: [1, { e: 3, d: 2 }] }, a: 1 })).toBe(true);
    expect(sameContent({ a: 1, b: { c: 1 } }, { b: { c: 2 }, a: 1 })).toBe(false);
  });

  it('un champ vide vaut un champ absent, des deux côtés', () => {
    expect(sameContent({ a: 1, note: null }, { a: 1 })).toBe(true);
    expect(sameContent({ a: 1 }, { a: 1, note: undefined })).toBe(true);
    expect(sameContent({ a: 1 }, { a: 1, note: '' })).toBe(false);
    expect(sameContent({ a: 1, note: 'x' }, { a: 1 })).toBe(false);
    expect(sameContent({ a: 1 }, { a: 1, note: 'x' })).toBe(false);
  });

  it('l’ordre d’une liste compte', () => {
    expect(sameContent([1, 2], [2, 1])).toBe(false);
    expect(sameContent([1, 2], [1, 2, 3])).toBe(false);
    expect(sameContent([], {})).toBe(false);
    expect(sameContent([null], [undefined])).toBe(true);
  });

  it('ne se prononce pas sur ce qui n’est pas un objet simple', () => {
    expect(sameContent(new Date(0), new Date(1))).toBe(false);
    expect(sameContent(new Map([[1, 2]]), new Map([[3, 4]]))).toBe(false);
    const same = new Set([1]);
    expect(sameContent(same, same)).toBe(true);
  });

  it('un contenu imbriqué à l’excès est « différent », sans planter', () => {
    const deep = (): unknown => JSON.parse('['.repeat(20_000) + ']'.repeat(20_000));
    expect(sameContent(deep(), deep())).toBe(false);
  });

  it('une ligne de la base et sa copie relue en ligne', () => {
    const album = makeAlbum({ id: 'a1', ownerId: 'u1' });
    const { coverMediaId, ...rest } = album;
    expect(coverMediaId).toBeNull();
    expect(sameContent(album, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(rest).reverse()))))).toBe(true);
    expect(sameContent(album, { ...album, name: 'Autre' })).toBe(false);
  });
});
