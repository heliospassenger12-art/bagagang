import { GLOBE_WORLD } from '@/data/globe/world';

import {
  angularDistance,
  buildGlobeLayer,
  cameraForPins,
  cameraToFit,
  clampCamera,
  clusterPins,
  decodeArcs,
  distanceRings,
  dragCamera,
  encodeGlobeNumber,
  FAMILY_OF_KIND,
  flyCamera,
  GLOBE_MAX_ZOOM,
  inGlobeZones,
  kmPerPixel,
  landPaths,
  linePaths,
  PLACE_FAMILIES,
  placePins,
  projectPoint,
  roundLength,
  routePath,
  unprojectPoint,
  zoomToFit,
  type GlobeCamera,
  type GlobeLayerData,
  type GlobePin,
  type GlobeViewport,
} from './globe';

const VIEW: GlobeViewport = { width: 400, height: 600, cx: 200, cy: 300, radius: 180 };
const PARIS = { lon: 2.35, lat: 48.86 };

/** Encode un arc comme `docs/globe/gen.py` : premier point entier, puis différences. */
function encodeArc(points: readonly (readonly [number, number])[], step: number): string {
  let text = '';
  let x = 0;
  let y = 0;
  for (const [lon, lat] of points) {
    const gx = Math.round(lon / step);
    const gy = Math.round(lat / step);
    text += encodeGlobeNumber(gx - x) + encodeGlobeNumber(gy - y);
    x = gx;
    y = gy;
  }
  return text;
}

/** Le point de l'écran est-il dans une des formes dessinées ? (règle pair-impair, comme `fillRule="evenodd"`) */
function covers(paths: readonly string[], x: number, y: number): boolean {
  return paths.some((path) => {
    let inside = false;
    for (const ring of path.split('M').filter(Boolean)) {
      const numbers = ring.match(/-?[\d.]+/g)?.map(Number) ?? [];
      for (let i = 0, j = numbers.length - 2; i < numbers.length; j = i, i += 2) {
        const [x1, y1, x2, y2] = [numbers[i] as number, numbers[i + 1] as number, numbers[j] as number, numbers[j + 1] as number];
        if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
      }
    }
    return inside;
  });
}

/** Un carré de 2° de côté autour du point (lon, lat), comme un petit pays. */
function squareLayer(lon: number, lat: number, colour = 2): GlobeLayerData {
  const ring: [number, number][] = [
    [lon - 1, lat - 1],
    [lon + 1, lat - 1],
    [lon + 1, lat + 1],
    [lon - 1, lat + 1],
    [lon - 1, lat - 1],
  ];
  return { step: 0.01, arcs: encodeArc(ring, 0.01), kinds: '0', shapes: [{ c: colour, polygons: [[[0]]] }] };
}

