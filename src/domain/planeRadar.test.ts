import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { kmBetween } from './journey';
import { spotAt, type JourneyPoint } from './journeyPath';
import {
  cellCenter,
  DELAY_MS,
  flightLeg,
  followPlanes,
  isQuiet,
  legProgress,
  nextCell,
  planeJourney,
  planePhase,
  planesInView,
  readFlightRoute,
  readPlaneNames,
  readPlanes,
  type PlaneBook,
  type RadarPlane,
} from './planeRadar';
import type { RadarView } from './radarView';
import { readWorldAirports } from './worldAirports';

const open = (file: string): unknown => JSON.parse(readFileSync(join(__dirname, '../../public/radar', file), 'utf8'));
const names = readPlaneNames(open('planes.json'))!;
const airports = readWorldAirports(open('airports.json'))!;

const T = Date.parse('2026-12-26T10:09:44.000Z');
/** Une vraie ligne du relevé (adsb.lol, ODbL) : un vol Luxair qui vient de décoller. */
const LUXAIR = { hex: '4d00dc', flight: 'LGL3783 ', r: 'LX-LEB', t: 'E295', alt_baro: 7775, gs: 273.1, track: 271.89, baro_rate: 3136, category: 'A3', lat: 49.60099, lon: 5.947018, seen_pos: 0.135 };
const one = (row: object, received = T, age?: number): RadarPlane | undefined => readPlanes({ ac: [{ ...LUXAIR, ...row }], age }, names, received)!.planes[0];

/** Le même avion, à un autre endroit et un autre moment. */
const at = (seconds: number, plus: Partial<RadarPlane> = {}): RadarPlane => ({ id: '4d00dc', callsign: 'LGL3783', airline: 'Luxair', model: 'Embraer E195-E2', lon: 5, lat: 49, metres: 10_000, speed: 230, climb: 0, heading: 90, at: T + seconds * 1000, ...plus });
/** Où il est après `seconds` de vol tout droit vers l'est. */
const east = (seconds: number, speed = 230) => 5 + (speed * seconds) / 111_195 / Math.cos((49 * Math.PI) / 180);
const none: PlaneBook = new Map();
const km = (a: { lon: number; lat: number }, b: { lon: number; lat: number }) => kmBetween({ latitude: a.lat, longitude: a.lon }, { latitude: b.lat, longitude: b.lon });
/** Vitesse dessinée sur chaque bout de chemin (m/s). */
const speeds = (track: readonly JourneyPoint[]) =>
  track.slice(1).flatMap((point, i) => (point[3] > track[i][3] ? [(km({ lon: point[0], lat: point[1] }, { lon: track[i][0], lat: track[i][1] }) * 1000) / ((point[3] - track[i][3]) / 1000)] : []));

describe('lire un relevé d’avions', () => {
  it('connaît les compagnies et les avions de ligne', () => {
    expect(names.airlines.size).toBeGreaterThan(900);
    expect([names.airlines.get('AFR'), names.airlines.get('LGL'), names.types.get('A20N')]).toEqual(['Air France', 'Luxair', 'Airbus A320neo']);
    for (const other of [null, 'texte', {}, { v: 2, airlines: { AFR: 'x' }, types: { A320: 'x' } }, { v: 1, airlines: {}, types: {} }]) expect(readPlaneNames(other)).toBeNull();
  });

  it('dit la compagnie, le modèle, la hauteur et la vitesse en unités de tous les jours', () => {
    const plane = one({})!;
    expect(plane).toMatchObject({ id: '4d00dc', callsign: 'LGL3783', airline: 'Luxair', model: 'Embraer E195-E2', heading: 271.89, at: T - 135 });
    expect([Math.round(plane.metres), Math.round(plane.speed * 3.6), Math.round(plane.climb)]).toEqual([2370, 506, 16]);
    expect(planePhase(plane)).toBe('climb');
    expect(planePhase(one({ baro_rate: -1200 })!)).toBe('descent');
    expect(planePhase(one({ baro_rate: 64 })!)).toBe('level');
  });

  it('ne garde que les avions de ligne en vol : ni privé, ni militaire, ni hélicoptère, ni avion qui demande la discrétion', () => {
    const refused: Record<string, object> = {
      immatriculation: { flight: 'FGKXY' },
      'sans nom': { flight: undefined },
      'compagnie inconnue': { flight: 'ZZZ12' },
      'jet privé': { t: 'GLF6' },
      hélicoptère: { t: 'EC35' },
      'modèle inconnu': { t: undefined },
      discrétion: { dbFlags: 8 },
      militaire: { dbFlags: 1 },
      'au sol': { alt_baro: 'ground' },
      'il roule': { gs: 22 },
      'vieille position': { seen_pos: 75 },
      'hors du monde': { lat: 91 },
      'sans position': { lat: undefined },
      'faux émetteur': { hex: '~4d00dc' },
    };
    for (const [why, row] of Object.entries(refused)) expect([why, one(row)]).toEqual([why, undefined]);
  });

  it('compte l’âge du relevé, écarte les doublons, et refuse ce qui n’est pas un relevé', () => {
    expect(one({}, T, 20_000)!.at).toBe(T - 20_135);
    expect(readPlanes({ ac: [LUXAIR, { ...LUXAIR, lat: 10 }, null, 'oups'], age: 20_000 }, names, T)).toMatchObject({ at: T - 20_000, planes: [{ id: '4d00dc' }] });
    for (const other of [null, 'texte', {}, { ac: 'oups' }]) expect(readPlanes(other, names, T)).toBeNull();
  });
});

