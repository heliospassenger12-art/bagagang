import {
  decodeCommonsPhoto,
  thumbUrl,
  commonsFileOf,
  commonsInfoUrl,
  normalizeImageUrl,
  imageFileFromWikidata,
  photoCredit,
  photoFromCommons,
  plainText,
  sanitizePlacePhoto,
  wikidataIdOf,
  wikidataImageUrl,
} from './placePhotos';

const GOOD = {
  url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/High_Line.jpg/640px-High_Line.jpg',
  width: 640,
  height: 427,
  author: '<a href="//commons.wikimedia.org/wiki/User:Jean">Jean&nbsp;Dupont</a>',
  license: 'CC BY-SA 4.0',
  pageUrl: 'https://commons.wikimedia.org/wiki/File:High_Line.jpg',
};

describe('photos des lieux (Wikimedia Commons)', () => {
  it('garde une photo Commons libre, auteur en texte simple', () => {
    expect(sanitizePlacePhoto(GOOD)).toEqual({ ...GOOD, author: 'Jean Dupont' });
    expect(photoCredit({ author: 'Jean Dupont', license: 'CC BY-SA 4.0' })).toBe('Jean Dupont · CC BY-SA 4.0 · Wikimedia Commons');
  });

  it('garde la mention « illustration » (texte simple, court)', () => {
    expect(sanitizePlacePhoto({ ...GOOD, illustration: '<b>cacio e pepe</b>' })?.illustration).toBe('cacio e pepe');
    expect(sanitizePlacePhoto({ ...GOOD, illustration: 'x'.repeat(90) })?.illustration).toHaveLength(40);
    expect(sanitizePlacePhoto({ ...GOOD, illustration: 12 })).not.toHaveProperty('illustration');
  });

  it('refuse une image hors Wikimedia, sans auteur, sans licence libre ou de taille absurde', () => {
    expect(sanitizePlacePhoto({ ...GOOD, url: 'https://exemple.com/a.jpg' })).toBeNull();
    expect(sanitizePlacePhoto({ ...GOOD, url: 'http://upload.wikimedia.org/a.jpg' })).toBeNull();
    expect(sanitizePlacePhoto({ ...GOOD, pageUrl: 'https://fr.wikipedia.org/wiki/X' })).toBeNull();
    expect(sanitizePlacePhoto({ ...GOOD, author: '<b> </b>' })).toBeNull();
    expect(sanitizePlacePhoto({ ...GOOD, license: 'Fair use' })).toBeNull();
    expect(sanitizePlacePhoto({ ...GOOD, width: 10 })).toBeNull();
    expect(sanitizePlacePhoto(null)).toBeNull();
    expect(sanitizePlacePhoto({ ...GOOD, license: 'Public domain' })?.license).toBe('Public domain');
    expect(sanitizePlacePhoto({ ...GOOD, license: 'CC0' })).not.toBeNull();
  });

  it('ramène l’adresse de l’image à upload.wikimedia.org, sans paramètres de suivi', () => {
    expect(
      normalizeImageUrl('https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/C.jpg/960px-C.jpg?utm_source=commons.wikimedia.org'),
    ).toBe('https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/C.jpg/960px-C.jpg');
    expect(normalizeImageUrl('https://upload.wikimedia.org/a.jpg')).toBe('https://upload.wikimedia.org/a.jpg');
  });

  it('nettoie le HTML et coupe les textes trop longs', () => {
    expect(plainText('<span>A &amp; B</span>')).toBe('A & B');
    expect(sanitizePlacePhoto({ ...GOOD, author: 'x'.repeat(200) })?.author).toHaveLength(80);
  });

  it('lit l’identifiant Wikidata d’OpenStreetMap, et rien d’autre', () => {
    expect(wikidataIdOf({ wikidata: 'Q1234' })).toBe('Q1234');
    expect(wikidataIdOf({ wikidata: 'Q12;Q13' })).toBeNull();
    expect(wikidataIdOf({ wikipedia: 'fr:Louvre' })).toBeNull();
    expect(wikidataIdOf(undefined)).toBeNull();
    expect(wikidataImageUrl('Q1234')).toContain('entity=Q1234');
  });

  it('lit la photo Commons donnée par OpenStreetMap, jamais une catégorie ni un autre site', () => {
    expect(commonsFileOf({ wikimedia_commons: 'File:Roscioli Roma.jpg' })).toBe('Roscioli Roma.jpg');
    expect(commonsFileOf({ image: 'https://commons.wikimedia.org/wiki/File:Bar_del_Fico.JPG' })).toBe('Bar del Fico.JPG');
    expect(commonsFileOf({ wikimedia_commons: 'Category:Roscioli' })).toBeNull();
    expect(commonsFileOf({ image: 'https://example.com/photo.jpg' })).toBeNull();
    expect(commonsFileOf({ wikimedia_commons: 'File:plan.pdf' })).toBeNull();
    expect(commonsFileOf(undefined)).toBeNull();
  });

  it('lit l’image officielle (P18) d’une réponse Wikidata, sauf une image dépréciée', () => {
    const claim = (value: string, rank = 'normal') => ({ rank, mainsnak: { datavalue: { value } } });
    expect(imageFileFromWikidata({ claims: { P18: [claim('Old.jpg', 'deprecated'), claim('High Line.jpg')] } })).toBe('High Line.jpg');
    expect(imageFileFromWikidata({ claims: {} })).toBeNull();
    expect(imageFileFromWikidata({ claims: { P18: [claim('a|b.jpg')] } })).toBeNull();
    expect(commonsInfoUrl('High Line.jpg')).toContain('titles=File%3AHigh%20Line.jpg');
  });

  it('lit la réponse « imageinfo » de Commons', () => {
    const json = {
      query: {
        pages: {
          '42': {
            imageinfo: [
              {
                thumburl: GOOD.url,
                thumbwidth: 640,
                thumbheight: 427,
                descriptionurl: GOOD.pageUrl,
                extmetadata: { Artist: { value: GOOD.author }, LicenseShortName: { value: 'CC BY-SA 4.0' } },
              },
            ],
          },
        },
      },
    };
    expect(photoFromCommons(json)).toMatchObject({ author: 'Jean Dupont', license: 'CC BY-SA 4.0', width: 640 });
    expect(photoFromCommons({ query: { pages: { '-1': { missing: '' } } } })).toBeNull();
    expect(photoFromCommons('nimporte quoi')).toBeNull();
  });
});

describe('photos relevées à l’avance', () => {
  it('recompose l’adresse, la page et la vignette', () => {
    const photo = decodeCommonsPhoto(['Fête d’été (Nice).jpg', 'a1', 'Jean', 'CC BY-SA 4.0', 960, 640]);
    const name = 'F%C3%AAte_d%E2%80%99%C3%A9t%C3%A9_(Nice).jpg';
    expect(photo?.url).toBe(`https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/${name}/960px-${name}`);
    expect(photo?.pageUrl).toBe(`https://commons.wikimedia.org/wiki/File:${name}`);
    expect(photo && thumbUrl(photo)).toBe(`https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/${name}/250px-${name}`);
  });

  it('refuse une photo sans auteur ou sans licence libre', () => {
    expect(decodeCommonsPhoto(['A.jpg', 'a1', '', 'CC BY 4.0', 960, 640])).toBeNull();
    expect(decodeCommonsPhoto(['A.jpg', 'a1', 'Jean', 'Tous droits réservés', 960, 640])).toBeNull();
  });
});
