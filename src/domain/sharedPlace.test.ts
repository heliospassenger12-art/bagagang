import { messagePreview } from './chat';
import { DEFAULT_DURATION_BY_KIND, type Place } from './places';
import { sanitizeRemoteRow } from './remoteShape';
import { placeFromWish, placeIn, placeText, readPlace } from './sharedPlace';
import { makeMessage } from './testing';
import type { WishPlace } from './types';

const bistro: Place = {
  id: 'osm:node/42',
  city: null,
  name: 'Bistrot des Halles',
  kind: 'restaurant',
  themes: ['localFood'],
  latitude: 45.763,
  longitude: 4.851,
  durationMin: 90,
  price: null,
  priceNote: '',
  hours: 'Tu-Su 12:00-14:00',
  description: '',
  address: 'Cours Lafayette 102, Lyon',
  phone: '+33 4 00 00 00 00',
  website: 'https://exemple.fr/',
  escaleStars: null,
  bookingAdvised: false,
  source: 'osm',
  wikidata: 'Q42',
  cuisines: ['french'],
  diets: ['vegetarian'],
  dogs: 'yes',
};

describe('la fiche d’un lieu envoyée au gang', () => {
  it('garde tout ce qui sert à la montrer, mais ni site web ni numéro', () => {
    const { phone: _phone, website: _website, ...kept } = bistro;
    expect(readPlace(bistro)).toEqual(kept);
  });

  it('ne garde rien d’une position ou d’une distance glissée avec le lieu', () => {
    expect(Object.keys(readPlace({ ...bistro, distanceMeters: 120, from: 'me', secret: 'x' })!)).not.toEqual(expect.arrayContaining(['distanceMeters']));
    expect(JSON.stringify(readPlace({ ...bistro, distanceMeters: 120, secret: 'x' }))).not.toMatch(/distance|secret/);
  });

  it('refuse un lieu qui ne tient pas debout', () => {
    for (const wrong of [null, 'lieu', {}, { ...bistro, id: '' }, { ...bistro, id: 'a%' }, { ...bistro, id: 'un lieu' }, { ...bistro, name: '  ' }, { ...bistro, kind: 'constructor' }, { ...bistro, kind: 'casino' }, { ...bistro, latitude: 97 }, { ...bistro, longitude: null }]) {
      expect(readPlace(wrong)).toBeNull();
    }
  });

  it('remet dans les clous ce qui vient d’un autre téléphone', () => {
    const odd = readPlace({
      ...bistro,
      name: 'x'.repeat(500),
      description: 'y'.repeat(9000),
      themes: ['localFood', 'inconnu', 'localFood', 7],
      price: 12,
      durationMin: Number.NaN,
      escaleStars: 9,
      fame: 'beaucoup',
      wikidata: 'Q1; DROP',
      commonsFile: '../../secret.svg',
      topKind: 'martien',
      cuisines: ['french', 'martienne'],
      dogs: 'peut-être',
      source: 'ailleurs',
      odd: 5,
    })!;
    expect(odd.name).toHaveLength(120);
    expect(odd.description).toHaveLength(1500);
    expect(odd).toMatchObject({ themes: ['localFood'], price: null, durationMin: null, escaleStars: null, cuisines: ['french'], source: 'osm' });
    for (const field of ['fame', 'wikidata', 'commonsFile', 'topKind', 'dogs', 'odd']) expect(odd).not.toHaveProperty(field);
  });

  it('garde la photo Commons, le genre précis et la petite phrase d’un lieu insolite', () => {
    expect(readPlace({ ...bistro, commonsFile: 'Halles de Lyon.jpg', topKind: 'waterfall', odd: '' })).toMatchObject({ commonsFile: 'Halles de Lyon.jpg', topKind: 'waterfall', odd: '' });
  });

  it('connaît tous les genres de lieux', () => {
    for (const kind of Object.keys(DEFAULT_DURATION_BY_KIND)) expect(readPlace({ ...bistro, kind })?.kind).toBe(kind);
  });
});

describe('le message qui le porte', () => {
  const place = readPlace(bistro)!;
  const message = makeMessage({ kind: 'attachment', text: placeText(place), attachment: { type: 'place', refId: place.id, place } });

  it('se relit après l’aller-retour, et rien de tordu ne passe', () => {
    expect(sanitizeRemoteRow('messages', { attachment: { type: 'place', refId: 'autre', place: bistro } })).toEqual({ attachment: { type: 'place', refId: place.id, place } });
    expect(sanitizeRemoteRow('messages', { attachment: { type: 'place', refId: 'x', place: { name: 'Sans point' } } })).toEqual({ attachment: null });
  });

  it('une ancienne version de l’app en lit le texte ; la nouvelle, son nom', () => {
    expect(message.text).toBe('📍 Bistrot des Halles · Cours Lafayette 102, Lyon');
    expect(placeText({ name: 'Lac', address: '' })).toBe('📍 Lac');
    expect(messagePreview(message, 'Léa')).toBe('Léa : 📍 Bistrot des Halles');
    expect(placeIn(message)?.refId).toBe('osm:node/42');
    expect(placeIn(makeMessage({ kind: 'attachment', attachment: { type: 'ticket', refId: 't1' } }))).toBeNull();
  });
});

describe('le lieu d’une envie', () => {
  const wish: WishPlace = { placeId: 'osm:node/42', name: 'Bistrot des Halles', latitude: 45.763, longitude: 4.851, addedAt: '2026-12-16T10:00:00.000Z', kind: 'restaurant' };

  it('ouvre sa fiche quand son genre est connu ; une envie d’une ancienne version, non', () => {
    expect(placeFromWish(wish)).toMatchObject({ id: 'osm:node/42', kind: 'restaurant', source: 'osm', themes: [], description: '' });
    expect(placeFromWish({ ...wish, placeId: 'rome-colosseum', kind: 'monument' })?.source).toBe('catalog');
    const { kind: _kind, ...old } = wish;
    expect(placeFromWish(old)).toBeNull();
  });

  it('son genre voyage avec elle ; un genre inconnu est oublié', () => {
    const clean = (kind: unknown) => (sanitizeRemoteRow('tripInterests', { wishes: [{ ...wish, kind, must: 'oui' }] }).wishes as unknown[])[0];
    const { kind: _kind, ...bare } = wish;
    expect(clean('restaurant')).toEqual(wish);
    expect(clean('casino')).toEqual(bare);
  });
});
