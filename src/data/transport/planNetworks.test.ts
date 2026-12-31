import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { knownDestination } from '@/data/destinations';
import { LIVE_KINDS, metresBetween, readPlan, trackOf, tracksOf } from '@/domain/liveTransit';

import { LINE_PLANS, LINE_PLANS_DATE } from './linePlans';
import { LIVE_NETWORKS } from './liveNetworks';
import { cityNetworkAt, cityNetworkById, cityNetworkOf, isLive, PLAN_NETWORKS, planNetworkOfCity } from './planNetworks';

const folder = join(__dirname, '../../../public/transit');
const fileOf = (id: string) => join(folder, `${id}.json`);

/** « Valence » écrit seul, c'est la Drôme. */
const written = (city: string) => (city === 'Valence' ? 'Valence, Espagne' : city);

describe('plans des lignes', () => {
  it('l’index et les fichiers disent la même chose', () => {
    const listed = [...LINE_PLANS.map(({ id }) => id), ...LIVE_NETWORKS.map(({ id }) => id)];
    expect(new Set(listed).size).toBe(listed.length);
    expect(readdirSync(folder).filter((name) => name.endsWith('.json')).sort()).toEqual(listed.map((id) => `${id}.json`).sort());
    expect(LINE_PLANS_DATE).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it.each(LINE_PLANS.map((plan) => [plan.id, plan] as const))('%s : lisible, léger, au bon endroit', (id, { at: [lat, lon], radiusKm, lines, cityKey, city }) => {
    expect(existsSync(fileOf(id))).toBe(true);
    expect(statSync(fileOf(id)).size).toBeLessThan(200_000);
    const raw = JSON.parse(readFileSync(fileOf(id), 'utf8')) as { source: string; licence: string; network: string };
    // OpenStreetMap demande que son nom et sa licence suivent les données.
    expect([raw.network, raw.source, raw.licence]).toEqual([id, '© OpenStreetMap contributors', 'ODbL 1.0']);
    const plan = readPlan(raw);
    const counted = Object.fromEntries(LIVE_KINDS.flatMap((kind) => { const count = plan.lines.filter((line) => line.kind === kind).length; return count ? [[kind, count]] : []; }));
    expect(lines).toEqual(counted);
    expect(plan.lineById.size).toBe(plan.lines.length);
    // Une ligne garde ses deux bouts, même loin (le tram-train de Nantes va à 58 km) ; l'essentiel est en ville. Les trains de
    // banlieue, eux, vont loin par nature : on ne compte que les arrêts des autres lignes.
    const urban = new Set(plan.lines.flatMap(({ kind, ways }) => (kind === 'train' ? [] : ways.flatMap(({ stops }) => stops))));
    const far = plan.stops.filter((stop, i) => urban.has(i) && metresBetween([lon, lat], [stop.lon, stop.lat]) > radiusKm * 1000);
    expect(far.length / Math.max(1, urban.size)).toBeLessThan(0.4);
    for (const line of plan.lines) {
      expect(line.kind).not.toBe('bus');
      expect(line.ways.length).toBeGreaterThan(0);
      for (const way of line.ways) {
        for (const index of way.stops) expect(plan.stops[index]).toBeDefined();
        for (const track of tracksOf(way)) expect(track.points.length).toBeGreaterThan(1);
        // Un arrêt écrit sur la ligne est près de son tracé.
        if (way.stops.length > 1) expect(trackOf(way).along.at(-1)).toBeGreaterThan(50);
      }
    }
    if (cityKey) expect(knownDestination(written(city))?.key).toBe(cityKey);
  });

  it('une ville que l’on voit en direct n’a pas aussi un simple plan', () => {
    for (const live of LIVE_NETWORKS) expect(PLAN_NETWORKS.some((plan) => plan.id === live.id || (plan.cityKey !== null && plan.cityKey === live.cityKey))).toBe(false);
  });
});

describe('la ville d’un voyage', () => {
  it('trouve chaque plan par son nom, avec ou sans pays', () => {
    for (const network of PLAN_NETWORKS) expect([network.id, cityNetworkOf(written(network.city))?.id]).toEqual([network.id, network.id]);
    expect(planNetworkOfCity('Lyon, France')?.id).toBe('lyon');
    expect(planNetworkOfCity('grenoble')?.id).toBe('grenoble');
  });

  it('ne se trompe pas de ville', () => {
    expect(cityNetworkOf('')).toBeNull();
    expect(cityNetworkOf('Rovaniemi')).toBeNull();
    expect(cityNetworkById('atlantide')).toBeNull();
    // Un endroit cherché sur le globe : son nom ne suffit pas. Valence, dans la Drôme, n'est pas Valence en Espagne.
    expect(cityNetworkAt({ latitude: 44.9333, longitude: 4.8917 })?.id).toBe('valence-drome');
    expect(cityNetworkAt({ latitude: 39.4699, longitude: -0.3763 })?.id).toBe('valence');
    expect(['Valence', 'Valence, France', 'Valence, Espagne', 'Valencia'].map((name) => cityNetworkOf(name)?.id)).toEqual(['valence-drome', 'valence-drome', 'valence', 'valence']);
  });

  it('préfère les véhicules en direct au simple plan', () => {
    const live = cityNetworkOf('Bordeaux');
    expect(live && isLive(live)).toBe(true);
    const plan = cityNetworkOf('Strasbourg');
    expect(plan && isLive(plan)).toBe(false);
    expect(cityNetworkAt({ latitude: 44.84, longitude: -0.58 })?.id).toBe('bordeaux');
    expect(cityNetworkAt({ latitude: 48.85, longitude: 2.35 })?.id).toBe('paris');
  });
});
