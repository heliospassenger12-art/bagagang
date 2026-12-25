import { decodeCommonsPhoto } from '@/domain/placePhotos';

import { ALL_CATALOG_PLACES, catalogPlace } from '.';
import { PLACE_PHOTOS } from '../placePhotos';
import { skiResorts } from '../ski';
import { CATALOG_PHOTOS } from './photoCredits';
import { SEASONAL_EVENTS } from './seasonalEvents';

describe('photos créditées du catalogue', () => {
  it('ont toutes un auteur, une licence libre et un lieu connu', () => {
    const known = new Set([...SEASONAL_EVENTS.map((e) => `event-${e.id}`), ...skiResorts().map((r) => `ski-${r.id}`)]);
    const bad = Object.entries(CATALOG_PHOTOS).filter(([id, photo]) => !decodeCommonsPhoto(photo) || (!known.has(id) && !catalogPlace(id)));
    expect(bad.map(([id]) => id)).toEqual([]);
  });

  it('couvrent neuf lieux du catalogue sur dix', () => {
    const shown = ALL_CATALOG_PLACES.filter((place) => PLACE_PHOTOS[place.id] ?? CATALOG_PHOTOS[place.id]);
    expect(shown.length / ALL_CATALOG_PLACES.length).toBeGreaterThan(0.9);
  });
});
