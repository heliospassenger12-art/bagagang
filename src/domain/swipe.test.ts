import type { Place, PlaceKind, RankedPlace } from './places';
import { isEverydayPlace, swipeCenter, fullSwipeDeck, swipeDeck, swipeKey, swipePool, themesWithoutIdeas, withoutFoodChains } from './swipe';

const entry = (id: string, themes: string[] = [], kind = 'monument'): RankedPlace =>
  ({ place: { id, name: id, themes, kind }, distanceMeters: null, score: 50, likedBy: [], matchedThemes: [], wishedBy: [] }) as unknown as RankedPlace;

describe('swipeDeck', () => {
  const ranked = ['a', 'b', 'c', 'd', 'e'].map((id) => entry(id));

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

  it('chaque thème choisi a ses cartes, même si un autre domine le classement', () => {
    const parks = Array.from({ length: 30 }, (_, index) => entry(`parc${index}`, ['nature', 'photo', 'family'], 'park'));
    const list = [...parks, entry('musee', ['museums'], 'museum'), entry('marche', ['markets'], 'market'), entry('bar', ['nightlife'], 'bar'), entry('scene', ['art'], 'theatre')];
    const deck = swipeDeck(list, { wishedIds: [], skippedIds: [], hasPhoto: () => true, max: 6, themes: ['nature', 'museums', 'markets', 'nightlife'], kinds: ['theatre'] });
    expect(deck.map((item) => item.place.id)).toEqual(['parc0', 'musee', 'marche', 'bar', 'scene', 'parc1']);
  });

  it('un thème sans photo passe quand même, avec l’icône du lieu', () => {
    const list = [entry('parc0', ['nature'], 'park'), entry('parc1', ['nature'], 'park'), entry('bar', ['nightlife'], 'bar')];
    const deck = swipeDeck(list, { wishedIds: [], skippedIds: [], hasPhoto: (item) => item.place.id !== 'bar', canShow: () => true, themes: ['nature', 'nightlife'] });
    expect(deck.map((item) => item.place.id)).toEqual(['parc0', 'bar', 'parc1']);
  });

  it('sans aucune photo, un thème choisi montre ses lieux avec leur icône ; les autres gardent leurs photos', () => {
    const list = [entry('sansPhoto', ['nature'], 'park'), entry('parc', ['nature'], 'park'), entry('bar1', ['nightlife'], 'bar'), entry('bar2', ['nightlife'], 'bar')];
    const deck = swipeDeck(list, { wishedIds: [], skippedIds: [], hasPhoto: (item) => item.place.id === 'parc', canShow: () => false, iconOnly: () => true, themes: ['nature', 'nightlife'], max: 3 });
    expect(deck.map((item) => item.place.id)).toEqual(['parc', 'bar1', 'sansPhoto']);
    expect(themesWithoutIdeas(list, ['nature', 'wellness'])).toEqual(['wellness']);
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

  it('compléter le paquet avec tous les thèmes reste dans les 15 km annoncés', () => {
    expect(ids(swipePool(all, { themes: [], profiles, center: { point: home, kind: 'lodging' } })).sort()).toEqual(['essai-centre', 'essai-maison', 'essai-musee']);
  });

  it('« Voir aussi plus loin » : tous les thèmes, même plus loin', () => {
    const pool = swipePool(all, { themes: ['food'] as never, profiles, center: { point: home, kind: 'lodging' }, wide: true });
    expect(ids(pool).sort()).toEqual(['essai-centre', 'essai-loin', 'essai-maison', 'essai-musee']);
  });
});

it('« Ça vous tente ? » laisse de côté les restos de chaîne, pas les autres enseignes', () => {
  const osm = (id: string, name: string, kind: PlaceKind, brand: string | null) => ({ id, name, kind, brand, source: 'osm' }) as Place;
  const kept = withoutFoodChains([
    osm('1', 'McDonald’s Bellecour', 'streetFood', 'McDonald’s'),
    osm('2', 'McDonald’s', 'streetFood', null),
    osm('3', 'Chez Paulette', 'restaurant', null),
    osm('4', 'Bad Bowl', 'bowling', 'Bad Bowl'),
  ]);
  expect(kept.map((place) => place.id)).toEqual(['3', '4']);
});

it('une AMAP ou la bibliothèque du quartier n’est pas une idée de voyage ; une grande bibliothèque, si', () => {
  expect(isEverydayPlace({ kind: 'farmShop', wikidata: 'Q1' })).toBe(true);
  expect(isEverydayPlace({ kind: 'library', wikidata: null })).toBe(true);
  expect(isEverydayPlace({ kind: 'library', wikidata: 'Q630461' })).toBe(false);
  expect(isEverydayPlace({ kind: 'market', wikidata: null })).toBe(false);
});

it('à chaque tour, un thème qui a de vraies photos passe avant un thème qui n’en a pas', () => {
  const ranked = [entry('bistrot', ['localFood'], 'restaurant'), entry('cathédrale', ['history']), entry('café', ['localFood'], 'cafe'), entry('musée', ['history'], 'museum')];
  const deck = swipeDeck(ranked, { wishedIds: [], skippedIds: [], hasPhoto: ({ place }) => place.themes.includes('history'), canShow: () => true, themes: ['localFood', 'history'] });
  expect(deck.map(({ place }) => place.id)).toEqual(['cathédrale', 'bistrot', 'musée', 'café']);
});

it('remplit le paquet : mes thèmes d’abord, puis les autres idées, sans doublon ni idée déjà passée', () => {
  const place = (id: string, theme: string) => ({ place: { id, kind: id, themes: [theme] } }) as unknown as RankedPlace;
  const mine = [place('parc', 'nature')];
  const near = [place('parc', 'nature'), place('musee', 'museums'), place('passe', 'museums')];
  const far = [...near, place('loin', 'history')];
  const options = { wishedIds: [], skippedIds: ['passe'], hasPhoto: () => true, themes: ['nature' as const] };
  expect(fullSwipeDeck(mine, [near, far], options).map((entry) => entry.place.id)).toEqual(['parc', 'musee', 'loin']);
  expect(fullSwipeDeck(mine, [near, far], { ...options, max: 2 })).toHaveLength(2);
});