describe('le mouvement', () => {
  it('à la première nouvelle, il avance tout de suite, à sa vitesse, jusqu’à la position reçue', () => {
    const { track } = followPlanes(none, [at(0)], T).get('4d00dc')!;
    expect(km(spotAt(track, T), { lon: east(-75), lat: 49 })).toBeLessThan(0.05);
    expect(speeds(track).map(Math.round)).toEqual([230]);
    expect(spotAt(track, T + DELAY_MS)).toMatchObject({ lon: 5, lat: 49, metres: 10_000 });
    expect(spotAt(track, T + 3_600_000)).toMatchObject({ lon: 5, lat: 49 });
  });

  it('puis il rejoue ses positions l’une après l’autre, sans saut ni arrêt, et jamais plus loin que la dernière', () => {
    let book = followPlanes(none, [at(0)], T);
    for (const minute of [1, 2, 3]) {
      const now = T + minute * 60_000 + 700;
      const seen = spotAt(book.get('4d00dc')!.near, now);
      book = followPlanes(book, [at(minute * 60, { lon: east(minute * 60) })], now);
      const { near, track } = book.get('4d00dc')!;
      expect(km(seen, spotAt(near, now))).toBeLessThan(0.02);
      expect(near.length).toBeLessThanOrEqual(3);
      expect(track).toHaveLength(minute + 2);
    }
    const { track, near } = book.get('4d00dc')!;
    for (const speed of speeds(track)) expect(Math.abs(speed - 230)).toBeLessThan(2);
    // À un instant donné, il est là où il était 75 secondes plus tôt.
    expect(km(spotAt(near, T + 200_000), { lon: east(125), lat: 49 })).toBeLessThan(0.05);
    expect(spotAt(near, T + 9_999_999).lon).toBeCloseTo(east(180), 4);
  });

  it('dans un virage, il suit une courbe', () => {
    const start = at(0, { heading: 90, speed: 130 });
    const end = at(60, { heading: 0, speed: 130, lon: 5.075, lat: 49.045 });
    const book = followPlanes(followPlanes(none, [start], T), [end], T + 60_000);
    const { track } = book.get('4d00dc')!;
    expect(track).toHaveLength(8);
    // Il passe à l'extérieur de la corde, sans changer brutalement de vitesse.
    const [lon, lat] = track[4];
    expect((lon - 5) / 0.075 - (lat - 49) / 0.045).toBeGreaterThan(0.2);
    for (const speed of speeds(track.slice(1))) expect(speed).toBeGreaterThan(90);
    for (const speed of speeds(track.slice(1))) expect(speed).toBeLessThan(170);
    // Les heures avancent toujours.
    track.slice(1).forEach((point, i) => expect(point[3]).toBeGreaterThan(track[i][3]));
  });

  it('un relevé manqué : il attend, puis repart de l’endroit où on le voit', () => {
    const book = followPlanes(none, [at(0)], T);
    const now = T + 110_000;
    const next = followPlanes(book, [at(108, { lon: east(108) })], now).get('4d00dc')!;
    expect(spotAt(next.near, now).lon).toBeCloseTo(5, 4);
    expect(spotAt(next.near, now + DELAY_MS).lon).toBeCloseTo(east(108), 4);
  });

  it('la même position redonnée ne change rien ; un avion absent finit son chemin puis disparaît', () => {
    const book = followPlanes(none, [at(0)], T);
    const same = followPlanes(book, [at(1)], T + 60_000);
    expect(same.get('4d00dc')).toBe(book.get('4d00dc'));
    expect(followPlanes(book, [], T + 60_000).size).toBe(1);
    expect(followPlanes(book, [], T + DELAY_MS + 46_000).size).toBe(0);
  });

  it('une position impossible n’est pas un voyage éclair : on repart de zéro', () => {
    const book = followPlanes(followPlanes(none, [at(0)], T), [at(60, { lon: 12 })], T + 60_000);
    expect(book.get('4d00dc')!.track).toHaveLength(2);
    expect(book.get('4d00dc')!.track[1][0]).toBe(12);
  });
});

