/** Partagé par `preparer.mjs`, `lignes.mjs` et `france.mjs` : le code de l'app, et une demande polie à OpenStreetMap France. */
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** `OVERPASS=…` : un autre serveur public, quand celui-ci refuse ou s'arrête. */
const SERVER = process.env.OVERPASS ?? 'https://overpass.openstreetmap.fr/api/interpreter';
const PAUSE_MS = 1000;
/** Un fichier plus récent que cela n'est pas refait. */
export const FRESH_MS = 25 * 24 * 3_600_000;

/** Lignes d'OpenStreetMap (« w24014232 ») de lieux fermés, tenues à la main dans `docs/fermes/` : jamais rangées avec le site. */
const CLOSED = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'fermes', 'fermes.json'), 'utf8')).fermes));
export const isClosed = (row) => CLOSED.has(row[0]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function loadApp() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'stay-')), 'app.mjs');
  await build({
    entryPoints: [path.join(ROOT, 'scripts', 'stay', 'entree.ts')],
    outfile: file,
    bundle: true,
    platform: 'node',
    format: 'esm',
    logLevel: 'error',
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.webp': 'empty', '.png': 'empty', '.jpg': 'empty' },
    plugins: [{
      name: 'sans-telephone',
      setup(b) {
        // `routePoints` sert aussi à un écran : ce qui touche au téléphone n'est pas appelé ici.
        b.onResolve({ filter: /^(react|react-native|@\/services\/weather)$/ }, (args) => ({ path: args.path, namespace: 'vide' }));
        b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: 'module.exports = {}', loader: 'js' }));
      },
    }],
  });
  return import(pathToFileURL(file).href);
}

export async function ask(query, { timeoutMs = 60_000, attempts = 4 } = {}) {
  let last = '';
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    // 429 : le serveur demande de ralentir, on lui laisse une vraie pause.
    await sleep(attempt === 0 ? PAUSE_MS : attempt * (last === '429' ? 60_000 : 8000));
    try {
      const response = await fetch(SERVER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'catalog-builder/1.0' },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(String(response.status));
      const json = await response.json();
      if (typeof json.remark === 'string' && /error|timed out/i.test(json.remark)) throw new Error(json.remark.slice(0, 80));
      if (!Array.isArray(json.elements)) throw new Error('réponse illisible');
      return json;
    } catch (error) {
      last = error.cause?.code ?? error.message;
    }
  }
  throw new Error(last);
}
