/**
 * Fabrique le moteur de la Terre en 3D : `npm run earth`.
 *
 * `src/earth` → `public/earth/earth.js` (moteur), `map-worker.js` (tâche de fond de MapLibre),
 * `city-worker.js` (tâche de fond des immeubles) et `cinema.js` (la vue « À bord »). Ces fichiers sont gardés dans le dépôt : le site
 * les sert tels quels. `version.json` contient l'empreinte des sources ; un test vérifie qu'ils
 * correspondent (il faut relancer ce script après toute modification de `src/earth`). Le même code va
 * dans `assets/earth/page.html` et `cinema.html`, les pages que l'app iPhone emporte avec elle (`page.mjs`).
 *
 * `node scripts/earth/build.mjs <dossier>` : version d'essai, rangée ailleurs, qui laisse voir la
 * carte dans `window.terre`.
 */
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { fingerprint, root } from './fingerprint.mjs';
import { appPage, cinemaPage } from './page.mjs';

const bench = process.argv[2];
const out = bench ?? join(root, 'public/earth');
mkdirSync(out, { recursive: true });

const common = {
  bundle: true,
  minify: true,
  format: 'iife',
  // Safari 16 : le plus vieil iPhone pris en charge.
  target: ['es2021', 'safari16'],
  legalComments: 'eof',
  alias: { '@': join(root, 'src') },
  define: { BENCH: String(!!bench) },
  logLevel: 'warning',
};
await Promise.all([
  build({ ...common, entryPoints: [join(root, 'src/earth/index.ts')], outfile: join(out, 'earth.js') }),
  build({ ...common, entryPoints: [join(root, 'src/earth/city/worker.ts')], outfile: join(out, 'city-worker.js') }),
  build({ ...common, entryPoints: [join(root, 'src/earth/cinema/index.ts')], outfile: join(out, 'cinema.js') }),
]);
copyFileSync(join(root, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'), join(out, 'map-worker.js'));
if (!bench) {
  writeFileSync(join(out, 'version.json'), `${JSON.stringify({ sources: fingerprint() })}\n`);
  mkdirSync(join(root, 'assets/earth'), { recursive: true });
  writeFileSync(join(root, 'assets/earth/page.html'), appPage(out));
  writeFileSync(join(root, 'assets/earth/cinema.html'), cinemaPage(out));
}
console.log(['earth.js', 'map-worker.js', 'city-worker.js', 'cinema.js'].map((name) => `${name} ${Math.round(statSync(join(out, name)).size / 1024)} Ko`).join(' · '));
