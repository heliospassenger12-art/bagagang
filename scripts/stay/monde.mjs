/**
 * Le catalogue du séjour du MONDE ENTIER, par cases : `public/monde/` (la France a le sien, sans rien laisser : `france.mjs`).
 *
 *     MONDE_GEO=… node scripts/stay/monde.mjs          écrit les fichiers de l'app
 *     MONDE_GEO=… node scripts/stay/monde.mjs mesurer  dit seulement ce que cela pèserait
 *
 * `MONDE_GEO` : les lieux tirés de la planète OpenStreetMap, une case de quatre degrés par fichier (docs/villes/monde/). Lecture : celle de
 * l'app. Là où il y a trop de lieux pour un téléphone, chaque genre garde les mieux décrits de chaque kilomètre carré (nom lisible,
 * horaires, site, téléphone) : jamais « les meilleurs ». © contributeurs OpenStreetMap (ODbL).
 */
import { fork } from 'node:child_process';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

import { isClosed, loadApp, ROOT } from './commun.mjs';
import { relevees } from './france-cases.mjs';
import { cut, readers } from './france-ranger.mjs';

const GEO = process.env.MONDE_GEO;
if (!GEO) throw new Error('MONDE_GEO : le dossier des lieux tirés de la planète');
const OUT = path.join(ROOT, 'public', 'monde');
/** Date de la planète lue. */
const AT = process.env.MONDE_AT ?? '2026-12-21T00:00:00.000Z';
const MEASURE = process.argv.includes('mesurer');
const MOST_BYTES = { sorties: 300_000, table: 200_000 };
/** Au plus tant par genre et par kilomètre carré ; un genre absent d'ici n'est jamais trié. */
const DENSE = {
  restaurant: 6, pizzeria: 2, streetFood: 1, gelateria: 1, cafe: 2, bar: 2,
  supermarket: 1, grocery: 1, bakery: 1, pharmacy: 1, vet: 1, petShop: 1,
  park: 1, playground: 1, gym: 1, church: 2, travelAgency: 1, library: 1, viewpoint: 3, monument: 8, experience: 6, themedShop: 2, iceRink: 1, cinema: 2, spa: 1, museum: 8,
  ...JSON.parse(process.env.MONDE_DENSE ?? '{}'),
};
const BARE = 2;
const LATIN = /[A-Za-z\u00c0-\u024f\u1e00-\u1eff]/;
const SMALL = 0.5;

/** Loin de toute ville, seuls restent les lieux dont une encyclopédie parle. */
const NEAR_KM = 30;
/** Un lac sans fiche, au milieu de nulle part, n'est pas une idée de sortie (le Canada en a des centaines de milliers). */
const LAKE_KM = 6;

/** Les villes de l'app, pour savoir ce qui est près de l'une d'elles. */
function townsNear() {
  const cells = new Map();
  const folder = path.join(ROOT, 'public', 'villes');
  for (const name of fs.readdirSync(folder))
    for (const [, , , lat, lon] of JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'))) {
      const key = `${Math.floor(lat * 2)}_${Math.floor(lon * 2)}`;
      const list = cells.get(key) ?? [];
      list.push(lat, lon);
      cells.set(key, list);
    }
  return (lat, lon, km) => {
    const shrink = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
    const wide = Math.ceil((km / 111 / shrink) * 2);
    for (let y = Math.floor(lat * 2) - 1; y <= Math.floor(lat * 2) + 1; y += 1)
      for (let x = Math.floor(lon * 2) - wide; x <= Math.floor(lon * 2) + wide; x += 1) {
        const list = cells.get(`${y}_${x}`) ?? [];
        for (let at = 0; at < list.length; at += 2) if (Math.hypot(list[at] - lat, (list[at + 1] - lon) * shrink) * 111 < km) return true;
      }
    return false;
  };
}

