import type { ReportedVehicle, VehicleFeed } from './gtfsRealtime';
import {
  advanceFleet, ageOf, branchesOf, decodeShape, destinationOf, freshnessOf, headingFrom, headingOf, headingTo, isPlanOver, kindsOf, linesAt, linesHere, locate, lookOf, mainWays, matchVehicle, measure, metresBetween,
  placeBetweenStops, placesNear, pointAt, progressOf, readable, readPlan, samePlace, section, speller, stopsAlong, stopsNear, stopsUntil, trackOf, tracksOf, tripEnds, withLine, type LiveFleet, type LonLat, type TripEnds,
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

  it('dit quand le réseau est passé à un autre plan', () => {
    expect(isPlanOver(plan, '2027-03-25')).toBe(false);
    expect(isPlanOver(plan, '2027-03-26')).toBe(true);
    // OpenStreetMap ne donne pas de date de fin.
    expect(isPlanOver({ ...plan, until: null }, '2040-01-01')).toBe(false);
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
    expect(branchesOf(city.lines[3])).toHaveLength(1);
  });

  it('ne propose pas une direction dont la source ne donne pas les arrêts, sauf s’il n’y en a pas d’autre', () => {
    const [metro] = city.lines;
    const bare = { ...metro.ways[0], id: 'A/1', stops: [] };
    const line = { ...metro, ways: [bare, metro.ways[0]] };
    expect(mainWays(line)).toHaveLength(2);
    expect(branchesOf(line)).toEqual([metro.ways[0]]);
    expect(branchesOf({ ...metro, ways: [bare, { ...bare, id: 'A/2' }] })).toEqual([bare]);
  });

  it('ne propose qu’une fois l’aller, le retour et le direct', () => {
    const [metro] = city.lines;
    const way = (id: string, stops: number[]) => ({ ...metro.ways[0], id, stops });
    const line = { ...metro, ways: [way('A/0', [0, 1, 2, 3, 4]), way('A/1', [4, 3, 1, 0]), way('A/2', [0, 2, 4]), way('A/3', [2, 3, 5])] };
    expect(mainWays(line).map(({ id }) => id)).toEqual(['A/0', 'A/1', 'A/2', 'A/3']);
    expect(branchesOf(line).map(({ id }) => id)).toEqual(['A/0', 'A/3']);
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

  it('écarte une position datée d’un avenir lointain', () => {
    expect(advanceFleet(plan, none, feed(1010, placed(1, { at: 1100 }))).size).toBe(1);
    expect(advanceFleet(plan, none, feed(1010, placed(1, { at: 90_000_000 }))).size).toBe(0);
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

describe('un réseau qui en dit moins : ni l’heure, ni le sens, ni la destination', () => {
  const silent = { at: null, direction: null };
  const turn = (before: LiveFleet, when: number, km: number, over: Partial<ReportedVehicle> = {}, ends?: TripEnds) =>
    advanceFleet(plan, before, feed(when, placed(km, { ...silent, ...over })), ends);

  it('trouve le sens d’après l’endroit où le véhicule regarde', () => {
    expect(matchVehicle(plan, tram, placed(2.5, { ...silent, bearing: 92 }))!.way.to).toBe('Plage');
    expect(matchVehicle(plan, tram, placed(2.5, { ...silent, bearing: 268 }))!.way.to).toBe('Gare');
    // Il a fait demi-tour au terminus : on ne garde pas l'ancien chemin.
    const going = turn(none, 1000, 3.98, { bearing: 90 });
    const back = turn(going, 1015, 3.9, { bearing: 271 }).get('T1')!;
    expect([going.get('T1')!.way!.to, back.way!.to]).toEqual(['Plage', 'Gare']);
  });

  it('ne choisit pas entre deux destinations possibles', () => {
    const before = turn(none, 1000, 1.5, { bearing: 90 }).get('T1')!;
    expect(before.sure).toBe(false);
    expect(destinationOf(plan, before)).toBeNull();
    // Passé l'endroit où la ligne se sépare, il n'en reste qu'une.
    expect(destinationOf(plan, turn(none, 1000, 2.5, { bearing: 90 }).get('T1')!)).toBe('Plage');
  });

  it('dit où va la course quand un autre fichier le donne', () => {
    const ends = tripEnds(plan, new Map([['t', { quay: 'Port-aller', at: 1500 }], ['autre', { quay: 'inconnu', at: 1500 }]]));
    expect([...ends]).toEqual([['t', { stop: 2, at: 1500 }]]);
    const first = turn(none, 1000, 1.5, { bearing: 90 });
    const known = turn(first, 1000, 1.5, { bearing: 90 }, ends).get('T1')!;
    expect([known.sure, destinationOf(plan, known), known.way!.to]).toEqual([true, 'Port', 'Port']);
    // Rien n'a changé depuis : le même objet.
    expect(turn(new Map([['T1', known]]), 1015, 1.5, { bearing: 90 }, ends).get('T1')).toBe(known);
    // Un bout de course absent de cette ligne : son nom, sans l'inventer sur le trajet.
    expect(destinationOf(plan, turn(none, 1000, 1.5, {}, new Map([['t', { stop: 3, at: null }]])).get('T1')!)).toBe('Parc');
    expect([headingTo(plan, tram, 2), headingTo(plan, tram, 3), headingTo(plan, null, 0)]).toEqual(['Port', 'Parc', 'Gare']);
  });

  it('ne croit pas un bout de course qui contredit son sens', () => {
    // Le réseau ne cite que l'arrêt de départ d'une course vers la plage : elle ne finit pas à la gare.
    const wrong = turn(none, 1000, 2.5, { direction: 0 }, new Map([['t', { stop: 0, at: null }]])).get('T1')!;
    expect([wrong.end, wrong.way!.to, destinationOf(plan, wrong)]).toEqual([null, 'Plage', 'Plage']);
    expect(turn(none, 1000, 1.5, { direction: 0 }, new Map([['t', { stop: 2, at: null }]])).get('T1')!.way!.to).toBe('Port');
  });

  it('ne prend pas pour une arrivée le départ d’une course qui n’a cité que lui', () => {
    // Deux chemins du même sens se touchent à la gare : l'un en part, l'autre y finit (Saint-Pierre de La Réunion, ligne 4).
    const touching = readPlan({
      version: 1, network: 'x', date: '', until: '',
      stops: [stop('Gare', 0), stop('Parc', 3), stop('Port', -2)],
      lines: [{
        id: '59', name: '4', kind: 'bus',
        ways: [{ dir: 0, to: 'Parc', shape: encode([at(0), at(3)]), stops: [0, 1] }, { dir: 0, to: 'Gare', shape: encode([at(-2), at(0)]), stops: [2, 0] }],
      }],
    });
    const waiting = (end: { alone?: boolean }) => advanceFleet(touching, none, feed(1000, placed(-0.03)), new Map([['t', { stop: 0, at: 1100, ...end }]])).get('T1')!;
    expect([waiting({ alone: true }).end, destinationOf(touching, waiting({ alone: true }))]).toEqual([null, null]);
    // D'autres arrêts cités avant elle : la course finit bien à la gare.
    expect(destinationOf(touching, waiting({}))).toBe('Gare');
    // Cité seul, mais aucun chemin n'en repart dans ce sens : c'est bien l'arrivée.
    expect(advanceFleet(touching, none, feed(1000, placed(2.5)), new Map([['t', { stop: 1, at: 1100, alone: true }]])).get('T1')!.end).toBe(1);
  });

  it('laisse le véhicule là où il dit être quand les rues de son trajet ne sont pas publiées', () => {
    const way = { dir: 0, to: 'Parc', shape: encode([at(0), at(3)]), stops: [0, 1] };
    const seen = (more: object) => {
      const drawn = readPlan({ version: 1, network: 'x', date: '', until: '', stops: [stop('Gare', 0), stop('Parc', 3)], lines: [{ id: '59', name: '4', kind: 'bus', ways: [{ ...way, ...more }] }] });
      return advanceFleet(drawn, none, feed(1000, placed(1, { lat: at(1, 0.1)[1], bearing: 45 }))).get('T1')!;
    };
    expect([seen({ straight: 1 }).way?.to, seen({ straight: 1 }).path, seen({ straight: 1 }).heading]).toEqual(['Parc', null, 45]);
    // Un vrai tracé : on l'y recale, de 100 m.
    expect([seen({}).path!.length > 1, Math.round(seen({}).heading!)]).toEqual([true, 90]);
  });

  it('dit où va un départ, ou qu’il hésite, ou que l’on descend', () => {
    const from = (quay: string, direction: number | null, end: string | null = null) => headingFrom(plan, tram, { quay, direction, end });
    expect([from('Gare-aller', 0, 'Port-aller'), from('Parc-aller', 0), from('Port-aller', 0), from('Plage-retour', 1)]).toEqual(['Port', 'Plage', 'Plage', 'Gare']);
    // Deux branches ; sens inconnu ; ligne inconnue.
    expect([from('Gare-aller', 0), from('Gare-aller', null), headingFrom(plan, null, { quay: 'Gare-aller', direction: 0 })]).toEqual(['', '', '']);
    expect(from('Plage-aller', 0)).toBeNull();
  });

  it('ne montre pas un véhicule sans ligne ni course', () => {
    expect(advanceFleet(plan, none, feed(1000, placed(1, { routeId: null, tripId: null }))).size).toBe(0);
    expect(advanceFleet(plan, none, feed(1000, placed(1, { routeId: null }))).size).toBe(1);
  });

  it('réécrit les arrêts d’un réseau tout en capitales', () => {
    const { stops } = readPlan({ version: 1, network: 'x', date: '', until: '', stops: [stop('GARE SNCF', 0), stop('PLACE DE LA LIBERTE', 1)], lines: [] });
    expect(stops.map(({ name }) => name)).toEqual(['Gare SNCF', 'Place de la Liberte']);
  });

  it('ne prend pas un véhicule rentré au dépôt pour un véhicule en route', () => {
    const over = (at: number | null) => new Map([['t', { stop: 4, at }]]);
    const parked = (when: number, ends?: TripEnds, before = none) => turn(before, when, 4, {}, ends).get('T1')!.parked;
    // Course finie depuis plus de cinq minutes, ou absente de celles du jour.
    expect([parked(1000, over(600)), parked(1000, new Map())]).toEqual([true, true]);
    // Elle finit à peine, elle roule encore, son heure n'est pas dite, ou l'on ne sait rien des courses.
    expect([parked(1000, over(800)), parked(1000, over(2000)), parked(1000, over(null)), parked(1000)]).toEqual([false, false, false, false]);
    // En retard, mais il bouge : il est bien en route.
    const late = turn(turn(none, 1000, 3, {}, over(600)), 1015, 3.2, {}, over(600)).get('T1')!;
    expect([late.parked, ageOf(late.report, 1015)]).toEqual([false, 0]);
    // Un réseau qui date ses positions n'a pas besoin de cette règle.
    expect(advanceFleet(plan, none, feed(1010, placed(4)), over(1)).get('T1')!.parked).toBe(false);
  });

  it('date une position du moment où le véhicule a bougé, jamais avant de l’avoir vu bouger', () => {
    const first = turn(none, 1000, 1);
    expect(ageOf(first.get('T1')!.report, 1000)).toBeNull();
    const still = turn(first, 1015, 1);
    expect(still.get('T1')).toBe(first.get('T1'));
    const moved = turn(still, 1030, 1.2);
    expect(ageOf(moved.get('T1')!.report, 1030)).toBe(0);
    const waits = turn(moved, 1090, 1.2);
    expect(waits.get('T1')).toBe(moved.get('T1'));
    expect(ageOf(waits.get('T1')!.report, 1090)).toBe(60);
    // Immobile depuis plus de dix minutes : on ne sait plus de quand elle date.
    expect(ageOf(turn(waits, 1631, 1.2).get('T1')!.report, 1631)).toBeNull();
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
    const vehicle = advanceFleet(plan, none, feed(1010, placed(3))).get('T1')!;
    expect(destinationOf(plan, vehicle)).toBe('Plage');
    expect(destinationOf(plan, { ...vehicle, report: { ...vehicle.report, label: 'PLAGE' } })).toBe('Plage');
    expect(destinationOf(plan, { ...vehicle, report: { ...vehicle.report, label: 'DEPOT DU PORT' } })).toBe('Depot du Port');
    expect(trackOf(tram.ways[0])).toBe(trackOf(tram.ways[0]));
  });
});

it('retrouve la ligne d’un véhicule dont le réseau ne dit que la course (Bourg-en-Bresse)', () => {
  const raw = { version: 1, network: 'essai', date: '2026-12-26', stops: [['Gare', 0, 0, ['g']]], lines: [{ id: '3', name: '3', title: '', kind: 'bus', ways: [], runs: ['63992'] }] };
  const known = readPlan(raw);
  expect(withLine(known, { routeId: null, tripId: '63992' }).routeId).toBe('3');
  expect(withLine(known, { routeId: '49877', tripId: '63992' }).routeId).toBe('3');
  // Une course inconnue reste sans ligne, et une ligne que le plan connaît passe avant la course.
  expect(withLine(known, { routeId: null, tripId: '1' }).routeId).toBeNull();
  expect(withLine(known, { routeId: '7', tripId: '1' }).routeId).toBe('7');
  expect(withLine(plan, { routeId: null, tripId: '63992' }).routeId).toBeNull();
});

it('un plan qui ne garde que la ville : les cars de la région ne sont pas montrés, les noms restent écrits comme sur place', () => {
  const way = (to: string) => [{ dir: 0, to, shape: encode([at(0), at(4)]), stops: [0, 1] }];
  const raw = { version: 1, network: 'x', date: '', until: '', stops: [stop('Gare', 0), stop('Plage', 4)], lines: [{ id: '59', name: '5', title: 'Petřín LD', kind: 'tram', ways: way('Ústřední dílny DP') }] };
  const city = readPlan({ ...raw, partial: 1 });
  const seen = (one: ReturnType<typeof readPlan>) => [...advanceFleet(one, none, feed(1000, placed(1), placed(1, { id: 'car', routeId: '350' }))).keys()];
  expect(seen(city)).toEqual(['T1']);
  expect(seen(readPlan(raw))).toEqual(['T1', 'car']);
  expect([city.lines[0].title, city.lines[0].ways[0].to]).toEqual(['Petřín LD', 'Ústřední dílny DP']);
  // Des destinations criées se récrivent quand même.
  expect(readPlan({ ...raw, partial: 1, lines: [{ ...raw.lines[0], ways: way('NOVA GARE') }] }).lines[0].ways[0].to).toBe('Nova Gare');
});
