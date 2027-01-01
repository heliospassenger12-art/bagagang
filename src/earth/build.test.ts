import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import Ionicons from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';

import { ICONS } from './icons';
import { earthStyle } from './style';

const root = join(__dirname, '../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('fichiers fabriqués du moteur', () => {
  it('correspondent aux sources : sinon, relancer « npm run earth »', () => {
    const now = execFileSync('node', [join(root, 'scripts/earth/fingerprint.mjs')], { encoding: 'utf8' }).trim();
    expect(JSON.parse(read('public/earth/version.json'))).toEqual({ sources: now });
    for (const name of ['earth.js', 'map-worker.js', 'city-worker.js', 'cinema.js', 'fonts/fredoka.ttf', 'fonts/icones.woff2', 'globe/day/0/0/0.webp', 'globe/night/4/15/15.webp', 'globe/clouds.webp', 'puffs/0.webp', ...['plane', 'train', 'coach', 'car', 'boat'].flatMap((kind) => [`vehicles/${kind}.bin`, `vehicles/${kind}.webp`])]) {
      expect([name, existsSync(join(root, 'public/earth', name))]).toEqual([name, true]);
    }
  });

  it('la page de l’app iPhone contient tout le code du moteur et n’en accepte aucun autre', () => {
    const page = read('assets/earth/page.html');
    for (const name of ['earth.js', 'map-worker.js', 'city-worker.js']) expect([name, page.includes(read(`public/earth/${name}`))]).toEqual([name, true]);
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(page)![1];
    const hash = createHash('sha256').update(read('public/earth/earth.js')).digest('base64');
    expect(policy.split('; ')).toEqual(expect.arrayContaining(["default-src 'none'", `script-src 'sha256-${hash}'`, 'worker-src blob:', "base-uri 'none'", "form-action 'none'"]));
    expect(page.match(/<script[^>]*>/g)).toEqual(['<script type="text/plain" id="map-worker">', '<script type="text/plain" id="city-worker">', '<script>']);
  });

  it('la page de la vue « À bord » ne contient que son code et ne parle qu’au site', () => {
    const page = read('assets/earth/cinema.html');
    expect(page.includes(read('public/earth/cinema.js'))).toBe(true);
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(page)![1];
    const hash = createHash('sha256').update(read('public/earth/cinema.js')).digest('base64');
    expect(policy.split('; ')).toEqual(["default-src 'none'", `script-src 'sha256-${hash}'`, "style-src 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "base-uri 'none'", "form-action 'none'"]);
    expect(page.match(/<script[^>]*>/g)).toEqual(['<script>']);
  });

  it('la carte sait dessiner toutes les icônes utilisées dans l’app', () => {
    const known = Ionicons as Record<string, number>;
    for (const [name, char] of ICONS) expect([name, char.codePointAt(0)]).toEqual([name, known[name]]);
    for (const name of ['business', 'heart', 'snow', 'flag', 'bed', 'restaurant', 'bus', 'airplane', 'home', 'location']) expect(ICONS.has(name)).toBe(true);
  });
});

describe('sources de la carte', () => {
  const hosts = new Set<string>();
  /** Les photos du ciel : MapLibre les charge comme des images, pas comme des données. */
  const pictures = new Set<string>();
  for (const look of ['drawn', 'photo', 'topo', 'snow'] as const) {
    const style = earthStyle({ theme: 'day', look, labels: true, assets: 'https://site.test/earth' });
    const find = (value: unknown, into: Set<string>) => {
      for (const [, host] of JSON.stringify(value).matchAll(/https:\/\/([a-z0-9.-]+)/g)) if (host !== 'site.test') into.add(host);
    };
    find({ ...style.sources, glyphs: style.glyphs }, hosts);
    find(Object.values(style.sources).filter((source) => source.type === 'raster'), pictures);
  }

  it('aucune clé, aucun compte dans les adresses', () => {
    for (const look of ['drawn', 'photo', 'topo', 'snow'] as const) {
      const style = earthStyle({ theme: 'night', look, labels: true, assets: '' });
      expect(JSON.stringify(style.sources)).not.toMatch(/[?&](key|apikey|token|access_token)=/i);
    }
  });

  it('chaque hôte est autorisé sur le site et dans la page de l’iPhone', () => {
    expect(hosts.size).toBeGreaterThanOrEqual(5);
    for (const file of ['scripts/web-security.mjs', 'scripts/earth/page.html']) {
      const text = read(file);
      for (const host of hosts) expect([file, host, text.includes(`https://${host}`)]).toEqual([file, host, true]);
      const images = /img-src ([^;"]*)/.exec(text)![1].split(' ');
      for (const host of pictures) expect([file, host, images.includes(`https://${host}`)]).toEqual([file, host, true]);
    }
    expect([...pictures].sort()).toEqual(['data.geopf.fr', 'gibs.earthdata.nasa.gov', 'tiles.maps.eox.at']);
  });

  it('les photos Sentinel sont celles de 2016 : les suivantes interdisent l’usage commercial', () => {
    const style = JSON.stringify(earthStyle({ theme: 'day', look: 'photo', labels: true, assets: '' }));
    expect(style).toContain('/s2cloudless_3857/');
    expect(style).not.toMatch(/s2cloudless-20(1[89]|2\d)/);
  });
});