describe('fond de carte encodé', () => {
  it('décode ce que le générateur encode, nombres négatifs et grands écarts compris', () => {
    const points: [number, number][] = [
      [-179.99, -85.5],
      [0, 0],
      [12.34, 56.78],
      [12.35, 56.77],
      [179.5, 89.99],
    ];
    const [arc] = decodeArcs(encodeArc(points, 0.01), 0.01);
    expect(arc).toHaveLength(points.length * 2);
    points.forEach(([lon, lat], index) => {
      expect(arc?.[index * 2]).toBeCloseTo(lon, 6);
      expect(arc?.[index * 2 + 1]).toBeCloseTo(lat, 6);
    });
    expect(decodeArcs('', 0.01)).toEqual([]);
  });

  it('le vrai fond de carte se lit : des pays de toutes les couleurs, des latitudes plausibles', () => {
    for (const data of [GLOBE_WORLD.low, GLOBE_WORLD.high, GLOBE_WORLD.fine]) {
      const arcs = decodeArcs(data.arcs, data.step);
      expect(arcs.length).toBe(data.kinds.length);
      for (const arc of arcs) {
        expect(arc.length).toBeGreaterThanOrEqual(4);
        for (let i = 1; i < arc.length; i += 2) expect(Math.abs(arc[i] as number)).toBeLessThanOrEqual(90.001);
      }
    }
    const low = buildGlobeLayer(GLOBE_WORLD.low);
    expect(low.rings).toHaveLength(6);
    for (const rings of low.rings) expect(rings.length).toBeGreaterThan(0);
    expect(low.arcs.some((arc) => arc.border)).toBe(true);
    expect(low.arcs.some((arc) => !arc.border)).toBe(true);
    // La couche fine a plus de pays (Malte, Andorre…) et bien plus de points.
    expect(GLOBE_WORLD.high.shapes.length).toBeGreaterThan(GLOBE_WORLD.low.shapes.length);
  });

  it('la couche la plus fine ne couvre que ses zones, et connaît les petites îles', () => {
    expect(inGlobeZones(GLOBE_WORLD.fineZones, PARIS.lon, PARIS.lat)).toBe(true);
    // New York et Tokyo : hors zone, l'app y garde la couche d'avant.
    expect(inGlobeZones(GLOBE_WORLD.fineZones, -74, 40.7)).toBe(false);
    expect(inGlobeZones(GLOBE_WORLD.fineZones, 139.7, 35.7)).toBe(false);
    const fine = buildGlobeLayer(GLOBE_WORLD.fine);
    const high = buildGlobeLayer(GLOBE_WORLD.high);
    // Le point regardé (centre de l'écran) est-il sur une terre dessinée ?
    const land = (layer: typeof fine, lon: number, lat: number) => covers(landPaths(layer, { lon, lat, zoom: 1000 }, VIEW), VIEW.cx, VIEW.cy);
    // Hydra, Paxos et Venise : dans la mer avec les contours moyens, sur la terre avec les fins.
    for (const [lon, lat] of [
      [23.47, 37.33],
      [20.18, 39.2],
      [12.335, 45.437],
    ] as const) {
      expect(land(fine, lon, lat)).toBe(true);
      expect(land(high, lon, lat)).toBe(false);
    }
    // Rome est dans les terres : à 10 km à l'ouest du centre, toujours la terre ; à 40 km, la mer.
    expect(land(fine, 12.37, 41.9)).toBe(true);
    expect(land(fine, 12.0, 41.9)).toBe(false);
    // Santorin et Mykonos sont dans les deux.
    expect(land(fine, 25.43, 36.42)).toBe(true);
    expect(land(high, 25.37, 37.45)).toBe(true);
  });

  it('la France est bien là où on l’attend : Paris tombe sur une terre, le golfe de Gascogne non', () => {
    const layer = buildGlobeLayer(GLOBE_WORLD.low);
    // Vue de près, centrée sur le point : s'il est sur une terre, une forme couvre le centre de l'écran.
    const covered = (lon: number, lat: number) => covers(landPaths(layer, { lon, lat, zoom: 40 }, VIEW), VIEW.cx, VIEW.cy);
    expect(covered(PARIS.lon, PARIS.lat)).toBe(true);
    expect(covered(-30, 45)).toBe(false);
    // Golfe de Gascogne : la mer, alors que la côte est à l'écran.
    expect(covered(-3.5, 45.5)).toBe(false);
  });
});