/** Ce qui ne sert à rien sur la fiche : une enseigne déjà dans le nom, le suivi publicitaire d'une adresse, le site d'une chaîne d'épiceries. */
function light(place, job) {
  const brand = place.brand && place.name.toLowerCase().includes(place.brand.toLowerCase()) && place.kind !== 'themedShop' ? null : place.brand;
  const website = job === 'daily' && !['pharmacy', 'vet'].includes(place.kind) ? undefined : place.website?.replace(/[?&](utm_|fbclid|gclid|y_source|cm_mmc|source=|ref=).*$/i, '').replace(/#$/, '');
  return { ...place, brand, website: website && website.length <= 110 ? website : undefined };
}

const told = (place) =>
  (LATIN.test(place.name) ? 4 : 0) + (place.wikidata ? 3 : 0) + (place.hours ? 2 : 0) + (place.website ? 2 : 0) + (place.phone ? 1 : 0) + (place.address ? 1 : 0) + (place.themes.includes('localFood') ? 1 : 0);

function thin(places) {
  const groups = new Map();
  for (const place of places) {
    const step = 0.009 / Math.max(0.05, Math.cos((place.latitude * Math.PI) / 180));
    const key = `${place.kind}|${Math.floor(place.latitude / 0.009)}|${Math.floor(place.longitude / step)}`;
    const group = groups.get(key);
    if (group) group.push(place);
    else groups.set(key, [place]);
  }
  return [...groups.values()].flatMap((group) => {
    const most = DENSE[group[0].kind] ?? Infinity;
    if (most === Infinity || group.length < 2) return group;
    // Un nom et rien d'autre : un ou deux suffisent, quand ils sont voisins.
    return group.sort((a, b) => told(b) - told(a) || (a.id < b.id ? -1 : 1)).slice(0, most).filter((place, row) => row < BARE || told(place) > 4);
  });
}

async function work() {
  const app = await loadApp();
  const jobs = readers(app);
  const near = townsNear();
  const france = new Set(relevees().map(([south, west]) => `${south}_${west}`));
  // Au cœur de la France, son propre catalogue répond toujours ; près de la frontière, une ville voisine a besoin des deux côtés.
  const inside = (lat, lon) => [-0.45, 0, 0.45].every((dy) => [-0.45, 0, 0.45].every((dx) => france.has(app.siteCell(lat + dy, lon + dx, app.FRANCE_CELL))));
  process.on('message', (cell) => {
    if (cell === null) process.exit(0);
    const small = new Map();
    for (const line of fs.readFileSync(path.join(GEO, `${cell}.jsonl`), 'utf8').split('\n')) {
      if (!line) continue;
      const [kind, id, lat, lon, tags] = line.split('\t');
      const y = Number(lat);
      const x = Number(lon);
      if (y > -22 && y < 52 && inside(y, x)) continue;
      const key = app.siteCell(y, x, SMALL);
      const list = small.get(key) ?? [];
      list.push({ type: kind === 'n' ? 'node' : kind === 'w' ? 'way' : 'relation', id: Number(id), lat: y, lon: x, tags: JSON.parse(tags) });
      small.set(key, list);
    }
    const layers = { sorties: [], table: [] };
    const seen = {};
    for (const elements of small.values())
      for (const { job, layer, mode, wanted } of jobs) {
        const found = app.placesFromOverpass({ elements: elements.filter((one) => wanted(one.tags)) }, mode).filter((place) => place.wikidata || near(place.latitude, place.longitude, place.kind === 'swimming' ? LAKE_KM : NEAR_KM));
        seen[job] = (seen[job] ?? 0) + found.length;
        for (const place of thin(found)) {
          const row = app.encodeCatalogPlace(light(place, job));
          if (isClosed(row)) continue;
          const text = JSON.stringify(row);
          // Une adresse e-mail écrite par erreur dans une autre case de la fiche n'a rien à faire ici.
          if (/@|%40|(?:g|hot)mail/i.test(text)) continue;
          layers[layer].push([job, row, text]);
        }
      }
    const [south, west] = cell.split('_').map(Number);
    const names = { sorties: [], table: [] };
    const kept = {};
    const bytes = { sorties: 0, table: 0 };
    for (const [layer, rows] of Object.entries(layers))
      if (rows.length)
        cut(cell, { south, west, size: app.WORLD_CELL }, rows, MOST_BYTES[layer], (name, part) => {
          const tile = {};
          for (const [job, row] of part.sort((a, b) => (a[1][0] < b[1][0] ? -1 : 1))) {
            (tile[job] ??= []).push(row);
            const line = `${job}:${row[2]}`;
            kept[line] = (kept[line] ?? 0) + 1;
          }
          const text = JSON.stringify(tile);
          bytes[layer] += Buffer.byteLength(text);
          names[layer].push(name);
          if (!MEASURE) fs.writeFileSync(path.join(OUT, layer, `${name}.json`), text);
        });
    process.send({ names, kept, seen, bytes });
  });
  process.send('prêt');
}

async function main() {
  if (!MEASURE) {
    fs.rmSync(OUT, { recursive: true, force: true });
    for (const layer of ['sorties', 'table']) fs.mkdirSync(path.join(OUT, layer), { recursive: true });
  }
  const cells = fs.readdirSync(GEO).filter((name) => name.endsWith('.jsonl')).map((name) => [name.slice(0, -6), fs.statSync(path.join(GEO, name)).size]).sort((a, b) => b[1] - a[1]).map(([cell]) => cell);
  const index = { at: AT, world: true, sorties: [], table: [] };
  const kept = {};
  const seen = {};
  const bytes = { sorties: 0, table: 0 };
  const add = (to, from) => Object.entries(from).forEach(([key, count]) => { to[key] = (to[key] ?? 0) + count; });
  let done = 0;
  await Promise.all([1, 2, 3, 4].map(() => new Promise((resolve, reject) => {
    const child = fork(process.argv[1], ['ouvrier', process.argv[2] ?? ''], { execArgv: ['--max-old-space-size=3500'] });
    child.on('message', (answer) => {
      if (answer !== 'prêt') {
        for (const layer of ['sorties', 'table']) index[layer].push(...answer.names[layer]);
        add(kept, answer.kept);
        add(seen, answer.seen);
        add(bytes, answer.bytes);
        done += 1;
      }
      child.send(cells.shift() ?? null);
    });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ouvrier arrêté : ${code}`))));
  })));
  index.sorties.sort();
  index.table.sort();
  if (!MEASURE) fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
  console.log(done, 'cases ;', index.sorties.length, '+', index.table.length, 'fichiers ;', JSON.stringify(bytes));
  console.log('trouvés', JSON.stringify(seen));
  console.log('gardés', Object.values(kept).reduce((a, b) => a + b, 0), JSON.stringify(Object.fromEntries(Object.entries(kept).sort((a, b) => b[1] - a[1]))));
}

if (process.argv[2] === 'ouvrier') await work();
else await main();
