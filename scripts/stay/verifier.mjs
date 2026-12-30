/**
 * Que trouve-t-on vraiment dans chaque ville de plus de 1 000 habitants ? Lit `public/france/` ou `public/monde/` avec le code de l'app.
 *
 *     node scripts/stay/verifier.mjs france [habitants]
 *     node scripts/stay/verifier.mjs monde [habitants] [une ville sur…]
 */
import fs from 'node:fs';
import path from 'node:path';

import { loadApp, ROOT } from './commun.mjs';
import { communes, villes } from './france-cases.mjs';

const app = await loadApp();
const region = process.argv[2] === 'monde' ? 'monde' : 'france';
const folder = path.join(ROOT, 'public', region);
const index = app.readSiteIndex(JSON.parse(fs.readFileSync(path.join(folder, 'index.json'), 'utf8')));
const least = Number(process.argv[3] ?? 1000);
const towns = (region === 'france' ? communes() : villes()).filter(([, , , , people], row) => (people ?? 0) >= least && row % Number(process.argv[4] ?? 1) === 0).sort((a, b) => a[2] - b[2] || a[3] - b[3]);

const tiles = new Map();
function tile(layer, name) {
  const key = `${layer}/${name}`;
  const known = tiles.get(key) ?? app.readSiteTile(JSON.parse(fs.readFileSync(path.join(folder, `${key}.json`), 'utf8')));
  tiles.delete(key);
  tiles.set(key, known);
  if (tiles.size > 150) tiles.delete(tiles.keys().next().value);
  return known;
}
function part(job, point) {
  let places = [];
  for (const km of app.siteRounds(job)) {
    places = app.sitePlaces(app.siteTiles(index, app.layerOf(job), point, km).map((name) => tile(app.layerOf(job), name)), job, point, km);
    if (app.siteEnough(job, places, point, km)) break;
  }
  return places;
}

const JOBS = ['visit', 'fun', 'extra', 'eat', 'daily'];
const counts = Object.fromEntries([...JOBS, 'sorties'].map((job) => [job, []]));
const poor = [];
let outside = 0;
for (const [name, area, latitude, longitude, people] of towns) {
  const point = { latitude, longitude };
  if (!app.inSiteCatalog(index, point)) {
    outside += 1;
    continue;
  }
  const found = Object.fromEntries(JOBS.map((job) => [job, part(job, point).length]));
  for (const job of JOBS) counts[job].push(found[job]);
  const outings = found.visit + found.fun + found.extra;
  counts.sorties.push(outings);
  if (outings < 5 || found.eat < 3) poor.push([name, area, people, found]);
}
console.log(towns.length, 'villes de plus de', least, 'habitants,', outside, 'hors du relevé');
for (const [job, list] of Object.entries(counts)) {
  list.sort((a, b) => a - b);
  const at = (share) => list[Math.floor((list.length - 1) * share)];
  console.log(job.padEnd(8), 'sans rien', list.filter((n) => n === 0).length, '· min', at(0), '· 5 %', at(0.05), '· moitié', at(0.5), '· max', at(1));
}
console.log('peu servies :', poor.length);
const groups = {};
for (const [, area] of poor) groups[area] = (groups[area] ?? 0) + 1;
console.log(JSON.stringify(Object.fromEntries(Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 30))));
for (const [name, area, people, found] of poor.slice(0, 12)) console.log(' ', name, `(${area}, ${people})`, JSON.stringify(found));
