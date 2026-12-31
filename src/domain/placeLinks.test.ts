/** Le site d'un lieu : écrit par une source ouverte, ou une recherche qui dit son nom. Jamais deviné. */
import { brandKeyOf, linkFileOf, linkKeysOf, linksIn, LINK_FILES, mergeLinks, NO_LINKS, ownLinks, placeSearchQuery, socialPageOf } from './placeLinks';

describe('liens d’un lieu', () => {
  it('sait sous quels noms chercher', () => {
    expect(linkKeysOf({ id: 'osm:node/123', wikidata: 'Q42' })).toEqual(['n123', 'Q42']);
    expect(linkKeysOf({ id: 'osm:relation/7' })).toEqual(['r7']);
    expect(linkKeysOf({ id: 'Q243' })).toEqual(['Q243']);
    expect(linkKeysOf({ id: 'wikidata:Q243' })).toEqual(['Q243']);
    expect(linkKeysOf({ id: 'rome-colosseum' })).toEqual([]);
  });

  it('range chaque lieu dans un petit fichier, même au-delà de deux milliards', () => {
    expect(linkFileOf('n12345678901')).toBe(12_345_678_901 % LINK_FILES);
    expect(linkFileOf('Q513')).toBe(1);
  });

  it('ne garde d’un fichier que des adresses en https', () => {
    expect(linksIn({ n1: ['http://a.test', 'https://a.test/menu'] }, 'n1')).toEqual({ site: 'https://a.test/', menu: 'https://a.test/menu' });
    expect(linksIn({ n1: ['', 'https://a.test/menu'] }, 'n1')).toEqual({ site: null, menu: 'https://a.test/menu' });
    expect(linksIn({ n1: ['javascript:alert(1)'] }, 'n1')).toEqual(NO_LINKS);
    expect(linksIn({}, 'constructor')).toEqual(NO_LINKS);
    expect(linksIn(null, 'n1')).toEqual(NO_LINKS);
  });

  it('la fiche l’emporte sur les fichiers', () => {
    expect(mergeLinks(ownLinks({ id: 'x', website: 'https://a.test' }), { site: 'https://b.test', menu: 'https://b.test/menu' })).toEqual({ site: 'https://a.test', menu: 'https://b.test/menu' });
  });

  it('dit une page Facebook ou Instagram pour ce qu’elle est', () => {
    expect(socialPageOf('https://www.instagram.com/chez_lou')).toBe('Instagram');
    expect(socialPageOf('https://fr-fr.facebook.com/lou')).toBe('Facebook');
    expect(socialPageOf('https://notfacebook.com/')).toBeNull();
    expect(socialPageOf('https://lou.test/?u=facebook.com')).toBeNull();
  });

  it('une enseigne s’écrit de plusieurs façons', () => {
    expect(brandKeyOf('Intermarché')).toBe('intermarche');
    expect(brandKeyOf('Marks & Spencer')).toBe('marks spencer');
    expect(brandKeyOf(null)).toBe('');
  });

  it('cherche le nom et la ville, sans la répéter', () => {
    expect(placeSearchQuery({ name: 'Chez Lou', address: '' }, 'Orcières')).toBe('Chez Lou Orcières');
    expect(placeSearchQuery({ name: 'Parapente Orcières', address: '' }, 'Orcières')).toBe('Parapente Orcières');
    expect(placeSearchQuery({ name: 'Chez Lou', address: 'Rue du Lac 1, Annecy' }, '')).toBe('Chez Lou Annecy');
  });
});
