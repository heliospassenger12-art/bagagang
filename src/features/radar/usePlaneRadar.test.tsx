/** Le radar des avions : ce qui part, quand, et ce que l'on garde de l'avion touché. */
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { RadarPlane } from '@/domain/planeRadar';
import type { RadarView } from '@/domain/radarView';

import type { Radar } from './radar';
import { usePlaneRadar } from './usePlaneRadar';

const mockPlanes = jest.fn();
const mockRoute = jest.fn();
let mockWatching = true;
/** Depuis combien de temps le relais du site garde la réponse. */
let mockAge = 0;
jest.mock('@/services/planeRadar', () => ({
  canSeePlanes: () => true,
  fetchPlanes: async (...args: unknown[]) => {
    const planes = await mockPlanes(...args);
    return planes && { at: Date.now() - mockAge, planes };
  },
  fetchFlightRoute: (...args: unknown[]) => mockRoute(...args),
}));
jest.mock('@/services/radarFiles', () => ({
  loadWorldAirports: async () => {
    const luxembourg = { code: 'LUX', icao: 'ELLX', name: 'Luxembourg', country: 'LU', latitude: 49.63, longitude: 6.21, timezone: 'Europe/Luxembourg' };
    const nice = { code: 'NCE', icao: 'LFMN', name: 'Nice', country: 'FR', latitude: 43.66, longitude: 7.22, timezone: 'Europe/Paris' };
    return { byCode: new Map(), byIcao: new Map([luxembourg, nice].map((airport) => [airport.icao, airport])) };
  },
}));
jest.mock('@/services/liveTransit', () => ({}));
jest.mock('@/services/network', () => ({ useIsOffline: () => !mockWatching }));
jest.mock('expo-router', () => ({ useIsFocused: () => true }));
jest.mock('@/ui', () => ({ useTheme: () => ({ colors: { accent: 'corail', onMedia: 'blanc' } }), brand: { colors: { soleil: 'soleil' } } }));

const view = (lon: number, lat: number, spanKm = 300): RadarView => ({ lon, lat, zoom: 6, spanKm, tall: 2 });
const plane = (plus: Partial<RadarPlane> = {}): RadarPlane => ({ id: '4d00dc', callsign: 'LGL3783', airline: 'Luxair', model: 'Embraer E195-E2', lon: 6.3, lat: 48.2, metres: 10_000, speed: 230, climb: 0, heading: 175, at: Date.now(), ...plus });

let radar: Radar;
let root: Root;
function Probe({ active, at }: { active: boolean; at: RadarView | null }) {
  const now = usePlaneRadar(active, at);
  useEffect(() => {
    radar = now;
  });
  return null;
}
const show = (active: boolean, at: RadarView | null) => act(async () => root.render(createElement(Probe, { active, at })));
const wait = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms));
const cells = () => mockPlanes.mock.calls.map(([cell]) => `${cell.row}.${cell.column}`);