describe('caméra', () => {
  const camera: GlobeCamera = { ...PARIS, zoom: 2 };

  it('le point regardé est au centre ; ce qui est derrière le globe a une profondeur négative', () => {
    const center = projectPoint(camera, VIEW, PARIS.lon, PARIS.lat);
    expect(center.x).toBeCloseTo(VIEW.cx, 6);
    expect(center.y).toBeCloseTo(VIEW.cy, 6);
    expect(center.depth).toBeCloseTo(1, 6);
    expect(projectPoint(camera, VIEW, PARIS.lon + 180, -PARIS.lat).depth).toBeCloseTo(-1, 6);
    // Sur l'équateur, 90° à l'est du point regardé : juste sur le bord droit du globe.
    const edge = projectPoint({ lon: 0, lat: 0, zoom: 1 }, VIEW, 90, 0);
    expect(edge.x).toBeCloseTo(VIEW.cx + VIEW.radius, 6);
    expect(edge.depth).toBeCloseTo(0, 6);
    // Le nord est en haut.
    expect(projectPoint(camera, VIEW, PARIS.lon, PARIS.lat + 5).y).toBeLessThan(VIEW.cy);
  });

  it('retrouve le point de la Terre sous le doigt, et rien à côté du globe', () => {
    for (const [lon, lat] of [
      [2.35, 48.86],
      [12.5, 41.9],
      [-9.14, 38.72],
      [24.94, 60.17],
    ] as const) {
      const at = projectPoint(camera, VIEW, lon, lat);
      const back = unprojectPoint(camera, VIEW, at.x, at.y);
      expect(back?.lon).toBeCloseTo(lon, 5);
      expect(back?.lat).toBeCloseTo(lat, 5);
    }
    expect(unprojectPoint({ lon: 0, lat: 0, zoom: 1 }, VIEW, 5, 5)).toBeNull();
  });

  it('la Terre suit le doigt : glisser vers la droite amène l’ouest, vers le bas amène le nord', () => {
    const moved = dragCamera(camera, VIEW, 50, 30);
    expect(moved.lon).toBeLessThan(camera.lon);
    expect(moved.lat).toBeGreaterThan(camera.lat);
    // Le point qui était sous le doigt y reste (à peu de chose près, au centre de l'écran).
    const before = unprojectPoint(camera, VIEW, VIEW.cx, VIEW.cy);
    const after = projectPoint(dragCamera(camera, VIEW, 10, 0), VIEW, before?.lon ?? 0, before?.lat ?? 0);
    expect(after.x - VIEW.cx).toBeCloseTo(10, 0);
    // On ne passe jamais par-dessus le pôle, et le zoom reste dans ses bornes.
    expect(dragCamera(camera, VIEW, 0, 100000).lat).toBe(85);
    expect(clampCamera({ lon: 190, lat: 0, zoom: 1e9 })).toEqual({ lon: -170, lat: 0, zoom: GLOBE_MAX_ZOOM });
  });

  it('vole d’une vue à l’autre par le plus court, en prenant de la hauteur sur un long trajet', () => {
    const from: GlobeCamera = { lon: 170, lat: 10, zoom: 8 };
    const to: GlobeCamera = { lon: -170, lat: 20, zoom: 8 };
    expect(flyCamera(from, to, 0)).toEqual(from);
    expect(flyCamera(from, to, 1)).toEqual(to);
    const middle = flyCamera(from, to, 0.5);
    // Par l'antiméridien (180°), pas en faisant le tour par Greenwich.
    expect(Math.abs(middle.lon)).toBeCloseTo(180, 5);
    expect(middle.zoom).toBeLessThan(8);
    // Un petit saut ne recule presque pas.
    const near = flyCamera({ lon: 2, lat: 48, zoom: 8 }, { lon: 2.2, lat: 48.1, zoom: 8 }, 0.5);
    expect(near.zoom).toBeGreaterThan(7.5);
  });

  it('choisit le zoom qui fait tenir une distance dans un nombre de pixels', () => {
    const zoom = zoomToFit(VIEW, 0.05, 120);
    const at = projectPoint({ lon: 10, lat: 0, zoom }, VIEW, 10.05, 0);
    expect(at.x - VIEW.cx).toBeCloseTo(120, 0);
    // 0,05° ≈ 5,6 km pour 120 pixels : environ 46 m par pixel.
    expect(kmPerPixel({ lon: 10, lat: 0, zoom }, VIEW) * 1000).toBeCloseTo(46.3, 0);
  });
});

