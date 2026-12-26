import { along, angleBetween, voyageAt, voyageLength, type FullCamera } from './flight';
import { frameFor, worldZoom, zoomForRadius, type Frame } from './framing';
import { groupPins, pickLabels, type PlacedPin } from './grouping';
import { circleRing, linePoints, pinBlocks, pinFeatures } from './overlay';

const paris: FullCamera = { lon: 2.35, lat: 48.85, zoom: 12, pitch: 0, bearing: 0 };
const tokyo: FullCamera = { lon: 139.7, lat: 35.7, zoom: 15, pitch: 60, bearing: 0 };
const frame: Frame = { width: 390, height: 844, padding: { top: 120, right: 0, bottom: 180, left: 0 } };

describe('voyage', () => {
  it('part d’ici, arrive là, et prend de la hauteur entre les deux', () => {
    expect(voyageAt(paris, tokyo, 0)).toMatchObject({ lon: expect.closeTo(2.35, 3), lat: expect.closeTo(48.85, 3), zoom: expect.closeTo(12, 3) });
    expect(voyageAt(paris, tokyo, 1)).toMatchObject({ lon: expect.closeTo(139.7, 3), lat: expect.closeTo(35.7, 3), zoom: expect.closeTo(15, 3), pitch: expect.closeTo(60, 3) });
    expect(Math.min(...[0.3, 0.4, 0.5, 0.6].map((t) => voyageAt(paris, tokyo, t).zoom))).toBeLessThan(4);
  });

  it('dure un temps raisonnable, court ou long', () => {
    for (const to of [tokyo, { ...paris, lon: 2.36 }]) {
      expect(voyageLength(paris, to)).toBeGreaterThan(900);
      expect(voyageLength(paris, to)).toBeLessThan(7000);
    }
  });

  it('suit le plus court chemin sur la Terre', () => {
    expect(angleBetween(paris, tokyo)).toBeCloseTo(87.4, 0);
    const [lon, lat] = along(paris, tokyo, 0.5);
    // Paris → Tokyo passe par le nord de la Sibérie.
    expect(lat).toBeGreaterThan(60);
    expect(lon).toBeGreaterThan(60);
  });
});

describe('cadrage', () => {
  it('la Terre entière tient dans la place libre', () => {
    const zoom = worldZoom(frame, 38);
    expect(zoomForRadius(390 * 0.455, 38)).toBeCloseTo(zoom, 6);
    expect(worldZoom({ ...frame, height: 420 }, 38)).toBeLessThan(zoom);
  });

  it('plusieurs points : un peu plus de place en bas (nom de l’épingle, crédits)', () => {
    const paris = frameFor([[2.2, 48.8], [2.5, 48.9]], frame)!;
    expect(paris.lat).toBeLessThan(48.85);
    expect(paris.lat).toBeGreaterThan(48.8);
  });

  it('un seul point : on ne descend pas plus bas que demandé', () => {
    expect(frameFor([[2.35, 48.85]], frame, 14)).toMatchObject({ zoom: 14, lon: expect.closeTo(2.35, 5), lat: expect.closeTo(48.85, 5) });
    expect(frameFor([], frame)).toBeNull();
  });

  it('plusieurs points : tous dans l’image, même de part et d’autre de la ligne de changement de date', () => {
    const city = frameFor([[2.2, 48.8], [2.5, 48.9]], frame)!;
    expect(city.zoom).toBeGreaterThan(9);
    expect(city.zoom).toBeLessThan(12);
    const pacific = frameFor([[179, 0], [-179, 0]], frame)!;
    expect(Math.abs(Math.abs(pacific.lon) - 180)).toBeLessThan(0.01);
    expect(frameFor([[2.35, 48.85], [139.7, 35.7]], frame)!.zoom).toBeLessThan(3);
  });
});

describe('épingles', () => {
  const pin = (id: string, x: number, y: number, weight = 1): PlacedPin => ({ pin: { id, lon: 0, lat: 0, color: '#112233', weight, label: id }, x, y });

  it('regroupe celles qui se touchent, sous la plus importante', () => {
    const groups = groupPins([pin('a', 0, 0, 9), pin('b', 10, 0), pin('c', 300, 0)], 44, null, 70);
    expect(groups.map((group) => [group.lead.id, group.members.length])).toEqual([['a', 2], ['c', 1]]);
  });

  it('l’épingle choisie reste seule et visible, même au-delà de la limite', () => {
    const placed = [pin('a', 0, 0, 9), pin('b', 5, 0), pin('c', 300, 0)];
    expect(groupPins(placed, 44, 'b', 70).map((group) => group.lead.id)).toEqual(['a', 'b', 'c']);
    expect(groupPins(placed, 44, 'c', 1).map((group) => group.lead.id)).toEqual(['a', 'c']);
  });

  it('n’écrit que les noms qui ont la place', () => {
    // « Bordeaux » et « Mérignac » se marcheraient dessus ; « c » est loin.
    const groups = groupPins([pin('Bordeaux', 100, 100, 9), pin('Mérignac', 170, 100), pin('c', 100, 400)], 44, null, 70);
    expect([...pickLabels(groups, 10, null, 390).keys()]).toEqual(['Bordeaux', 'c']);
    expect([...pickLabels(groups, 10, 'Mérignac', 390).keys()]).toEqual(['Mérignac', 'c']);
  });

  it('la carte réserve la place des épingles visibles, à chaque distance', () => {
    const [far, near] = pinBlocks(10.5);
    expect([far.maxzoom, near.minzoom]).toEqual([10.5, 10.5]);
    expect(pinFeatures([{ id: 'x', lon: 1, lat: 2, color: '#000000', range: 'near' }]).features[0]).toMatchObject({ properties: { range: 'near' }, geometry: { coordinates: [1, 2] } });
  });
});

describe('traits et cercles', () => {
  it('un long trajet est une courbe, un trait court reste droit', () => {
    const long = linePoints({ id: 'l', points: [[2.35, 48.85], [139.7, 35.7]], color: '#000000', arc: true });
    expect(long.length).toBeGreaterThan(50);
    expect(linePoints({ id: 'l', points: [[2.35, 48.85], [2.36, 48.86]], color: '#000000' })).toHaveLength(2);
  });

  it('ne traverse pas toute la carte au changement de date', () => {
    const points = linePoints({ id: 'l', points: [[179, 0], [-179, 0]], color: '#000000' });
    expect(Math.abs(points[1][0] - points[0][0])).toBeCloseTo(2, 6);
  });

  it('un cercle garde la même distance dans toutes les directions', () => {
    for (const [lon, lat] of circleRing({ lon: 25.7, lat: 66.5, radiusKm: 15, color: '#000000' })) {
      expect(angleBetween({ lon: 25.7, lat: 66.5 }, { lon, lat }) * 111.195).toBeCloseTo(15, 1);
    }
  });
});
