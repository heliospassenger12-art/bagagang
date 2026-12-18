/** Le fichier généré ne contient que des photos valides, rattachées à de vrais lieux du catalogue. */
import { sanitizePlacePhoto } from '@/domain/placePhotos';
import { catalogPlace } from './catalog';
import { PLACE_PHOTOS, PLACE_PHOTOS_DATE } from './placePhotos';

describe('photos des lieux du catalogue', () => {
  it('chaque photo passe le contrôle (licence libre, auteur, adresse Wikimedia)', () => {
    for (const [id, photo] of Object.entries(PLACE_PHOTOS)) {
      expect(catalogPlace(id)).toBeDefined();
      expect(sanitizePlacePhoto(photo)).toEqual(photo);
    }
  });

  it('le relevé est daté', () => {
    if (Object.keys(PLACE_PHOTOS).length > 0) expect(PLACE_PHOTOS_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
