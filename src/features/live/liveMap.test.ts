import type { ReportedVehicle } from '@/domain/gtfsRealtime';
import { advanceFleet, readPlan, type LiveFleet, type LonLat } from '@/domain/liveTransit';

import { cellOf, departures, drawnLines, drawnStops, earthVehicle, linePoints, lineTraffic, nearestVehicle, shownVehicles, touchedLine, vehicleOfTrip } from './liveMap';

/** Un degré de longitude à l'équateur : les distances du test se lisent en kilomètres. */
const KM = 1 / 111.32;
const at = (km: number): LonLat => [km * KM, 0];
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
const stop = (name: string, km: number, quay: string): [string, number, number, string[]] => [name, 0, Math.round(km * KM * 1e5), [quay]];

const plan = readPlan({
  version: 1, network: 'essai', date: '', until: '',
  stops: [stop('Gare', 0, 'g'), stop('Port', 1, 'p'), stop('Plage', 2, 'l'), stop('Port', 1.05, 'pb'), stop('Colline', 9, 'c')],
  lines: [
    { id: 'A', name: 'A', kind: 'tram', color: '#831F82', text: '#FFFFFF', ways: [{ dir: 0, to: 'Plage', shape: encode([at(0), at(2)]), stops: [0, 1, 2] }, { dir: 1, to: 'Gare', shape: encode([at(2), at(0)]), stops: [2, 1, 0] }] },
    { id: '7', name: '7', kind: 'bus', color: '#00B1EB', text: '#FFFFFF', ways: [{ dir: 0, to: 'Colline', shape: encode([at(1.05), at(9)]), stops: [3, 4] }] },
  ],
});
const [tram, bus] = plan.lines;
/** Une autre ville, sans véhicules : un bateau dont la source donne deux morceaux et aucun arrêt. */
const city = readPlan({
  version: 1, network: 'ville', date: '2026-12-26', until: '',
  stops: [stop('Gare', 0, ''), stop('Plage', 2, '')],
  lines: [
    { id: 'T1', name: 'T1', kind: 'tram', color: '#831F82', text: null, ways: [{ dir: 0, to: 'Plage', shape: encode([at(0), at(2)]), stops: [0, 1] }] },
    { id: 'F', name: '', title: 'Navette', kind: 'boat', color: null, text: null, ways: [{ dir: 0, to: '', shape: encode([at(5), at(6)]), more: [encode([at(8), at(9)])], stops: [] }] },
    { id: 'M', name: 'M', kind: 'metro', color: null, text: null, ways: [{ dir: 0, to: 'Plage', shape: encode([at(0), at(2)]), stops: [0, 1] }] },
  ],
});
const seen = (id: string, km: number, over: Partial<ReportedVehicle> = {}): ReportedVehicle => ({
  id, lat: 0, lon: at(km)[0], bearing: null, at: 1000, routeId: 'A', tripId: `t-${id}`, direction: 0, stopId: null, status: 'moving', label: null, ...over,
});
const fleet: LiveFleet = advanceFleet(plan, new Map(), {
  at: 1010,
  vehicles: [seen('t1', 0.5), seen('t2', 1.5, { direction: 1 }), seen('t3', 0.2), seen('b1', 4, { routeId: '7' }), seen('x', 3, { routeId: '99' })],
});
const clock = { at: 1010, since: 0 };
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id).sort();

