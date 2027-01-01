/**
 * Ajoute la cuisine et les régimes d'OpenStreetMap (`src/domain/foodTags.ts`) aux restos DÉJÀ rangés, sans refaire les cases : une seule
 * colonne change. Un nouveau relevé les met tout seul, ce script ne sert qu'aux fichiers d'avant.
 *
 *   FRANCE_CACHE=<relevé de la France> node scripts/stay/regimes.mjs france [dossier public d'où lire]
 *   node scripts/stay/regimes.mjs sejours [dossier public d'où lire]      (demande les étiquettes à OpenStreetMap France, par lots)
 *   MONDE_TABLES=<dossier> node scripts/stay/regimes.mjs monde [dossier public d'où lire]
 *     Le dossier vient d'une lecture de la planète (docs/villes/monde/tables.cpp) : une ligne = « n123 », amenity, cuisine, puis sept régimes (y, o, -).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import { ask, loadApp, ROOT } from './commun.mjs';

const [what, from = path.join(ROOT, 'public')] = process.argv.slice(2);
const LOT = 700;
const TYPES = { node: 'n', way: 'w', relation: 'r' };
const app = await loadApp();

/** Les lettres des goûts restent, la cuisine et les régimes les suivent. */
function complete(rows, foods) {
  let changed = 0;
  for (const row of rows) {
    const codes = `${String(row[5] ?? '').replace(/[^a-z]/g, '')}${foods.get(row[0]) ?? ''}`;
    if (codes === (row[5] ?? '')) continue;
    row[5] = codes;
    changed += 1;
  }
  return changed;
}

/** « n123 » → les signes de sa cuisine et de ses régimes. */
function foodsOf(elements, foods = new Map()) {
  for (const { type, id, tags } of elements) {
    if (!tags || !['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'ice_cream'].includes(tags.amenity)) continue;
    const codes = app.encodeFood(app.foodOf(tags));
    if (codes) foods.set(`${TYPES[type]}${id}`, codes);
  }
  return foods;
}

function save(relative, json, before) {
  const file = path.join(ROOT, 'public', relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const text = JSON.stringify(json);
  fs.writeFileSync(file, text);
  return text.length - before;
}

const total = { files: 0, rows: 0, changed: 0, bytes: 0 };

if (what === 'france') {
  const cache = process.env.FRANCE_CACHE;
  if (!cache) throw new Error('FRANCE_CACHE manque : le dossier du relevé (scripts/stay/france.mjs)');
  const foods = new Map();
  for (const file of fs.readdirSync(cache).filter((name) => name.endsWith('.json.gz'))) foodsOf(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(cache, file)))), foods);
  for (const name of fs.readdirSync(path.join(from, 'france', 'table'))) {
    const text = fs.readFileSync(path.join(from, 'france', 'table', name), 'utf8');
    const tile = JSON.parse(text);
    const changed = complete(tile.eat ?? [], foods);
    total.rows += (tile.eat ?? []).length;
    if (!changed) continue;
    total.files += 1;
    total.changed += changed;
    total.bytes += save(`france/table/${name}`, tile, text.length);
  }
} else if (what === 'sejours') {
  const packs = fs.readdirSync(path.join(from, 'stay')).filter((name) => name.endsWith('.json'));
  const texts = new Map(packs.map((name) => [name, fs.readFileSync(path.join(from, 'stay', name), 'utf8')]));
  const ids = new Set();
  for (const text of texts.values()) for (const [id] of JSON.parse(text).parts?.eat ?? []) if (/^[nwr]\d+$/.test(id)) ids.add(id);
  const list = [...ids].sort();
  const foods = new Map();
  for (let at = 0; at < list.length; at += LOT) {
    const lot = list.slice(at, at + LOT);
    const parts = Object.entries(TYPES).flatMap(([type, letter]) => {
      const some = lot.filter((id) => id[0] === letter).map((id) => id.slice(1));
      return some.length ? [`${type}(id:${some.join(',')});`] : [];
    });
    foodsOf((await ask(`[out:json][timeout:60];(${parts.join('')});out tags;`, { timeoutMs: 90_000 })).elements, foods);
    console.log(Math.min(at + LOT, list.length), '/', list.length, foods.size);
  }
  for (const [name, text] of texts) {
    const pack = JSON.parse(text);
    const changed = complete(pack.parts?.eat ?? [], foods);
    total.rows += (pack.parts?.eat ?? []).length;
    if (!changed) continue;
    total.files += 1;
    total.changed += changed;
    total.bytes += save(`stay/${name}`, pack, text.length);
  }
} else if (what === 'monde') {
  const cache = process.env.MONDE_TABLES;
  if (!cache) throw new Error('MONDE_TABLES manque : le dossier des restos lus dans la planète');
  const DIETS = ['vegetarian', 'vegan', 'gluten_free', 'lactose_free', 'dairy_free', 'halal', 'kosher'];
  const SAID = { y: 'yes', o: 'only' };
  const foods = new Map();
  for (const file of fs.readdirSync(cache).filter((name) => /^p\d+$/.test(name))) {
    const elements = [];
    for (const line of fs.readFileSync(path.join(cache, file), 'utf8').split('\n')) {
      const [id, amenity, cuisine, ...diets] = line.split('\t');
      if (!amenity) continue;
      const tags = { amenity, ...(cuisine ? { cuisine } : {}) };
      diets.forEach((value, index) => { if (SAID[value]) tags[`diet:${DIETS[index]}`] = SAID[value]; });
      elements.push({ type: Object.keys(TYPES).find((type) => TYPES[type] === id[0]), id: id.slice(1), tags });
    }
    foodsOf(elements, foods);
  }
  console.log(foods.size, 'restos à la cuisine ou aux régimes connus');
  for (const name of fs.readdirSync(path.join(from, 'monde', 'table'))) {
    const text = fs.readFileSync(path.join(from, 'monde', 'table', name), 'utf8');
    const tile = JSON.parse(text);
    const changed = complete(tile.eat ?? [], foods);
    total.rows += (tile.eat ?? []).length;
    if (!changed) continue;
    total.files += 1;
    total.changed += changed;
    total.bytes += save(`monde/table/${name}`, tile, text.length);
  }
} else throw new Error('france, sejours ou monde ?');

console.log(total);