describe('cercles de distance', () => {
  it('arrondit à une longueur ronde, jamais au-dessus', () => {
    expect([0.13, 0.2, 0.49, 0.5, 0.99, 1, 1.9, 2, 4.99, 7, 12, 250].map(roundLength)).toEqual([0.1, 0.2, 0.2, 0.5, 0.5, 1, 1, 2, 2, 5, 10, 200]);
    expect(roundLength(0)).toBe(0);
    expect(roundLength(Number.NaN)).toBe(0);
  });

  it('un cercle tous les kilomètres ronds, centré sur la ville, assez pour couvrir l’écran', () => {
    // 20 m par pixel : 95 pixels font 1,9 km, arrondi à 1 km, soit 50 pixels entre deux cercles.
    const zoom = 6371 / (VIEW.radius * 0.02);
    const camera: GlobeCamera = { ...PARIS, zoom };
    const rings = distanceRings(camera, VIEW, PARIS.lon, PARIS.lat);
    expect(rings?.stepKm).toBe(1);
    expect(rings?.stepPx).toBeCloseTo(50, 6);
    expect(rings?.x).toBeCloseTo(VIEW.cx, 6);
    expect(rings?.y).toBeCloseTo(VIEW.cy, 6);
    // Du centre de l'écran au coin : 361 pixels, soit 8 cercles.
    expect(rings?.count).toBe(8);
    // Un point à 1 km au nord tombe sur le premier cercle.
    const north = projectPoint(camera, VIEW, PARIS.lon, PARIS.lat + 1 / 111.19);
    expect(VIEW.cy - north.y).toBeCloseTo(50, 0);
    // Derrière le globe : pas de cercles.
    expect(distanceRings({ lon: 0, lat: 0, zoom: 1 }, VIEW, 180, 0)).toBeNull();
  });
});

describe('dessin des terres', () => {
  it('un pays face à nous donne un chemin fermé de sa couleur ; derrière le globe, rien', () => {
    const layer = buildGlobeLayer(squareLayer(10, 20, 3));
    const front = landPaths(layer, { lon: 10, lat: 20, zoom: 1 }, VIEW);
    expect(front.map((d) => d !== '')).toEqual([false, false, false, true, false, false]);
    expect(front[3]).toMatch(/^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+)+Z$/);
    // Le carré entoure le centre de l'écran.
    const numbers = (front[3] as string).match(/[\d.]+/g)?.map(Number) ?? [];
    const xs = numbers.filter((_, index) => index % 2 === 0);
    const ys = numbers.filter((_, index) => index % 2 === 1);
    expect(Math.min(...xs)).toBeLessThan(VIEW.cx);
    expect(Math.max(...xs)).toBeGreaterThan(VIEW.cx);
    expect(Math.min(...ys)).toBeLessThan(VIEW.cy);
    expect(Math.max(...ys)).toBeGreaterThan(VIEW.cy);
    expect(landPaths(layer, { lon: -170, lat: -20, zoom: 1 }, VIEW).every((d) => d === '')).toBe(true);
    expect(linePaths(layer, { lon: -170, lat: -20, zoom: 1 }, VIEW)).toEqual({ coast: '', border: '' });
  });

  it('un pays à cheval sur le bord du globe est rabattu sur ce bord (jamais dessiné dehors)', () => {
    const layer = buildGlobeLayer(squareLayer(90, 0));
    const [, , path] = landPaths(layer, { lon: 0, lat: 0, zoom: 1 }, VIEW);
    const numbers = (path as string).match(/[\d.]+/g)?.map(Number) ?? [];
    for (let i = 0; i < numbers.length; i += 2) {
      const distance = Math.hypot((numbers[i] as number) - VIEW.cx, (numbers[i + 1] as number) - VIEW.cy);
      expect(distance).toBeLessThanOrEqual(VIEW.radius + 0.2);
    }
    // La côte, elle, s'arrête au bord : rien n'est tracé pour la moitié cachée.
    expect(linePaths(layer, { lon: 0, lat: 0, zoom: 1 }, VIEW).coast).toMatch(/^M/);
  });

  it('de près, un pays hors de l’écran n’est pas dessiné du tout', () => {
    const layer = buildGlobeLayer(squareLayer(10, 20));
    expect(landPaths(layer, { lon: 30, lat: 20, zoom: 60 }, VIEW).every((d) => d === '')).toBe(true);
  });
});

