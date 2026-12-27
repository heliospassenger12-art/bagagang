import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { knownDestination } from '@/data/destinations';
import { locate, metresBetween, readPlan, trackOf } from '@/domain/liveTransit';

import { LIVE_NETWORKS, liveNetworkAt, liveNetworkById, liveNetworkOfCity } from './liveNetworks';

const root = join(__dirname, '../../..');
const csp = readFileSync(join(root, 'scripts/web-security.mjs'), 'utf8');

/** Les réseaux hors de France, et leur pays. */
const ABROAD: Record<string, string> = { prague: 'Tchéquie', sofia: 'Bulgarie', tromso: 'Norvège', trondheim: 'Norvège', stavanger: 'Norvège', kristiansand: 'Norvège', alesund: 'Norvège', 'kuala-lumpur': 'Malaisie', penang: 'Malaisie' };

describe.each(LIVE_NETWORKS.map((network) => [network.id, network] as const))('réseau en direct : %s', (_, network) => {
  const path = join(root, 'public/transit', `${network.id}.json`);

  it('a un plan des lignes complet, au bon endroit et pas trop lourd', () => {
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThan(800_000);
    const plan = readPlan(JSON.parse(readFileSync(path, 'utf8')));
    expect(plan.lines.length).toBeGreaterThan(1);
    expect(plan.until).toMatch(/^\d{4}-\d\d-\d\d$/);
    for (const line of plan.lines) {
      expect(line.name).not.toBe('');
      expect(line.ways.length).toBeGreaterThan(0);
      for (const way of line.ways) for (const index of way.stops) expect(plan.stops[index]).toBeDefined();
    }
    const centre = [network.center.longitude, network.center.latitude] as const;
    const far = plan.stops.filter(({ lon, lat }) => metresBetween(centre, [lon, lat]) > network.radiusKm * 1000);
    expect(far.length / plan.stops.length).toBeLessThan(0.05);
    // Chaque tracé passe par ses propres arrêts : un fichier officiel peut en dessiner la moitié dans le Sahara (Longwy).
    const astray = plan.lines.flatMap((line) => line.ways.filter((way) => {
      const away = way.stops.map((at) => locate(trackOf(way), [plan.stops[at].lon, plan.stops[at].lat]).away).sort((a, b) => a - b);
      return away.length > 0 && away[Math.floor(away.length / 2)] > 400;
    }).map((way) => `${line.name} → ${way.to}`));
    expect(astray).toEqual([]);
  });

  it('est reconnu par sa ville, son adresse et sa position', () => {
    if (network.cityKey) expect(knownDestination(network.city)?.key).toBe(network.cityKey);
    expect(liveNetworkById(network.id)).toBe(network);
    for (const name of [network.city, ...(network.also ?? [])]) expect([name, liveNetworkOfCity(`${name}, ${ABROAD[network.id] ?? (network.onlyIn ? 'La Réunion' : 'France')}`)?.id]).toEqual([name, network.id]);
    expect(liveNetworkAt(network.center)).toBe(network);
  });

  it('est lu en sécurité, depuis un site autorisé, avec son crédit', () => {
    // Les prochains passages viennent de l'arrêt demandé, ou d'un fichier de tout le réseau : jamais des deux.
    expect(network.board !== null && network.times !== null).toBe(false);
    for (const url of [network.vehicles, network.moreVehicles, network.board?.('1 2'), network.times, network.planner].filter((one) => typeof one === 'string')) {
      expect(url).toMatch(/^https:\/\//);
      expect(url).not.toContain(' ');
      expect(csp).toContain(`'${new URL(url).origin}'`);
    }
    // Le portail malaisien refuse plus de quatre demandes par minute.
    if (network.everyMs) expect((60_000 / (network.everyMs * 0.9)) * (network.moreVehicles ? 2 : 1)).toBeLessThan(4);
    expect(network.credit).not.toBe('');
    expect(network.source).toMatch(/^https:\/\//);
    // Une source sous ODbL oblige à publier le plan qu'on en tire sous la même licence : il le dit lui-même.
    const { licence } = JSON.parse(readFileSync(path, 'utf8')) as { licence?: string };
    expect(licence).toBe(network.licence === 'ODbL' ? 'ODbL 1.0' : undefined);
  });
});

it('sait où refaire chaque plan avant sa date de fin', () => {
  // `docs/transports/direct/renouveler.py` s'en sert à chaque mise en ligne.
  const sources = JSON.parse(readFileSync(join(root, 'docs/transports/direct/plans.json'), 'utf8')) as Record<string, { plan: string; traces?: string; aussi?: string[]; licence?: string }>;
  expect(Object.keys(sources).sort()).toEqual(LIVE_NETWORKS.map(({ id }) => id).sort());
  for (const network of LIVE_NETWORKS) {
    const { plan, traces, aussi = [], licence } = sources[network.id];
    for (const url of [plan, traces ?? plan, ...aussi]) expect(url).toMatch(/^https:\/\//);
    expect(licence).toBe(network.licence === 'ODbL' ? 'ODbL 1.0' : undefined);
  }
});

it('ne se trompe pas de ville', () => {
  expect(liveNetworkOfCity('Bordeaux, France')?.id).toBe('bordeaux');
  expect(['Rennes', 'le mans', 'CANNES, France', 'Vannes'].map((name) => liveNetworkOfCity(name)?.id)).toEqual(['rennes', 'le-mans', 'cannes', 'vannes']);
  // Deux Valence : écrit seul, c'est celle d'Espagne, que l'app propose.
  expect(['Valence', 'Valence, Espagne', 'Valence, France', 'Valence (Drôme)'].map((name) => liveNetworkOfCity(name)?.id ?? null)).toEqual([null, null, 'valence-drome', null]);
  // Écrit seul, un nom suffit, sauf s'il désigne d'abord un autre endroit.
  const alone = LIVE_NETWORKS.flatMap(({ id, city, also = [] }) => [city, ...also].filter((name) => liveNetworkOfCity(name)?.id !== id));
  expect(alone).toEqual(['Valence', 'Vienne', 'Saint-Pierre', 'George Town']);
  // Vienne est d'abord celle d'Autriche ; et l'app ne sait pas de quel Saint-Pierre on parle.
  expect(['Vienne', 'Vienne, Autriche', 'Vienne, France', 'Vienne, Isère'].map((name) => liveNetworkOfCity(name)?.id ?? null)).toEqual([null, null, 'vienne-isere', 'vienne-isere']);
  expect(['Saint-Pierre', 'Saint-Pierre, Martinique', 'Saint-Pierre, La Réunion', 'La Réunion'].map((name) => liveNetworkOfCity(name)?.id ?? null)).toEqual([null, null, 'saint-pierre-reunion', 'saint-pierre-reunion']);
  expect(['George Town, Malaisie', 'George Town, Îles Caïmans', 'Penang'].map((name) => liveNetworkOfCity(name)?.id ?? null)).toEqual(['penang', null, 'penang']);
  expect(liveNetworkOfCity('Lisbonne')).toBeNull();
  expect(liveNetworkOfCity('')).toBeNull();
  expect(liveNetworkById('atlantide')).toBeNull();
  expect(liveNetworkAt({ latitude: 48.85, longitude: 2.35 })).toBeNull();
});
