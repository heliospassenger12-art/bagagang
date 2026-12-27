/**
 * Empreinte des sources du moteur de la Terre : `node scripts/earth/fingerprint.mjs` l'écrit.
 * Elle est rangée dans `public/earth/version.json` à chaque fabrication ; si elle ne correspond plus,
 * c'est que `src/earth` a changé sans relancer `npm run earth` (vérifié par un test).
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

function files(folder) {
  return readdirSync(folder)
    .sort()
    .flatMap((name) => {
      const path = join(folder, name);
      return statSync(path).isDirectory() ? files(path) : /\.ts$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : [];
    });
}

export function fingerprint() {
  const hash = createHash('sha256');
  for (const path of [...files(join(root, 'src/earth')), ...['earthColors', 'cinemaColors', 'brand'].map((name) => join(root, `src/ui/${name}.ts`))]) hash.update(path.slice(root.length)).update(readFileSync(path));
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')).packages;
  for (const name of ['maplibre-gl', 'pbf', '@mapbox/vector-tile', 'earcut']) hash.update(`${name}@${lock[`node_modules/${name}`].version}`);
  return hash.digest('hex').slice(0, 16);
}

if (argv[1] === fileURLToPath(import.meta.url)) console.log(fingerprint());
