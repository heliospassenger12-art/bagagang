import type { ReportedVehicle, VehicleFeed } from './gtfsRealtime';
import {
  advanceFleet, ageOf, decodeShape, destinationOf, freshnessOf, headingOf, kindsOf, linesAt, linesHere, locate, lookOf, mainWays, matchVehicle, measure, metresBetween,
  placeBetweenStops, placesNear, pointAt, progressOf, readable, readPlan, samePlace, section, speller, stopsAlong, stopsNear, stopsUntil, trackOf, tracksOf, type LiveFleet, type LonLat,
} from './liveTransit';

/** Un petit réseau : la ligne A va d'ouest en est sur 4 km, avec un arrêt tous les kilomètres. */
const KM = 1 / 111.32;
const at = (km: number, side = 0): LonLat => [km * KM, side * KM];
function encode(points: readonly LonLat[]): string {
  let out = '';
  let last = [0, 0];
  for (const [lon, lat] of points) {
    const now = [Math.round(lat * 1e5), Math.round(lon * 1e5)];
    for (let k = 0; k < 2; k++) {
      let value = now[k] - last[k];
      value = value < 0 ? ~(value << 1) : value << 1;
      while (value >= 32) {
        out += String.fromCharCode((32 | (value & 31)) + 63);
        value >>= 5;
      }
      out += String.fromCharCode(value + 63);
    }
    last = now;
  }
  return out;
}
const stop = (name: string, km: number): [string, number, number, string[]] => [name, 0, Math.round(km * KM * 1e5), [`${name}-aller`, `${name}-retour`]];
const plan = readPlan({
  version: 1, network: 'essai', date: '2026-12-26', until: '20270325',
  stops: [stop('Gare', 0), stop('Mairie', 1), stop('Port', 2), stop('Parc', 3), stop('Plage', 4)],
  lines: [
    {
      id: '59', name: 'A', title: 'Tram A', kind: 'tram', color: '#831F82', text: '#FFFFFF', trips: 90,
      ways: [
        { dir: 0, to: 'Plage', shape: encode([at(0), at(2), at(4)]), stops: [0, 1, 2, 3, 4] },
        { dir: 1, to: 'Gare', shape: encode([at(4), at(2), at(0)]), stops: [4, 3, 2, 1, 0] },
        { dir: 0, to: 'Port', shape: encode([at(0), at(2)]), stops: [0, 1, 2] },
      ],
    },
    { id: '7', name: '7', title: '', kind: 'fusée', color: 'rouge', text: null, trips: 1, ways: [{ dir: 0, to: 'Colline', shape: encode([at(0), at(0, 3)]), stops: [0] }] },
  ],
});
const [tram, bus] = plan.lines;

const report = (over: Partial<ReportedVehicle>): ReportedVehicle => ({
  id: 'T1', lat: 0, lon: 0, bearing: null, at: 1000, routeId: '59', tripId: 't', direction: 0, stopId: null, status: 'moving', label: null, ...over,
});
const placed = (km: number, over: Partial<ReportedVehicle> = {}) => report({ lon: at(km)[0], lat: at(km)[1], ...over });
const feed = (when: number, ...vehicles: ReportedVehicle[]): VehicleFeed => ({ at: when, vehicles });
const none: LiveFleet = new Map();

describe('une place, plusieurs arrêts', () => {
  const at100 = (name: string, metres: number, quay: string): [string, number, number, string[]] => [name, 0, Math.round((metres / 1000) * KM * 1e5), [quay]];
  const place = readPlan({
    version: 1, network: 'x', date: '', until: '',
    // Le même nom écrit de trois façons, puis un homonyme à l'autre bout de la ville.
    stops: [at100('Gambetta', 0, 'bus1'), at100('GAMBETTA', 60, 'bus2'), at100('Gambetta', 120, 'tram'), at100('Gambetta', 5000, 'loin'), at100('Mériadeck', 90, 'm')],
    lines: [
      { id: 'B', name: 'B', kind: 'tram', ways: [{ dir: 0, to: 'Z', shape: encode([at(0), at(6)]), stops: [2, 4] }] },
      { id: '1', name: '1', kind: 'bus', ways: [{ dir: 0, to: 'Z', shape: encode([at(0), at(6)]), stops: [0, 1, 3] }] },
    ],
  });

  it('réunit les arrêts du même nom tout proches, le tram avant le bus', () => {
    expect(samePlace(place, 0)).toEqual([0, 2, 1]);
    expect(samePlace(place, 2)).toEqual([2, 0, 1]);
    expect(samePlace(place, 3)).toEqual([3]);
    expect(samePlace(place, 4)).toEqual([4]);
  });
  it('ne propose chaque place qu’une fois, la plus proche d’abord', () => {
    expect(placesNear(place, at(0), 5, 1000).map(({ stop: { index } }) => index)).toEqual([0, 4]);
    expect(placesNear(place, at(0), 1, 1000)).toHaveLength(1);
    expect(placesNear(place, at(0), 5, 9000).map(({ stop: { index } }) => index)).toEqual([0, 4, 3]);
    expect(placesNear(place, at(0, 20), 5, 1000)).toEqual([]);
  });
});

