/** Range le relevé de la France en petites cases pour l'app : `public/france/` (index, `sorties/`, `table/`). */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import { isClosed } from './commun.mjs';
import { anyOf } from './filtres.mjs';
import { relevees } from './france-cases.mjs';

/** Au-delà, une case est coupée en quatre : sur un téléphone, chaque lecture reste légère. */
const MOST_BYTES = { sorties: 400_000, table: 220_000 };
const DEEPEST = 9;

/** Les familles d'étiquettes de chaque partie, et la façon de les lire dans l'app. */
export function readers(app) {
  const { CATALOG_FILTERS: known, DAILY_FILTERS: daily, GUIDE_FILTERS: guides, VENUE_FILTERS: venues } = app;
  const of = (job, layer, mode, ...lists) => ({ job, layer, mode, wanted: anyOf(lists.flat()) });
  return [
    of('visit', 'sorties', 'places', known.sights, known.gardens, known.funParks, known.water),
    of('fun', 'sorties', 'places', known.leisure, known.gyms, known.everyday, known.snow),
    of('sport', 'sorties', 'venues', venues.known, venues.other),
    of('extra', 'sorties', 'places', known.thrills, known.kids, known.dogParks),
    of('guide', 'sorties', 'guides', guides.guides, guides.agencies),
    of('eat', 'table', 'places', known.food),
    of('daily', 'table', 'daily', Object.values(daily).flat()),
  ];
}

/** Coupe une case tant qu'elle est trop lourde. `rows` : [partie, ligne, texte de la ligne]. */
export function cut(name, box, rows, most, write, depth = 0) {
  const size = rows.reduce((sum, row) => sum + row[2].length + 1, 0);
  if (size <= most || depth >= DEEPEST) return write(name, rows);
  const { south, west, size: side } = box;
  const half = side / 2;
  const parts = [[], [], [], []];
  for (const row of rows) parts[(row[1][3] >= south + half ? 2 : 0) + (row[1][4] >= west + half ? 1 : 0)].push(row);
  parts.forEach((part, quarter) => {
    if (part.length === 0) return;
    const box4 = { south: south + (quarter >= 2 ? half : 0), west: west + (quarter % 2 ? half : 0), size: half };
    cut(depth === 0 ? `${name}-${quarter}` : `${name}${quarter}`, box4, part, most, write, depth + 1);
  });
}

function rawFiles(cache, box) {
  const file = path.join(cache, `${box.join('_')}.json.gz`);
  if (fs.existsSync(file)) return [file];
  if (!fs.existsSync(`${file}.coupe`)) return null;
  const [south, west, north, east] = box;
  const lat = (south + north) / 2;
  const lon = (west + east) / 2;
  const parts = [[south, west, lat, lon], [south, lon, lat, east], [lat, west, north, lon], [lat, lon, north, east]].map((part) => rawFiles(cache, part));
  return parts.includes(null) ? null : parts.flat();
}

export function writeTiles(app, cache, root) {
  const out = path.join(root, 'public', 'france');
  const jobs = readers(app);
  const cells = new Map();
  const missing = [];
  let oldest = Infinity;
  const seen = Object.fromEntries(jobs.map(({ job }) => [job, new Set()]));
  const known = new Set(relevees().map(([south, west]) => `${south}_${west}`));
  for (const box of relevees()) {
    const files = rawFiles(cache, box);
    if (!files) {
      missing.push(box.join(','));
      known.delete(`${box[0]}_${box[1]}`);
      continue;
    }
    for (const file of files) {
      oldest = Math.min(oldest, fs.statSync(file).mtimeMs);
      const elements = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
      for (const { job, layer, mode, wanted } of jobs) {
        const found = elements.filter((one) => one.tags && wanted(one.tags));
        for (const place of app.placesFromOverpass({ elements: found }, mode)) {
          if (seen[job].has(place.id)) continue;
          seen[job].add(place.id);
          // Le centre d'un grand lieu peut tomber dans la case d'à côté.
          const cell = app.siteCell(place.latitude, place.longitude, app.FRANCE_CELL);
          const row = app.encodeCatalogPlace(place);
          if (isClosed(row)) continue;
          // Une adresse e-mail écrite par erreur dans une autre case de la fiche n'a rien à faire ici.
          const text = JSON.stringify(row);
          if (/@|%40|(?:g|hot)mail(?:\.|com|fr)/i.test(text)) continue;
          const key = `${layer}/${cell}`;
          const list = cells.get(key) ?? [];
          list.push([job, row, text]);
          cells.set(key, list);
        }
      }
    }
  }
  fs.rmSync(out, { recursive: true, force: true });
  const names = { sorties: [], table: [] };
  let bytes = 0;
  let biggest = 0;
  const counts = Object.fromEntries(jobs.map(({ job }) => [job, 0]));
  for (const layer of Object.keys(names)) fs.mkdirSync(path.join(out, layer), { recursive: true });
  for (const [key, rows] of cells) {
    const [layer, cell] = key.split('/');
    if (!known.has(cell)) continue;
    const [south, west] = cell.split('_').map(Number);
    cut(cell, { south, west, size: app.FRANCE_CELL }, rows, MOST_BYTES[layer], (name, part) => {
      const tile = {};
      for (const [job, row] of part.sort((a, b) => (a[1][0] < b[1][0] ? -1 : 1))) {
        (tile[job] ??= []).push(row);
        counts[job] += 1;
      }
      const text = JSON.stringify(tile);
      fs.writeFileSync(path.join(out, layer, `${name}.json`), text);
      names[layer].push(name);
      bytes += text.length;
      biggest = Math.max(biggest, text.length);
    });
  }
  const index = { at: new Date(oldest).toISOString(), cells: [...known].sort(), sorties: names.sorties.sort(), table: names.table.sort() };
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index));
  console.log(counts, (bytes / 1e6).toFixed(1), 'Mo,', names.sorties.length, '+', names.table.length, 'fichiers, le plus gros', Math.round(biggest / 1000), 'Ko');
  if (missing.length) console.log('cases non relevées :', missing.length, missing.slice(0, 5));
}