describe('épingles', () => {
  const pin = (id: string, lon: number, lat: number, weight = 1): GlobePin => ({ id, lon, lat, weight });
  const camera: GlobeCamera = { lon: 5, lat: 46, zoom: 3 };

  it('ne garde que les épingles face à nous et dans l’écran', () => {
    const pins = [pin('paris', 2.35, 48.86), pin('tokyo', 139.7, 35.7), pin('rome', 12.5, 41.9), pin('sydney', 151.2, -33.9)];
    expect(placePins(pins, camera, VIEW).map((item) => item.pin.id)).toEqual(['paris', 'rome']);
    // De très près sur Paris, Rome sort de l'écran.
    expect(placePins(pins, { ...PARIS, zoom: 200 }, VIEW).map((item) => item.pin.id)).toEqual(['paris']);
  });

  it('regroupe ce qui se touche ; le plus lourd donne son nom, quel que soit l’ordre', () => {
    const pins = [pin('versailles', 2.12, 48.8, 2), pin('paris', 2.35, 48.86, 9), pin('rome', 12.5, 41.9, 5)];
    const clusters = clusterPins(placePins(pins, camera, VIEW), 30);
    expect(clusters.map((cluster) => [cluster.lead.id, cluster.members.length])).toEqual([
      ['paris', 2],
      ['rome', 1],
    ]);
    const reversed = clusterPins(placePins([...pins].reverse(), camera, VIEW), 30);
    expect(reversed.map((cluster) => cluster.lead.id)).toEqual(['paris', 'rome']);
    // De près, Paris et Versailles se séparent.
    expect(clusterPins(placePins(pins, { ...PARIS, zoom: 80 }, VIEW), 30)).toHaveLength(2);
  });

  it('toucher un groupe rapproche toujours, assez pour voir tous ses membres', () => {
    const paris = pin('paris', 2.35, 48.86, 9);
    const versailles = pin('versailles', 2.12, 48.8, 2);
    const next = cameraForPins([paris, versailles], paris, camera, VIEW);
    expect(next.zoom).toBeGreaterThanOrEqual(camera.zoom * 2);
    expect(next.lon).toBe(paris.lon);
    const seen = placePins([paris, versailles], next, VIEW, 0);
    expect(seen).toHaveLength(2);
    expect(clusterPins(seen, 30)).toHaveLength(2);
    expect(angularDistance(paris.lon, paris.lat, versailles.lon, versailles.lat)).toBeCloseTo(0.163, 2);
  });

  it('chaque genre de lieu a sa famille, et chaque famille sert', () => {
    const used = new Set(Object.values(FAMILY_OF_KIND));
    expect([...used].sort()).toEqual([...PLACE_FAMILIES].sort());
    expect(FAMILY_OF_KIND.themePark).toBe('fun');
    expect(FAMILY_OF_KIND.restaurant).toBe('food');
  });
});

describe('trajet', () => {
  const viewport = { width: 390, height: 400, cx: 195, cy: 200, radius: 160 };
  const lisbon = { lon: -9.14, lat: 38.72 };
  const porto = { lon: -8.61, lat: 41.15 };
  const helsinki = { lon: 24.94, lat: 60.17 };

  it('cadre toutes les étapes dans l\'écran', () => {
    const camera = cameraToFit([lisbon, porto, helsinki]);
    expect(camera).not.toBeNull();
    if (!camera) return;
    for (const stop of [lisbon, porto, helsinki]) {
      const point = projectPoint(camera, viewport, stop.lon, stop.lat);
      expect(point.depth).toBeGreaterThan(0);
      expect(point.x).toBeGreaterThan(40);
      expect(point.x).toBeLessThan(350);
      expect(point.y).toBeGreaterThan(40);
      expect(point.y).toBeLessThan(360);
    }
    expect(cameraToFit([])).toBeNull();
    expect(cameraToFit([lisbon])?.zoom).toBe(120);
  });

  it('trace la route entre les étapes, pas derrière le globe', () => {
    const camera = cameraToFit([lisbon, porto, helsinki]);
    if (!camera) throw new Error('caméra attendue');
    const path = routePath([lisbon, porto, helsinki], camera, viewport);
    expect(path.startsWith('M')).toBe(true);
    expect(path.split('L').length).toBeGreaterThan(20);
    expect(path.split('M')).toHaveLength(2);
    const start = projectPoint(camera, viewport, lisbon.lon, lisbon.lat);
    expect(path.startsWith(`M${start.x.toFixed(1)} ${start.y.toFixed(1)}`)).toBe(true);
    // Vu depuis l'autre côté de la Terre, rien n'est tracé.
    expect(routePath([lisbon, porto], { lon: 170, lat: -40, zoom: 1 }, viewport)).toBe('');
    expect(routePath([lisbon], camera, viewport)).toBe('');
  });
});