describe('dessin du réseau', () => {
  it('ne garde que les chemins qui relient de nouveaux arrêts', () => {
    // Le retour et le service partiel passent par les mêmes arrêts que l'aller.
    expect(mainWays(tram).map((way) => way.id)).toEqual(['59/0']);
    expect(mainWays(tram)).toBe(mainWays(tram));
  });
  it('donne les genres présents et l’habit d’une ligne inconnue', () => {
    expect(kindsOf(plan)).toEqual(['tram', 'bus']);
    expect(lookOf(tram)).toMatchObject({ name: 'A', color: '#831F82' });
    expect(lookOf(null, 'S9')).toMatchObject({ name: 'S9', kind: 'bus' });
    expect(lookOf(null).name).toBe('?');
  });
  it('place le véhicule entre deux arrêts, jamais au-delà du prochain', () => {
    const progress = { way: tram.ways[0], stops: [], along: [0, 1000, 2000, 3000], next: 2, atStop: false };
    expect(placeBetweenStops(progress, 1500)).toBeCloseTo(1.5);
    expect(placeBetweenStops(progress, 2600)).toBeCloseTo(1.9);
    expect(placeBetweenStops(progress, 200)).toBeCloseTo(1.08);
    expect(placeBetweenStops({ ...progress, atStop: true }, 1980)).toBe(2);
    expect(placeBetweenStops({ ...progress, next: 0 }, 0)).toBe(0);
    expect(placeBetweenStops({ ...progress, next: -1 }, 3000)).toBe(3);
  });
});

describe('noms criés en capitales', () => {
  const spell = speller(['La Cité du Vin', 'Hôpital Pellegrin', 'Gare Saint-Jean', "Barrière d'Ornano", 'MECA (Paludate)', 'Buttinière', 'Bègles Plage']);
  it('reprend l’écriture des arrêts du même réseau', () => {
    expect(spell('LA CITE DU VIN')).toBe('La Cité du Vin');
    expect(spell('GARE ST-JEAN MECA')).toBe('Gare St-Jean MECA');
    expect(spell("BORDEAUX Barriere d'Ornano")).toBe("Bordeaux Barriere d'Ornano");
    expect(spell("RIVES D'ARCINS BEGLES")).toBe("Rives d'Arcins Bègles");
  });
  it('ne touche ni aux noms bien écrits, ni aux lettres de ligne', () => {
    expect(spell('Mérignac Aéroport')).toBe('Mérignac Aéroport');
    expect(spell('LA GARDETTE TRAM A')).toBe('La Gardette Tram A');
    expect(spell('')).toBe('');
  });
});

describe('plan du réseau', () => {
  it('lit les lignes, corrige une couleur ou un genre inconnu', () => {
    expect(plan.until).toBe('2027-03-25');
    expect(tram).toMatchObject({ id: '59', name: 'A', kind: 'tram', color: '#831F82', textColor: '#FFFFFF' });
    expect(bus).toMatchObject({ kind: 'bus', color: '#4A6572', textColor: '#FFFFFF' });
    expect(plan.stopByQuay.get('Port-retour')).toBe(2);
    expect(linesAt(plan, 0).map((line) => line.name)).toEqual(['A', '7']);
    expect(() => readPlan({ version: 2 })).toThrow('plan');
    expect(() => readPlan('<html>')).toThrow('plan');
  });

  it('garde un numéro lisible sur la couleur de la ligne', () => {
    expect(readable('#831F82', '#FFFFFF')).toBe('#FFFFFF');
    expect(readable('#FFE000', '#FFFFFF')).toBe('#17343D');
    expect(readable('#111111', '#000000')).toBe('#FFFFFF');
    // Blanc sur orange : choisi par le réseau, on le garde ; choisi par nous, on préfère ce qui se lit bien.
    expect(readable('#F29400', '#FFFFFF')).toBe('#FFFFFF');
    expect(readable('#F29400', '#FFFFFF', 3)).toBe('#17343D');
  });
});