describe('ce que l’on montre', () => {
  const view: RadarView = { lon: 5, lat: 49, zoom: 5.2, spanKm: 500, tall: 2 };
  const many = Array.from({ length: 400 }, (_, i) => at(0, { id: (0x400000 + i * 77).toString(16), lon: 2 + (i % 20) * 0.3, lat: 46 + Math.floor(i / 20) * 0.3 }));

  it('compte ceux de l’écran, et montre d’avance ceux d’à côté', () => {
    const book = followPlanes(none, [at(0), at(0, { id: 'aaaaaa', lon: 8.9 }), at(0, { id: 'bbbbbb', lon: 30 })], T);
    const { planes, count, more } = planesInView(book, view, T);
    expect(planes.map(({ plane }) => plane.id)).toEqual(['4d00dc', 'aaaaaa']);
    expect([count, more]).toEqual([1, false]);
    expect(planesInView(book, view, T + DELAY_MS + 46_000).planes).toEqual([]);
  });

  it('sans nouvelles, il attend à sa dernière position, et on le sait avant qu’il disparaisse', () => {
    const [silent] = [...followPlanes(none, [at(0)], T).values()];
    expect([0, DELAY_MS, DELAY_MS + 15_000, DELAY_MS + 25_000].map((later) => isQuiet(silent, T + later))).toEqual([false, false, false, true]);
  });

  it('trop nombreux, il en choisit toujours les mêmes', () => {
    const book = followPlanes(none, many, T);
    const first = planesInView(book, view, T, 100);
    const later = planesInView(followPlanes(book, [...many].reverse(), T), view, T + 5000, 100);
    expect([first.planes.length, first.count, first.more]).toEqual([100, 100, true]);
    const before = new Set(first.planes.map(({ plane }) => plane.id));
    expect(later.planes.filter(({ plane }) => before.has(plane.id)).length).toBeGreaterThan(95);
  });
});

describe('la case demandée', () => {
  it('ne dit que la région regardée', () => {
    expect(nextCell(null, { lon: 6.13, lat: 49.61 })).toEqual({ row: 25, column: 2 });
    expect(cellCenter({ row: 25, column: 2 })).toEqual({ lat: 50, lon: 6 });
    expect(nextCell(null, { lon: 0.4, lat: -0.2 })).toEqual({ row: 0, column: 0 });
  });

  it('ne change pas pour un petit geste au bord, et fait le tour de la Terre', () => {
    const cell = nextCell(null, { lon: 6, lat: 50 });
    expect(nextCell(cell, { lon: 7.9, lat: 51.3 })).toBe(cell);
    expect(nextCell(cell, { lon: 8.5, lat: 50 })).toEqual({ row: 25, column: 3 });
    expect(nextCell(null, { lon: 179.9, lat: 0 })).toEqual({ row: 0, column: -60 });
    expect(nextCell({ row: 0, column: -60 }, { lon: 178.8, lat: 0 })).toEqual({ row: 0, column: -60 });
    expect(nextCell(null, { lon: 0, lat: 89 }).row).toBe(42);
  });
});

