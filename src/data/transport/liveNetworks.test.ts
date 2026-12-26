import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { knownDestination } from '@/data/destinations';
import { metresBetween, readPlan } from '@/domain/liveTransit';

import { LIVE_NETWORKS, liveNetworkAt, liveNetworkById, liveNetworkOfCity } from './liveNetworks';

const root = join(__dirname, '../../..');
const csp = readFileSync(join(root, 'scripts/web-security.mjs'), 'utf8');

describe.each(LIVE_NETWORKS.map((network) => [network.id, network] as const))('réseau en direct : %s', (_, network) => {
  const path = join(root, 'public/transit', `${network.id}.json`);

  it('a un plan des lignes complet, au bon endroit et pas trop lourd', () => {
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThan(700_000);
    const plan = readPlan(JSON.parse(readFileSync(path, 'utf8')));
    expect(plan.lines.length).toBeGreaterThan(5);
    expect(plan.until).toMatch(/^\d{4}-\d\d-\d\d$/);
    for (const line of plan.lines) {
      expect(line.name).not.toBe('');
      expect(line.ways.length).toBeGreaterThan(0);
      for (const way of line.ways) for (const index of way.stops) expect(plan.stops[index]).toBeDefined();
    }
    const centre = [network.center.longitude, network.center.latitude] as const;
    const far = plan.stops.filter(({ lon, lat }) => metresBetween(centre, [lon, lat]) > network.radiusKm * 1000);
    expect(far.length / plan.stops.length).toBeLessThan(0.05);
  });

  it('est reconnu par sa ville, son adresse et sa position', () => {
    expect(knownDestination(network.city)?.key).toBe(network.cityKey);
    expect(liveNetworkById(network.id)).toBe(network);
    expect(liveNetworkOfCity(network.city)).toBe(network);
    expect(liveNetworkAt(network.center)).toBe(network);
  });

  it('est lu en sécurité, depuis un site autorisé, avec son crédit', () => {
    // Les prochains passages viennent de l'arrêt demandé, ou d'un fichier de tout le réseau : jamais des deux.
    expect(network.board !== null && network.times !== null).toBe(false);
    for (const url of [network.vehicles, network.board?.('1 2'), network.times].filter((one) => typeof one === 'string')) {
      expect(url).toMatch(/^https:\/\//);
      expect(url).not.toContain(' ');
      expect(csp).toContain(`'${new URL(url).origin}'`);
    }
    expect(network.credit).not.toBe('');
    expect(network.source).toMatch(/^https:\/\//);
  });
});

it('ne se trompe pas de ville', () => {
  expect(liveNetworkOfCity('Bordeaux, France')?.id).toBe('bordeaux');
  expect(liveNetworkOfCity('Lisbonne')).toBeNull();
  expect(liveNetworkOfCity('')).toBeNull();
  expect(liveNetworkById('atlantide')).toBeNull();
  expect(liveNetworkAt({ latitude: 48.85, longitude: 2.35 })).toBeNull();
});
