/**
 * Que trouve-t-on vraiment dans chaque commune de France de plus de 1 000 habitants ? Lit `public/france/` avec le code de l'app.
 *
 *     node scripts/stay/france-verifier.mjs [habitants]
 */
import fs from 'node:fs';
import path from 'node:path';

import { loadApp, ROOT } from './commun.mjs';
import { communes } from './france-cases.mjs';

const app = await loadApp();
const folder = path.join(ROOT, 'public', 'france');
const index = app.readFranceIndex(JSON.parse(fs.readFileSync(path.join(folder, 'index.json'), 'utf8')));
const least = Number(process.argv[2] ?? 1000);
const towns = communes().filter(([, , , , people]) => (people ?? 0) > least).sort((a, b) => a[2] - b[2] || a[3] - b[3]);

const tiles = new Map();
function tile(layer, name) {
  const key = `${layer}/${name}`;
  const known = tiles.get(key) ?? app.readFranceTile(JSON.parse(fs.readFileSync(path.join(folder, `${key}.json`), 'utf8')));
  tiles.delete(key);
  tiles.set(key, known);
  if (tiles.size > 150) tiles.delete(tiles.keys().next().value);
  return known;
}
function part(job, point) {
  let places = [];
  for (const km of app.franceRounds(job)) {
    places = app.francePlaces(app.franceTiles(index, app.layerOf(job), point, km).map((name) => tile(app.layerOf(job), name)), job, point, km);
    if (app.franceEnough(job, places)) break;
  }
  return places;
}

const JOBS = ['visit', 'fun', 'extra', 'eat', 'daily'];
const counts = Object.fromEntries([...JOBS, 'sorties'].map((job) => [job, []]));
const poor = [];
let outside = 0;
for (const [name, region, latitude, longitude, people] of towns) {
  const point = { latitude, longitude };
  if (!app.inFranceCatalog(index, point)) {
    outside += 1;
    continue;
  }
  const found = Object.fromEntries(JOBS.map((job) => [job, part(job, point).length]));
  for (const job of JOBS) counts[job].push(found[job]);
  const outings = found.visit + found.fun + found.extra;
  counts.sorties.push(outings);
  if (outings < 5 || found.eat < 3) poor.push([name, region, people, found]);
}
console.log(towns.length, 'communes de plus de', least, 'habitants,', outside, 'hors du relevé');
for (const [job, list] of Object.entries(counts)) {
  list.sort((a, b) => a - b);
  const at = (share) => list[Math.floor((list.length - 1) * share)];
  console.log(job.padEnd(8), 'sans rien', list.filter((n) => n === 0).length, '· min', at(0), '· 5 %', at(0.05), '· moitié', at(0.5), '· max', at(1));
}
console.log('peu servies :', poor.length);
for (const [name, region, people, found] of poor.slice(0, 40)) console.log(' ', name, `(${region}, ${people})`, JSON.stringify(found));