describe('le trajet habituel d’un numéro de vol', () => {
  const plane = one({})!;

  it('ne l’écrit que si la position colle', () => {
    expect(flightLeg(['ELLX', 'LFPG'], airports, plane)).toMatchObject({ from: { code: 'LUX' }, to: { code: 'CDG' } });
    // Vers New York, il pourrait passer là ; vers Tokyo, non.
    expect(flightLeg(['ELLX', 'KJFK'], airports, plane)?.to.code).toBe('JFK');
    expect(flightLeg(['LEMD', 'EGLL'], airports, plane)).toBeNull();
    expect(flightLeg(['ELLX', 'ZZZZ'], airports, plane)).toBeNull();
    expect(flightLeg([], airports, plane)).toBeNull();
  });

  it('en pleine route, un avion qui tourne le dos à l’arrivée ne va pas là', () => {
    const cruising = at(0, { lon: 5, lat: 47, heading: 170 });
    expect(flightLeg(['EGLL', 'LIRF'], airports, cruising)?.to.code).toBe('FCO');
    expect(flightLeg(['LIRF', 'EGLL'], airports, cruising)).toBeNull();
  });

  it('avec une escale, trouve l’étape en cours', () => {
    const codes = ['EGLL', 'LFMN', 'LIRF'];
    expect(flightLeg(codes, airports, at(0, { lon: 5, lat: 47, heading: 160 }))?.to.code).toBe('NCE');
    expect(flightLeg(codes, airports, at(0, { lon: 9.9, lat: 42.8, heading: 120 }))).toMatchObject({ from: { code: 'NCE' }, to: { code: 'FCO' } });
  });

  it('lit la fiche du vol, ou rien', () => {
    expect(readFlightRoute({ callsign: 'AFR650', airport_codes: 'LFPG-TFFR' })).toEqual(['LFPG', 'TFFR']);
    for (const other of [null, {}, { airport_codes: 'unknown' }, { airport_codes: 'LFPG' }, { airport_codes: 12 }]) expect(readFlightRoute(other)).toEqual([]);
  });
});

describe('le voyage de l’avion touché', () => {
  const leg = flightLeg(['ELLX', 'LFMN'], airports, at(0, { lon: 6.3, lat: 48.2, heading: 175 }))!;
  const cruising = followPlanes(none, [at(0, { lon: 6.3, lat: 48.2, heading: 175 })], T).get('4d00dc')!;

  it('va d’un aéroport à l’autre, en passant par ses positions reçues, mais attend à la dernière', () => {
    const path = planeJourney(cruising, leg);
    expect([path[0].slice(0, 3), path[path.length - 1].slice(0, 3)]).toEqual([[leg.from.longitude, leg.from.latitude, 0], [leg.to.longitude, leg.to.latitude, 0]]);
    for (const point of cruising.track) expect(path).toContain(point);
    path.slice(1).forEach((point, i) => expect(point[3]).toBeGreaterThanOrEqual(path[i][3]));
    expect(spotAt(path, T + 3_600_000)).toMatchObject({ lon: 6.3, lat: 48.2, metres: 10_000 });
    expect(planeJourney(cruising, null)).toBe(cruising.track);
  });

  it('aux heures prévues (pour la météo), il continue jusqu’à l’arrivée', () => {
    const path = planeJourney(cruising, leg, true);
    const end = path[path.length - 1][3];
    // Il reste environ 505 km, à 830 km/h.
    expect((end - T) / 60_000).toBeGreaterThan(35);
    expect((end - T) / 60_000).toBeLessThan(42);
  });

  it('monte et descend sans marche', () => {
    const climbing = followPlanes(none, [at(0, { lon: 6.2, lat: 49.3, metres: 3000, climb: 12, heading: 175 })], T).get('4d00dc')!;
    for (const path of [planeJourney(climbing, leg), planeJourney(cruising, leg)]) {
      path.slice(1).forEach((point, i) => {
        const far = km({ lon: point[0], lat: point[1] }, { lon: path[i][0], lat: path[i][1] });
        expect(Math.abs(point[2] - path[i][2])).toBeLessThanOrEqual(Math.max(60, far * 160));
      });
    }
    expect(Math.max(...planeJourney(climbing, leg).map((point) => point[2]))).toBeGreaterThan(7000);
  });

  it('dit le chemin fait et ce qu’il reste', () => {
    const { share, left } = legProgress(leg, { lon: 6.3, lat: 48.2 });
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.3);
    expect(Math.round(left / 10) * 10).toBe(510);
  });
});