describe('véhicules montrés', () => {
  it('trie par genre ou par ligne, et garde toujours celui qu’on a choisi', () => {
    expect(ids(shownVehicles(fleet, 'all', null, null, clock))).toEqual(['b1', 't1', 't2', 't3', 'x']);
    expect(ids(shownVehicles(fleet, 'tram', null, null, clock))).toEqual(['t1', 't2', 't3']);
    expect(ids(shownVehicles(fleet, 'tram', null, 'b1', clock))).toEqual(['b1', 't1', 't2', 't3']);
    expect(ids(shownVehicles(fleet, 'all', bus, null, clock))).toEqual(['b1']);
  });

  it('trouve le véhicule le plus proche, du genre choisi', () => {
    const near = (filter: 'all' | 'tram', km: number) => nearestVehicle(shownVehicles(fleet, filter, null, null, clock), at(km));
    expect(near('all', 3.9)?.vehicle.id).toBe('b1');
    expect(near('all', 3.9)?.metres).toBeCloseTo(100, -1);
    expect(near('tram', 3.9)?.vehicle.id).toBe('t2');
    expect(nearestVehicle([], at(0))).toBeNull();
  });

  it('ne montre plus une position de plus de dix minutes', () => {
    expect(shownVehicles(fleet, 'all', null, null, { at: 1010, since: 700 })).toEqual([]);
  });

  it('donne à la carte la vraie position, la couleur de la ligne et l’âge', () => {
    const shown = earthVehicle(plan, fleet.get('t1')!, { at: 1010, since: 30 }, (age) => ({ text: `${age} s`, live: true }));
    expect(shown).toMatchObject({ id: 't1', kind: 'tram', line: 'A', color: '#831F82', label: 'Plage', note: '40 s', live: true, freshness: 1 });
    expect(shown.lon).toBeCloseTo(at(0.5)[0], 5);
    // Ligne inconnue du plan : son numéro quand même, sans destination inventée.
    expect(earthVehicle(plan, fleet.get('x')!, clock, () => ({ text: '', live: false }))).toMatchObject({ line: '99', label: '' });
  });
});

describe('dessin des lignes et des arrêts', () => {
  it('sans choix : les trams ; avec un choix : cette ligne, en lumière', () => {
    expect(drawnLines(plan, 'all', null, false).map(({ id, glow }) => [id, glow])).toEqual([['A/0', false]]);
    expect(drawnLines(plan, 'all', null, true)[0].glow).toBe(true);
    expect(drawnLines(plan, 'bus', null, false)).toEqual([]);
    expect(drawnLines(plan, 'all', { line: bus, way: bus.ways[0] }, false)).toEqual([expect.objectContaining({ id: '7/0', color: '#00B1EB', glow: true })]);
  });

  it('plan des lignes : la ligne choisie par-dessus, les autres en traits fins', () => {
    const all = drawnLines(city, 'all', null, false, true);
    expect(all.map(({ id }) => id)).toEqual(['T1/0', 'F/0', 'F/0+1', 'M/0']);
    const chosen = drawnLines(city, 'all', { line: city.lines[0], way: null }, false, true);
    expect(chosen.map(({ id }) => id)).toEqual(['F/0', 'F/0+1', 'M/0', 'T1/0']);
    expect(chosen[3]).toMatchObject({ glow: true });
    expect(chosen[0].width).toBeLessThan(all[1].width!);
    expect(all[1].width).toBeLessThan(chosen[3].width!);
    // « En direct », les autres lignes s'effacent.
    expect(drawnLines(city, 'all', { line: city.lines[0], way: null }, false).map(({ id }) => id)).toEqual(['T1/0']);
  });

  it('cadre une ligne sur ses arrêts, ou sur son tracé quand on ne les connaît pas', () => {
    const kms = (points: readonly LonLat[]) => points.map(([lon]) => Math.round(lon / KM));
    expect(kms(linePoints(plan, bus, 4))).toEqual([1, 9]);
    expect(kms(linePoints(city, city.lines[1], 4))).toEqual([5, 6, 8, 9]);
  });

  it('trouve la ligne sous le doigt, puis la suivante si l’on touche encore', () => {
    const near = (km: number, chosen = null as (typeof city.lines)[number] | null, zoom = 15) => touchedLine(city.lines, { lon: at(km)[0], lat: 0, zoom }, chosen)?.id ?? null;
    // Le tram et le métro partagent la voie entre 0 et 2 km ; le bateau est en deux morceaux, à 5 et 8 km.
    expect(near(1)).toBe('T1');
    expect(near(1, city.lines[0])).toBe('M');
    expect(near(1, city.lines[2])).toBe('T1');
    expect(near(5.5)).toBe('F');
    expect(near(8.5)).toBe('F');
    expect(near(6.5)).toBeNull();
    // De plus loin, le doigt couvre plus de terrain.
    expect(near(6.2, null, 11)).toBe('F');
  });

  it('écrit une seule fois le nom d’une place', () => {
    const stops = drawnStops(plan, 'all', null, at(1), []);
    expect(stops.filter(({ name }) => name === 'Port')).toEqual([expect.objectContaining({ id: '1', rank: 1 })]);
    expect(stops.find(({ id }) => id === '3')).toMatchObject({ name: '', rank: 0 });
    // Trop loin de l'endroit regardé, et pas sur une ligne dessinée.
    expect(stops.some(({ id }) => id === '4')).toBe(false);
  });

  it('met devant les terminus d’une ligne choisie et l’arrêt touché', () => {
    const stops = drawnStops(plan, 'all', { line: bus, way: null }, at(1), [1]);
    expect(stops.find(({ id }) => id === '4')).toMatchObject({ rank: 2, name: 'Colline' });
    expect(stops.find(({ id }) => id === '1')).toMatchObject({ rank: 2, name: 'Port' });
  });

  it('ne cherche d’autres arrêts qu’en changeant de quartier', () => {
    expect(cellOf([-0.57951, 44.83791])).toEqual(cellOf([-0.5796, 44.8382]));
    expect(cellOf([-0.57951, 44.83791])).not.toEqual(cellOf([-0.5895, 44.8379]));
  });
});

