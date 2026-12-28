/** Sur les vrais lieux de Lyon : plusieurs thèmes choisis = plusieurs genres d'idées (retour d'une testeuse, 25/12/2026). */
import { catalogCityFor, catalogPlacesOf } from '@/data/catalog';
import { CATALOG_PHOTOS } from '@/data/catalog/photoCredits';
import { PLACE_PHOTOS } from '@/data/placePhotos';
import { swipeDeck, swipePool } from '@/domain/swipe';
import type { InterestTheme } from '@/domain/types';

const lyon = catalogCityFor('Lyon, France');
const deckFor = (themes: InterestTheme[]) => {
  const pool = swipePool(catalogPlacesOf('lyon'), {
    themes,
    profiles: [{ userId: 'moi', themes, wishes: [], maybes: [] }] as never,
    center: lyon ? { point: lyon.center, kind: 'center' } : null,
  });
  return swipeDeck(pool, { wishedIds: [], skippedIds: [], hasPhoto: ({ place }) => place.id in PLACE_PHOTOS || place.id in CATALOG_PHOTOS, canShow: () => true, themes, max: 20 });
};

it('Lyon : chaque thème choisi est servi, et aucun genre ne prend tout le paquet', () => {
  const themes: InterestTheme[] = ['nature', 'museums', 'localFood', 'nightlife', 'shopping', 'photo'];
  const deck = deckFor(themes);
  expect(deck).toHaveLength(20);
  const served = themes.filter((theme) => deck.some(({ place }) => place.themes.includes(theme)));
  const known = themes.filter((theme) => catalogPlacesOf('lyon').some((place) => place.themes.includes(theme)));
  expect(served).toEqual(known);
  const byKind = new Map<string, number>();
  for (const { place } of deck) byKind.set(place.kind, (byKind.get(place.kind) ?? 0) + 1);
  expect(byKind.size).toBeGreaterThanOrEqual(5);
  expect(Math.max(...byKind.values())).toBeLessThanOrEqual(6);
});
