/**
 * Ajoute les stades et salles de `docs/stades/stades.json` (Wikidata) à la partie « stades » des fichiers livrés : `public/france/`,
 * `public/monde/` et `public/stay/`. OpenStreetMap range souvent un vrai stade parmi les « centres sportifs » : il manquait à Annecy.
 *
 *     node scripts/stay/stades.mjs        à relancer après `france.mjs ranger`, `monde.mjs` ou `preparer.mjs` ; le refaire ne change rien
 *
 * Un stade déjà connu d'OpenStreetMap n'est pas doublé : on complète seulement ce qui lui manque.
 */
import fs from 'node:fs';
import path from 'node:path';

import { loadApp, ROOT } from './commun.mjs';

const app = await loadApp();
const STADIUMS = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'stades', 'stades.json'), 'utf8'));
const NEAR_KM = 20;
/** Mots qui ne distinguent pas un stade d'un autre. */
const COMMON = new Set('stade stadium stadion stadio estadio estadi arena park parc parque field ground center centre complex palais palacio sports sport sportif sportpark hall de des du la le les the of and municipal national stadi'.split(' '));
const words = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1 && !COMMON.has(word));
const meters = (one, two) => app.haversineMeters({ latitude: one[3], longitude: one[4] }, { latitude: two[3], longitude: two[4] });

const known = STADIUMS.map(([id, name, latitude, longitude, capacity, sports, website]) => [`q${id.slice(1)}`, name.slice(0, 80), 'stadium', latitude, longitude, 't', '', '', '', id, '', '', website.replace(/^http:/, 'https:'), sports, capacity]);
/** Rangés par degré, pour ne comparer que les voisins. */
const byDegree = new Map();
const degree = (latitude, longitude) => `${Math.floor(latitude)}_${Math.floor(longitude)}`;
for (const row of known) byDegree.set(degree(row[3], row[4]), [...(byDegree.get(degree(row[3], row[4])) ?? []), row]);

const same = (row, stadium) => {
  if (row[9] === stadium[9]) return true;
  const away = meters(row, stadium);
  if (away > 700) return false;
  const theirs = words(stadium[1]);
  return words(row[1]).some((word) => theirs.includes(word)) || (!row[9] && away < 150);
};

/** Les lignes « stades » d'un fichier avec celles de Wikidata : complétées, puis ajoutées. */
function merged(rows, stadiums) {
  const own = rows.filter((row) => !String(row[0]).startsWith('q')).map((row) => [...row]);
  const added = [];
  for (const stadium of stadiums) {
    const twin = own.filter((row) => same(row, stadium)).sort((a, b) => Number(b[9] === stadium[9]) - Number(a[9] === stadium[9]) || meters(a, stadium) - meters(b, stadium))[0];
    if (!twin) {
      added.push(stadium);
      continue;
    }
    while (twin.length < 15) twin.push(twin.length === 14 ? 0 : '');
    for (const at of [9, 12, 13, 14]) twin[at] ||= stadium[at];
  }
  return [...own, ...added];
}

function write(file, json) {
  fs.writeFileSync(file, JSON.stringify(json));
}

for (const region of ['france', 'monde']) {
  const folder = path.join(ROOT, 'public', region);
  const raw = JSON.parse(fs.readFileSync(path.join(folder, 'index.json'), 'utf8'));
  const index = app.readSiteIndex(raw);
  const names = new Set(raw.sorties);
  const groups = new Map();
  for (const row of known) {
    const cell = app.siteCell(row[3], row[4], index.size);
    if (index.cells && !index.cells.has(cell)) continue;
    let name = names.has(cell) ? cell : (raw.sorties.find((one) => one.startsWith(`${cell}-`) && holds(app.tileBox(one, index.size), row)) ?? null);
    // Case coupée dont ce quart n'existe pas, ou case sans aucune sortie : un nouveau petit fichier.
    if (!name) {
      name = cell;
      for (let quarters = ''; raw.sorties.some((one) => one.startsWith(`${name}${quarters ? '' : '-'}`)); ) {
        const quarter = [0, 1, 2, 3].find((one) => holds(app.tileBox(`${cell}-${quarters}${one}`, index.size), row));
        quarters += quarter;
        name = `${cell}-${quarters}`;
      }
      raw.sorties.push(name);
      names.add(name);
      write(path.join(folder, 'sorties', `${name}.json`), {});
    }
    groups.set(name, [...(groups.get(name) ?? []), row]);
  }
  let before = 0;
  let after = 0;
  for (const name of raw.sorties) {
    const file = path.join(folder, 'sorties', `${name}.json`);
    const tile = JSON.parse(fs.readFileSync(file, 'utf8'));
    const rows = tile.sport ?? [];
    const next = merged(rows, groups.get(name) ?? []);
    before += rows.length;
    after += next.length;
    if (JSON.stringify(next) !== JSON.stringify(rows)) write(file, { ...tile, sport: next });
  }
  raw.sorties.sort();
  write(path.join(folder, 'index.json'), raw);
  console.log(region, ':', before, 'stades avant,', after, 'après');
}

function holds({ south, west, size }, row) {
  return row[3] >= south && row[3] < south + size && row[4] >= west && row[4] < west + size;
}

const packs = path.join(ROOT, 'public', 'stay');
let more = 0;
for (const file of fs.readdirSync(packs).filter((one) => one.endsWith('.json'))) {
  const [latitude, longitude] = file.slice(0, -5).split(',').map(Number);
  const pack = JSON.parse(fs.readFileSync(path.join(packs, file), 'utf8'));
  const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].flatMap((dx) => byDegree.get(degree(latitude + dy, longitude + dx)) ?? []));
  const near = around.filter((row) => app.haversineMeters({ latitude, longitude }, { latitude: row[3], longitude: row[4] }) <= NEAR_KM * 1000);
  const next = merged(pack.parts.sport, near);
  more += next.length - pack.parts.sport.length;
  if (JSON.stringify(next) !== JSON.stringify(pack.parts.sport)) write(path.join(packs, file), { ...pack, parts: { ...pack.parts, sport: next } });
}
console.log('destinations préparées :', more, 'stades de plus');
