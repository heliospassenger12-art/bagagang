import { farParksNear } from './farParks';
import type { Place } from './places';

const park = (id: string, latitude: number, longitude: number, stars: 1 | 2 | 3 | 4 | 5 = 3): Place =>
  ({ id, city: 'parcs', name: id, kind: 'themePark', themes: ['funParks'], latitude, longitude, escaleStars: stars }) as Place;

const paris = { latitude: 48.8566, longitude: 2.3522 };

describe('grands parcs à la journée', () => {
  const near = park('parcs-q1', 48.87, 2.36);
  const day = park('parcs-q2', 48.8674, 2.7836, 5); // ≈ 32 km
  const dayToo = park('parcs-q3', 49.1342, 2.5712, 4); // ≈ 35 km
  const far = park('parcs-q4', 43.6, 1.44);

  it('garde ceux entre 25 et 150 km, les plus célèbres d’abord', () => {
    const found = farParksNear([near, dayToo, far, day], paris);
    expect(found.map((entry) => entry.place.id)).toEqual(['parcs-q2', 'parcs-q3']);
    expect(found[0]!.km).toBeGreaterThan(25);
    expect(found[0]!.km).toBeLessThan(40);
  });

  it('ne répète pas un lieu déjà proposé pour la ville, et ne dit rien sans centre', () => {
    expect(farParksNear([day, dayToo], paris, [{ id: 'paris-q2' }]).map((entry) => entry.place.id)).toEqual(['parcs-q3']);
    expect(farParksNear([day], null)).toEqual([]);
  });
});
