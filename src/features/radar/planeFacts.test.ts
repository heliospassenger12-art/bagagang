import { readFileSync } from 'fs';
import { join } from 'path';

import { DELAY_MS, flightLeg, followPlanes, readPlaneNames, readPlanes } from '@/domain/planeRadar';
import { readWorldAirports } from '@/domain/worldAirports';

import { planeFacts, planeTime } from './planeFacts';

const open = (file: string): unknown => JSON.parse(readFileSync(join(__dirname, '../../../public/radar', file), 'utf8'));
const names = readPlaneNames(open('planes.json'))!;
const airports = readWorldAirports(open('airports.json'))!;

const T = Date.parse('2026-12-26T10:09:44.000Z');
/** Une vraie ligne du relevé (adsb.lol, ODbL) : un vol Luxair qui vient de décoller. */
const LUXAIR = { hex: '4d00dc', flight: 'LGL3783 ', r: 'LX-LEB', t: 'E295', alt_baro: 7775, gs: 273.1, track: 271.89, baro_rate: 3136, lat: 49.60099, lon: 5.947018, seen_pos: 0.135 };

/** L'avion suivi, et l'étape que lui donne le trajet habituel de son numéro. */
function plane(row: object = {}, route: string[] = []) {
  const [read] = readPlanes({ ac: [{ ...LUXAIR, ...row }] }, names, T)!.planes;
  return { one: followPlanes(new Map(), [read], T).get(read.id)!, leg: flightLeg(route, airports, read) };
}
/** Sans les espaces fines, plus simple à lire ici. */
const plain = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ');

describe('la fiche d’un avion', () => {
  it('dit la compagnie, le vol, l’avion et ce qu’il fait', () => {
    const { one, leg } = plane();
    const facts = planeFacts(one, leg, T);
    expect(facts).toMatchObject({ title: 'Luxair · LGL3783', line: null, facts: [{ label: 'Embraer E195-E2' }], note: 'Position vraie, montrée avec une minute de retard.' });
    expect(plain(facts.status)).toBe('En montée à 2 370 m, 510 km/h');
    const words = (row: object) => plain(planeFacts(plane(row).one, null, T).status);
    expect(words({ alt_baro: 37_000, baro_rate: 0, gs: 455 })).toBe('En croisière à 11 280 m, 840 km/h');
    expect(words({ alt_baro: 6000, baro_rate: 0, gs: 240 })).toBe('En vol à 1 830 m, 440 km/h');
    expect(words({ alt_baro: 12_000, baro_rate: -1500, gs: 320 })).toBe('En descente à 3 660 m, 590 km/h');
  });

  it('trajet connu : les deux aéroports, avec leurs noms de l’app, et ce qu’il reste', () => {
    const { one, leg } = plane({}, ['ELLX', 'LSGG']);
    const facts = planeFacts(one, leg, T);
    // Le fichier des aéroports du monde écrit « Geneva ».
    expect(facts.line).toMatchObject({ from: { name: 'Luxembourg', time: 'LUX' }, to: { name: 'Genève', time: 'GVA' } });
    expect(facts.line!.share).toBeLessThan(0.1);
    expect(plain(facts.facts[1].label)).toMatch(/^encore 3[5-9]\d km$/);
    expect(facts.note).toContain('Trajet habituel');
    expect(plain(facts.spoken)).toBe('Luxair · LGL3783. En montée à 2 370 m, 510 km/h. De Luxembourg à Genève.');
  });

  it('plus de nouvelles : sa dernière position, sans rien affirmer', () => {
    const later = T + DELAY_MS + 60_000;
    const time = planeTime(T);
    const { one, leg } = plane({}, ['ELLX', 'LSGG']);
    expect(planeFacts(one, leg, later).status).toBe(`Dernière position à ${time}`);
    expect(planeFacts(one, null, later).status).toBe(`Dernière position à ${time}`);
    // Le même endroit, mais en arrivant.
    const landing = plane({ baro_rate: -900, track: 65 }, ['LSGG', 'ELLX']);
    expect(planeFacts(landing.one, landing.leg, later).status).toBe(`Dernière position à ${time}, près de Luxembourg`);
  });
});
