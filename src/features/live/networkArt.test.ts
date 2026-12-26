import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LINE_PLANS } from '@/data/transport/linePlans';
import { LIVE_NETWORKS } from '@/data/transport/liveNetworks';
import { readPlan } from '@/domain/liveTransit';

import { networkArt } from './networkArt';

const planOf = (id: string) => readPlan(JSON.parse(readFileSync(join(__dirname, `../../../public/transit/${id}.json`), 'utf8')));
const SIZE = [361, 178] as const;

describe('le réseau dessiné sur sa carte d’accès', () => {
  const cities = [...LINE_PLANS.map(({ id, at }) => [id, at] as const), ...LIVE_NETWORKS.map(({ id, center }) => [id, [center.latitude, center.longitude]] as const)];
  it.each(cities)('%s : au moins une ligne dans le cadre, un dessin léger', (id, [lat, lon]) => {
    const art = networkArt(planOf(id), [lon, lat], ...SIZE);
    expect(art.length).toBeGreaterThan(0);
    expect(new Set(art.map((one) => one.id)).size).toBe(art.length);
    expect(art.map(({ points }) => points).join('').length).toBeLessThan(90_000);
    for (const { points } of art) expect(points).toMatch(/^-?[\d.]+,-?[\d.]+( -?[\d.]+,-?[\d.]+)+$/);
  });

  it('ne montre pas les bus d’une ville qui a des trams, et attend de connaître sa largeur', () => {
    const bordeaux = planOf('bordeaux');
    const colors = new Set(networkArt(bordeaux, [-0.5795, 44.8379], ...SIZE).map(({ color }) => color));
    expect(colors.size).toBeLessThanOrEqual(bordeaux.lines.filter(({ kind }) => kind !== 'bus').length);
    expect(networkArt(bordeaux, [-0.5795, 44.8379], 0, 178)).toEqual([]);
  });

  it('dessine les bus les plus fréquents d’une ville qui n’a qu’eux, le premier par-dessus', () => {
    const vannes = planOf('vannes');
    const art = networkArt(vannes, [-2.7582, 47.6586], ...SIZE);
    const front = vannes.lines.slice(0, 12).map(({ color }) => color);
    expect(art.every(({ color }) => front.includes(color))).toBe(true);
    expect(art[art.length - 1].color).toBe(front[0]);
  });

  it('le nord est en haut, plus petit que le sud', () => {
    // Deux rues est-ouest de même longueur, l'une au nord, l'autre au sud.
    const street = (id: string, lat: number) => ({ id, name: id, kind: 'tram', color: null, ways: [{ dir: 0, to: '', stops: [], shape: encodePair([lat, -0.01], [lat, 0.01]) }] });
    const plan = readPlan({ version: 1, network: 'x', date: '', until: '', stops: [], lines: [street('n', 0.02), street('s', -0.01)] });
    const [north, south] = networkArt(plan, [0, 0], ...SIZE).map(({ points }) => points.split(' ').map((point) => point.split(',').map(Number)));
    expect(north[0][1]).toBeLessThan(south[0][1]);
    expect(north[1][0] - north[0][0]).toBeLessThan(south[1][0] - south[0][0]);
  });
});

/** Tracé compact de deux points (latitude, longitude). */
function encodePair(...points: [number, number][]): string {
  let last = [0, 0];
  return points
    .map((point) => {
      const now = point.map((value) => Math.round(value * 1e5));
      const text = now.map((value, k) => {
        let left = value - last[k];
        left = left < 0 ? ~(left << 1) : left << 1;
        let out = '';
        while (left >= 32) {
          out += String.fromCharCode((32 | (left & 31)) + 63);
          left >>= 5;
        }
        return out + String.fromCharCode(left + 63);
      }).join('');
      last = now;
      return text;
    })
    .join('');
}
