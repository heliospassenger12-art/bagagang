/**
 * Le catalogue du séjour de TOUTE la France, par cases : `public/france/`. Dans chaque commune, l'app a alors ses visites, restos,
 * loisirs, stades et commerces sans rien demander aux serveurs gratuits d'OpenStreetMap, souvent saturés.
 *
 *     FRANCE_CACHE=… node scripts/stay/france.mjs relever    lit OpenStreetMap case par case (environ une heure, relançable)
 *     FRANCE_CACHE=… node scripts/stay/france.mjs ranger     écrit les fichiers de l'app
 *
 * Une demande par case d'un demi-degré où il y a une commune, coupée en quatre si elle est trop lourde. Serveur d'OpenStreetMap
 * France, deux demandes à la fois au plus. Les étiquettes et la lecture sont celles de l'app. © contributeurs OpenStreetMap (ODbL).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import { ask, FRESH_MS, loadApp, ROOT } from './commun.mjs';
import { relevees } from './france-cases.mjs';
import { writeTiles } from './france-ranger.mjs';

const CACHE = process.env.FRANCE_CACHE;
if (!CACHE) throw new Error('FRANCE_CACHE : un dossier hors du dépôt');
const app = await loadApp();

/** Tout ce que les parties du catalogue demandent, en une fois. Un commerce sans nom reste utile, le reste a un nom. */
function query([south, west, north, east]) {
  const named = [...Object.entries(app.CATALOG_FILTERS).filter(([key]) => key !== 'regionalFood').flatMap(([, list]) => list), ...app.VENUE_FILTERS.known, ...app.VENUE_FILTERS.other, ...app.GUIDE_FILTERS.guides, ...app.GUIDE_FILTERS.agencies];
  const daily = Object.values(app.DAILY_FILTERS).flat();
  const parts = [...new Set(named)].map((filter) => `nwr${filter}["name"];`).concat(daily.map((filter) => `nwr${filter};`));
  return `[out:json][timeout:170][bbox:${south},${west},${north},${east}];(${parts.join('')});out center tags qt;`;
}

const fileOf = (box) => path.join(CACHE, `${box.join('_')}.json.gz`);

async function read(box, depth = 0) {
  const file = fileOf(box);
  if (fs.existsSync(file) && Date.now() - fs.statSync(file).mtimeMs < FRESH_MS) return 0;
  const [south, west, north, east] = box;
  if (fs.existsSync(`${file}.coupe`)) return split();
  try {
    const { elements } = await ask(query(box), { timeoutMs: 180_000, attempts: depth < 3 ? 2 : 4 });
    fs.writeFileSync(`${file}.tmp`, zlib.gzipSync(JSON.stringify(elements)));
    fs.renameSync(`${file}.tmp`, file);
    return elements.length;
  } catch (error) {
    if (depth >= 3) throw error;
    console.log(box.join(','), 'trop lourd ou refusé :', error.message);
    fs.writeFileSync(`${file}.coupe`, '');
    return split();
  }
  async function split() {
    const lat = (south + north) / 2;
    const lon = (west + east) / 2;
    let sum = 0;
    for (const part of [[south, west, lat, lon], [south, lon, lat, east], [lat, west, north, lon], [lat, lon, north, east]]) {
      const found = await read(part, depth + 1);
      sum += found;
    }
    return sum;
  }
}

async function relever() {
  fs.mkdirSync(CACHE, { recursive: true });
  const boxes = relevees();
  let next = 0;
  let sum = 0;
  let failed = 0;
  async function worker() {
    for (;;) {
      const row = next;
      next += 1;
      if (row >= boxes.length) return;
      try {
        const found = await read(boxes[row]);
        sum += found;
      } catch (error) {
        failed += 1;
        console.log(boxes[row].join(','), 'ÉCHEC', error.message);
      }
      if (row % 10 === 0) console.log(row, '/', boxes.length, 'cases,', sum, 'lieux', new Date().toISOString().slice(11, 19));
    }
  }
  await Promise.all([worker(), worker()]);
  console.log('fini :', sum, 'lieux,', failed, 'cases à relancer');
}

if (process.argv[2] === 'relever') await relever();
else if (process.argv[2] === 'ranger') writeTiles(app, CACHE, ROOT);
else console.log('relever ou ranger ?');