describe('plan d’une ville sans véhicules', () => {
  const city = readPlan({
    version: 1, network: 'ville', date: '2026-12-26', until: '', source: '© OpenStreetMap contributors', licence: 'ODbL 1.0',
    stops: [stop('Gare', 0), stop('Mairie', 1), stop('Port', 2), ['Port', 0, Math.round(2.05 * KM * 1e5), []]],
    lines: [
      { id: 'A', name: 'A', title: '', kind: 'metro', color: null, text: null, ways: [{ dir: 0, to: 'Port', shape: encode([at(0), at(2)]), stops: [0, 1, 2] }] },
      { id: 'T6', name: 'T6', title: '', kind: 'tram', color: '#F191A3', text: null, ways: [{ dir: 0, to: 'Port', shape: encode([at(0, 1), at(2.05)]), stops: [3] }] },
      { id: 'F', name: '', title: 'Funiculaire de la Colline', kind: 'funicular', color: null, text: null, ways: [{ dir: 0, to: '', shape: encode([at(3), at(4)]), more: [encode([at(5), at(6)])], stops: [] }] },
      { id: 'C', name: '', title: '', kind: 'cable', color: null, text: null, ways: [{ dir: 0, to: '', shape: encode([at(3), at(4)]), stops: [] }] },
    ],
  });

  it('donne à une ligne sans couleur celle de son genre, avec un numéro lisible', () => {
    expect(new Set(city.lines.map(({ color }) => color)).size).toBe(4);
    for (const { color } of city.lines) expect(color).toMatch(/^#[0-9A-F]{6}$/);
    expect(city.lines.map(({ textColor }) => textColor)).toEqual(['#FFFFFF', '#17343D', '#FFFFFF', '#FFFFFF']);
    expect(kindsOf(city)).toEqual(['metro', 'tram', 'funicular', 'cable']);
  });

  it('dessine tous les morceaux d’un tracé troué, sans combler le trou', () => {
    const [way] = city.lines[2].ways;
    expect(tracksOf(way)).toHaveLength(2);
    expect(tracksOf(way)[0]).toBe(trackOf(way));
    expect(trackOf(way).along.at(-1)).toBeCloseTo(1000, -1);
    expect(tracksOf(city.lines[0].ways[0])).toHaveLength(1);
  });

  it('garde une ligne dont la source ne donne pas les arrêts', () => {
    expect(mainWays(city.lines[2])).toHaveLength(1);
    expect(mainWays(city.lines[3])).toHaveLength(1);
  });

  it('dit toutes les lignes d’une place, même à des quais différents', () => {
    expect(linesHere(city, 2).map(({ id }) => id)).toEqual(['A', 'T6']);
    expect(linesHere(city, 3).map(({ id }) => id)).toEqual(['A', 'T6']);
    expect(linesHere(city, 0).map(({ id }) => id)).toEqual(['A']);
  });
});

describe('tracés', () => {
  const track = measure([at(0), at(1), at(2)]);

  it('lit un tracé compact connu', () => {
    // Exemple de la documentation du format.
    expect(decodeShape('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
  });

  it('mesure, place et découpe', () => {
    expect(track.along[2]).toBeCloseTo(2000, 0);
    expect(locate(track, at(1.25, 0.05))).toMatchObject({ along: expect.closeTo(1250, 0), away: expect.closeTo(50, 0) });
    expect(metresBetween(pointAt(track, 500), at(0.5))).toBeLessThan(0.1);
    expect(section(track, 500, 1500)).toHaveLength(3);
    expect(headingOf(at(0), at(1))).toBeCloseTo(90);
    expect(headingOf(at(0, 1), at(0))).toBeCloseTo(180);
  });

  it('sur un aller-retour, garde le passage où l’on était', () => {
    const loop = measure([at(0), at(1), at(1, 0.01), at(0, 0.01)]);
    expect(locate(loop, at(0.4, 0.004), 300).along).toBeCloseTo(400, 0);
    expect(locate(loop, at(0.4, 0.004), 1700).along).toBeCloseTo(1610, 0);
  });

  it('place les arrêts d’une boucle dans l’ordre', () => {
    const file = {
      version: 1, network: 'x', date: '', until: '', stops: [stop('A', 0), stop('B', 1), stop('C', 2)],
      lines: [{ id: 'L', name: 'L', kind: 'bus', ways: [{ dir: 0, to: 'A', shape: encode([at(0), at(2), at(2, 0.01), at(0, 0.01)]), stops: [0, 1, 2, 1, 0] }] }],
    };
    const looped = readPlan(file);
    const along = stopsAlong(looped, looped.lines[0].ways[0]);
    expect(along.map((metres) => Math.round(metres / 500) * 500)).toEqual([0, 1000, 2000, 3000, 4000]);
  });
});

describe('véhicules suivis', () => {
  it('reconnaît le sens, l’arrêt visé et la destination', () => {
    expect(matchVehicle(plan, tram, placed(1.5))!.way.to).toBe('Plage');
    expect(matchVehicle(plan, tram, placed(1.5, { direction: 1 }))!.way.to).toBe('Gare');
    expect(matchVehicle(plan, tram, placed(1.5, { label: 'PORT' }))!.way.to).toBe('Port');
    expect(matchVehicle(plan, tram, placed(1.5, { label: 'PORT', stopId: 'Parc-aller' }))!.way.to).toBe('Plage');
    expect(matchVehicle(plan, tram, report({ lon: at(1, 0.4)[0], lat: at(1, 0.4)[1] }))).toBeNull();
  });

  it('avance le long du tracé, au rythme des positions reçues', () => {
    const first = advanceFleet(plan, none, feed(1010, placed(1)));
    expect(first.get('T1')).toMatchObject({ along: expect.closeTo(1000, 0), heading: expect.closeTo(90, 0), ms: 15000 });
    const second = advanceFleet(plan, first, feed(1030, placed(1.2, { at: 1020 })));
    const moved = second.get('T1')!;
    expect(moved.ms).toBe(20000);
    // Le chemin part de derrière l'ancienne position et finit à la nouvelle.
    expect(metresBetween(moved.path![0], at(0.82))).toBeLessThan(2);
    expect(metresBetween(moved.path!.at(-1)!, at(1.2))).toBeLessThan(2);
    // Rien de neuf : le même objet, le dessin ne recommence pas son mouvement.
    expect(advanceFleet(plan, second, feed(1045, placed(1.2, { at: 1020 }))).get('T1')).toBe(moved);
    const stopped = advanceFleet(plan, second, feed(1045, placed(1.2, { at: 1020, status: 'stopped' }))).get('T1')!;
    expect(stopped.path).toBe(moved.path);
    expect(stopped.report.status).toBe('stopped');
  });

  it('hors de son tracé ou ligne inconnue : montré où il est, sans rue inventée', () => {
    const fleet = advanceFleet(plan, none, feed(1010, report({ lon: at(1, 0.5)[0], lat: at(1, 0.5)[1], bearing: 12 }), placed(1, { id: 'X', routeId: '999' })));
    expect(fleet.get('T1')).toMatchObject({ way: null, path: null, heading: 12 });
    expect(fleet.get('X')).toMatchObject({ line: null, way: null, path: null });
    expect(progressOf(plan, fleet.get('X')!)).toBeNull();
  });

  it('pâlit avec l’âge puis disparaît', () => {
    expect(freshnessOf(20)).toBe(1);
    expect(freshnessOf(350)).toBeCloseTo(0.625);
    expect(freshnessOf(601)).toBeNull();
    expect(freshnessOf(null)).toBe(0.6);
    expect(ageOf(placed(1), 1030, 5)).toBe(35);
    expect(advanceFleet(plan, none, feed(2000, placed(1))).size).toBe(0);
  });
});

describe('arrêts devant le véhicule', () => {
  const follow = (over: Partial<ReportedVehicle>, km = 1.4) => progressOf(plan, advanceFleet(plan, none, feed(1010, placed(km, over))).get('T1')!)!;

  it('dit le prochain arrêt et combien il en reste', () => {
    const progress = follow({ stopId: 'Port-aller' });
    expect(progress.stops[progress.next].name).toBe('Port');
    expect(progress.along.map(Math.round)).toEqual([0, 1000, 2000, 3000, 4000].map((metres) => expect.closeTo(metres, -1)));
    expect(stopsUntil(progress, 4)).toBe(3);
    expect(stopsUntil(progress, 2)).toBe(1);
    expect(stopsUntil(progress, 0)).toBeNull();
    expect(progress.atStop).toBe(false);
    // À l'arrêt : celui où il est ne compte plus.
    expect(stopsUntil({ ...progress, atStop: true }, 2)).toBe(0);
    expect(stopsUntil({ ...progress, atStop: true }, 4)).toBe(2);
  });

  it('sans arrêt annoncé, prend le premier devant lui', () => {
    const progress = follow({});
    expect(progress.stops[progress.next].name).toBe('Port');
    expect(follow({ stopId: 'Mairie-aller', status: 'stopped' }, 1).atStop).toBe(true);
  });

  it('trouve les arrêts autour d’un point et la destination', () => {
    expect(stopsNear(plan, at(1.1), 2, 1500).map(({ stop: { name }, metres }) => [name, Math.round(metres / 100)])).toEqual([['Mairie', 1], ['Port', 9]]);
    const vehicle = advanceFleet(plan, none, feed(1010, placed(1))).get('T1')!;
    expect(destinationOf(plan, vehicle)).toBe('Plage');
    expect(destinationOf(plan, { ...vehicle, report: { ...vehicle.report, label: 'PLAGE' } })).toBe('Plage');
    expect(destinationOf(plan, { ...vehicle, report: { ...vehicle.report, label: 'DEPOT DU PORT' } })).toBe('Depot du Port');
    expect(trackOf(tram.ways[0])).toBe(trackOf(tram.ways[0]));
  });
});