describe('prochains départs', () => {
  const now = 1_000_000;
  const call = (lineId: string | null, destination: string | null, minutes: number, live = true, tripId: string | null = null) => ({ lineId, destination, at: now + minutes * 60_000, live, tripId });

  it('réunit par ligne et destination, trois heures au plus', () => {
    const list = departures(plan, [call('A', 'PLAGE', 2, true, 't-t1'), call('7', 'Colline', 3, false), call('A', 'Plage', 9), call('A', 'plage', 16), call('A', 'Plage', 30), call('A', 'Gare', 31)], now);
    expect(list.map(({ line, to, times }) => [line.name, to, times.map(({ minutes }) => minutes)])).toEqual([['A', 'Plage', [2, 9, 16]], ['7', 'Colline', [3]], ['A', 'Gare', [31]]]);
    expect(list[1].times[0].live).toBe(false);
    expect(departures(plan, [call('S9', null, 1)], now)).toEqual([expect.objectContaining({ lineId: null, to: '', line: expect.objectContaining({ name: 'S9' }) })]);
  });

  it('un réseau qui ne dit pas ce qui est en temps réel : seuls les véhicules que l’on voit rouler le sont', () => {
    const calls = [{ ...call('A', null, 4, false, 't-t1'), end: 'l' }, { ...call('A', null, 19, false, 'plus tard'), end: 'l' }, { ...call('7', null, 5, false, 'z'), end: 'nulle part' }];
    const list = departures(plan, calls, now, fleet);
    expect(list.map(({ to, times }) => [to, times.map(({ minutes, live }) => [minutes, live])])).toEqual([['Plage', [[4, true], [19, false]]], ['', [[5, false]]]]);
    expect(departures(plan, calls, now)[0].times[0].live).toBe(false);
  });

  it('retrouve le véhicule qui fera ce passage', () => {
    expect(vehicleOfTrip(fleet, 't-t1')?.id).toBe('t1');
    expect(vehicleOfTrip(fleet, 'autre')).toBeNull();
    expect(vehicleOfTrip(fleet, null)).toBeNull();
  });

  it('range les véhicules d’une ligne par destination, le plus proche d’abord', () => {
    const list = lineTraffic(plan, [...fleet.values()], tram, at(0.6));
    expect(list.map(({ to, vehicles }) => [to, vehicles.map(({ id }) => id)])).toEqual([['Plage', ['t1', 't3']], ['Gare', ['t2']]]);
  });
});
