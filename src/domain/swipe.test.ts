import type { Place, RankedPlace } from './places';
import { swipeCenter, swipeDeck, swipeKey, swipePool } from './swipe';

const entry = (id: string): RankedPlace =>
  ({ place: { id, name: id }, distanceMeters: null, score: 50, likedBy: [], matchedThemes: [], wishedBy: [] }) as unknown as RankedPlace;

describe('swipeDeck', () => {
  const ranked = ['a', 'b', 'c', 'd', 'e'].map(entry);

  it('garde l’ordre et écarte les lieux aimés, passés ou sans photo', () => {
    const deck = swipeDeck(ranked, { wishedIds: ['a'], skippedIds: ['c'], hasPhoto: (item) => item.place.id !== 'e' });
    expect(deck.map((item) => item.place.id)).toEqual(['b', 'd']);
  });

  it('petite ville : complété par les lieux dont la photo reste à demander, après les autres', () => {
    const deck = swipeDeck(ranked, { wishedIds: [], skippedIds: [], hasPhoto: (item) => item.place.id === 'd', canShow: (item) => item.place.id !== 'b' });
    expect(deck.map((item) => item.place.id)).toEqual(['d', 'a', 'c', 'e']);
  });

  it('limite la taille du paquet', () => {
    const deck = swipeDeck(ranked, { wishedIds: [], skippedIds: [], hasPhoto: () => true, max: 2 });
    expect(deck.map((item) => item.place.id)).toEqual(['a', 'b']);
  });

  it('ne propose pas deux fois le même lieu', () => {
    const deck = swipeDeck([entry('a'), entry('a')], { wishedIds: [], skippedIds: [], hasPhoto: () => true });
    expect(deck).toHaveLength(1);
  });

  it('sépare les personnes et les voyages', () => {
    expect(swipeKey('t1', 'u1')).not.toBe(swipeKey('t1', 'u2'));
  });
});

describe('« Ça vous tente ? » : mes thèmes, autour du logement', () => {
  const center = { latitude: 48.58, longitude: 7.75 };
  const home = { latitude: 48.6, longitude: 7.78 };
  const place = (id: string, latitude: number, longitude: number, themes: string[]) =>
    ({ id, name: id, latitude, longitude, themes, escaleStars: 3 }) as unknown as Place;
  const all = [
    place('essai-centre', 48.58, 7.75, ['food']),
    place('essai-maison', 48.601, 7.781, ['food']),
    place('essai-musee', 48.6, 7.78, ['museums']),
    place('essai-loin', 49.2, 7.78, ['food']),
  ];
  const profiles = [{ userId: 'moi', themes: ['food'], wishes: [], maybes: [] }] as never;
  const ids = (list: { place: { id: string } }[]) => list.map((item) => item.place.id);

  it('le logement placé sert de repère, le mien d’abord ; sinon le centre', () => {
    const lodgings = [{ ownerId: 'lea', point: center }, { ownerId: 'moi', point: home }];
    expect(swipeCenter(lodgings, center, 'moi')).toEqual({ point: home, kind: 'lodging' });
    expect(swipeCenter([], center, 'moi')).toEqual({ point: center, kind: 'center' });
    expect(swipeCenter([], null, 'moi')).toBeNull();
    // Road trip : le logement d'une autre étape ne compte pas.
    expect(swipeCenter([{ ownerId: 'moi', point: { latitude: 45.7, longitude: 4.8 } }], center, 'moi')?.kind).toBe('center');
  });

  it('seulement les thèmes choisis, les plus proches du repère d’abord', () => {
    const themes = ['food'] as never;
    expect(ids(swipePool(all, { themes, profiles, center: { point: home, kind: 'lodging' } }))).toEqual(['essai-maison', 'essai-centre']);
    expect(ids(swipePool(all, { themes, profiles, center: { point: center, kind: 'center' } }))).toEqual(['essai-centre', 'essai-maison']);
  });

  it('envies d’événements : leurs lieux s’ajoutent aux thèmes, sans passer derrière ; seules, elles suffisent', () => {
    const theatre = { ...place('essai-theatre', 48.602, 7.782, ['art']), kind: 'theatre' } as Place;
    const from = { point: home, kind: 'lodging' as const };
    const mixed = swipePool([...all, theatre], { themes: ['food'] as never, kinds: ['theatre'], profiles, center: from });
    expect(ids(mixed)).toEqual(['essai-maison', 'essai-theatre', 'essai-centre']);
    expect(ids(swipePool([...all, theatre], { themes: [], kinds: ['theatre'], profiles: [], center: from }))).toEqual(['essai-theatre']);
  });

  it('« Voir aussi les autres idées » : tous les thèmes, même plus loin', () => {
    const pool = swipePool(all, { themes: ['food'] as never, profiles, center: { point: home, kind: 'lodging' }, wide: true });
    expect(ids(pool).sort()).toEqual(['essai-centre', 'essai-loin', 'essai-maison', 'essai-musee']);
  });
});