let clock = Date.parse('2026-12-26T10:00:00.000Z');
beforeEach(() => {
  jest.useFakeTimers();
  // Une heure entre deux essais : plus rien de l'essai d'avant n'est montré.
  jest.setSystemTime((clock += 3_600_000));
  mockWatching = true;
  mockAge = 0;
  mockPlanes.mockReset().mockImplementation(async () => [plane()]);
  mockRoute.mockReset().mockResolvedValue([]);
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

describe('le radar des avions', () => {
  it('éteint, ou sans réseau : rien ne part', async () => {
    await show(false, view(6, 48));
    await wait(120_000);
    mockWatching = false;
    await show(true, view(6, 48));
    await wait(120_000);
    expect(mockPlanes).not.toHaveBeenCalled();
    expect(radar.headline).toBe('Pas de connexion');
  });

  it('une demande par minute, et une seule quand la carte vole d’une région à l’autre', async () => {
    await show(true, view(6, 48));
    expect(radar.headline).toBe('Recherche des avions…');
    // En route vers ailleurs : ces cases-là, personne ne les regarde.
    for (const lon of [9.5, 13, 16.5]) {
      await show(true, view(lon, 48));
      await wait(200);
    }
    await wait(1000);
    expect(cells()).toEqual(['24.6']);
    await wait(59_000);
    expect(cells()).toHaveLength(1);
    await wait(2000);
    expect(cells()).toEqual(['24.6', '24.6']);
    // Une autre région, tout de suite après : pas deux demandes coup sur coup.
    await show(true, view(2, 48));
    await wait(3000);
    expect(cells()).toHaveLength(2);
    await wait(3000);
    expect(cells()).toEqual(['24.6', '24.6', '24.1']);
  });

  it('réponse déjà gardée par le relais : la suivante se demande quand il en a une neuve', async () => {
    mockAge = 40_000;
    await show(true, view(6, 48));
    await wait(1000);
    expect(cells()).toHaveLength(1);
    mockAge = 0;
    await wait(18_000);
    expect(cells()).toHaveLength(1);
    await wait(3000);
    expect(cells()).toHaveLength(2);
    await wait(58_000);
    expect(cells()).toHaveLength(2);
    await wait(3000);
    expect(cells()).toHaveLength(3);
  });

  it('montre les avions, leur couleur, et ce qui manque quand on regarde de trop haut', async () => {
    mockPlanes.mockImplementation(async () => [plane(), plane({ id: '4d00dd', lon: 6.6, climb: 8 }), plane({ id: '4d00de', lon: 6.9, climb: -8 })]);
    await show(true, view(6, 48));
    await wait(1000);
    expect([radar.headline, radar.caption, radar.legend.length]).toEqual(['3 avions · touchez-en un', null, 3]);
    expect(radar.travellers.map(({ id, paint, small }) => [id, paint, small]).sort()).toEqual([['4d00dc', undefined, true], ['4d00dd', 'soleil', true], ['4d00de', 'corail', true]]);
    const before = radar.travellers;
    await wait(21_000);
    expect(radar.travellers).toBe(before);
    await show(true, view(6, 48, 900));
    expect(radar.caption).toContain('approchez-vous');
  });

  it('ciel vide, service muet, puis de retour', async () => {
    mockPlanes.mockResolvedValue([]);
    await show(true, view(-40, 40));
    await wait(1000);
    expect(radar.headline).toBe('Aucun avion par ici');
    mockPlanes.mockResolvedValue(null);
    await show(true, view(-60, 40));
    await wait(6000);
    expect([radar.headline, radar.caption]).toEqual(['Pas de nouvelles des avions', 'Nouvel essai dans un instant.']);
    mockPlanes.mockImplementation(async () => [plane({ lon: -60, lat: 40 })]);
    await wait(16_000);
    expect(radar.headline).toBe('1 avion · touchez-le');
  });

  it('l’avion touché : son numéro part, son trajet arrive, et sa dernière position reste', async () => {
    mockRoute.mockResolvedValue(['ELLX', 'LFMN']);
    await show(true, view(6, 48));
    await wait(1000);
    expect(mockRoute).not.toHaveBeenCalled();
    await act(async () => radar.choose('4d00dc'));
    expect(mockRoute.mock.calls.map(([callsign]) => callsign)).toEqual(['LGL3783']);
    expect(radar.chosen!.facts.line).toMatchObject({ from: { time: 'LUX' }, to: { time: 'NCE' } });
    expect(radar.chosen!.sky!.key).toBe('4d00dc NCE');

    // Il avance, puis sort du relevé : la fiche garde ce qu'il a dit en dernier.
    mockPlanes.mockImplementation(async () => [plane({ lat: 48.08, lon: 6.31 })]);
    await wait(62_000);
    const last = Date.now();
    mockPlanes.mockResolvedValue([]);
    await wait(300_000);
    expect(radar.travellers).toEqual([]);
    expect(radar.chosen!.facts.status).toMatch(/^Dernière position à \d\d:\d\d$/);
    const seen = radar.chosen!.track!.filter(([, , , at]) => at < last + 90_000);
    expect(seen[seen.length - 1].slice(0, 2)).toEqual([6.31, 48.08]);
    await act(async () => radar.choose(null));
    expect([radar.chosen, mockRoute.mock.calls.length]).toEqual([null, 1]);
  });

  it('trajet sans réponse : on redemande ; inconnu : on n’insiste pas, et l’on peut quand même le suivre', async () => {
    mockRoute.mockResolvedValueOnce(null).mockResolvedValue([]);
    await show(true, view(6, 48));
    await wait(1000);
    await act(async () => radar.choose('4d00dc'));
    expect(mockRoute).toHaveBeenCalledTimes(1);
    await wait(16_000);
    expect(mockRoute).toHaveBeenCalledTimes(2);
    await wait(300_000);
    expect(mockRoute).toHaveBeenCalledTimes(2);
    expect(radar.chosen!.facts.line).toBeNull();
    expect(radar.chosen!.track!.length).toBeGreaterThan(1);
  });
});
