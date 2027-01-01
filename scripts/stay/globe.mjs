/**
 * Ce que le globe montre entre la Terre entière et la rue : `public/globe/` (`src/domain/globeFill.ts`).
 *
 *     node scripts/stay/globe.mjs            à relancer après tout ce qui change public/{lieux,france,monde,villes}
 *
 * Rien de nouveau : les lieux connus (`public/lieux`), les plages, parcs et sorties des catalogues et les villes de l'app, rangés par étages.
 * Chaque case garde, par famille, ses lieux les plus connus ; sans fiche dans une encyclopédie, les mieux décrits. Jamais « les meilleurs ».
 */
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

import { loadApp, ROOT } from './commun.mjs';

const PUBLIC = path.join(ROOT, 'public');
const OUT = path.join(PUBLIC, 'globe');
const app = await loadApp();
const { FAMILY_OF_KIND, PLACE_FAMILIES, FILL_TIERS, fillTile, onGlobe, readSight } = app;
const read = (...name) => JSON.parse(fs.readFileSync(path.join(PUBLIC, ...name), 'utf8'));
const list = (...name) => fs.readdirSync(path.join(PUBLIC, ...name));

/** Une plage ou un parc d'attractions est lu bien moins souvent qu'un monument : sans ce coup de pouce, on n'en verrait pas un de loin. */
const LIFTED = new Set(['water', 'fun', 'food']);
const lifted = (weight, family) => (LIFTED.has(family) ? weight + Math.min(35, 3 * weight) : family === 'out' ? weight / 2 : weight);
/** Pas de loin : aucune idée à mettre en avant (docs/villes/pays.py, NOT_PUSHED). De plus près, la carte dit ce qui existe. */
const NOT_PUSHED = new Set((/NOT_PUSHED = set\('([A-Z ]+)'/.exec(fs.readFileSync(path.join(ROOT, 'docs', 'villes', 'pays.py'), 'utf8'))?.[1] ?? '').split(' ').filter(Boolean));
if (NOT_PUSHED.size < 10) throw new Error('NOT_PUSHED illisible dans docs/villes/pays.py');
const LATIN = /[A-Za-z\u00c0-\u024f]{2}/;
/** « Plage », « Beach » : un nom qui n'en est pas un. */
const PLAIN = /^(la |the |le )?(petite |grande )?(plage|beach|strand|playa|praia|spiaggia|plaja|plaża|pla[zž]a|stranda|port|harbou?r|marina|parking|acc[èe]s plage|badestelle|baignade|piscine|zoo|museum|mus[ée]e|point de vue|viewpoint|mirador|aire de jeux?)$/i;
/** Une plage que l'on ne peut pas choisir, ou un poste de secours. */
const CLOSED_OFF = /\bpriv(é|e|ée|ee|ate|ado|ada|ato|ata)\b|poste de secours/i;
const plain = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// ---- Lieux
const places = [];
const byName = new Map();
const known = new Set();
const keep = (one) => {
  const key = `${plain(one.name)}|`;
  const y = Math.floor(one.lat * 50);
  const x = Math.floor(one.lon * 50);
  for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if (byName.has(`${key}${y + dy}|${x + dx}`)) return;
  byName.set(`${key}${y}|${x}`, true);
  places.push(one);
};
for (const file of list('lieux'))
  for (const row of read('lieux', file)) {
    const sight = readSight(row);
    // Les stations de ski ont leur pastille.
    if (!sight || known.has(row[1]) || row[0] === 'ski') continue;
    known.add(row[1]);
    const family = FAMILY_OF_KIND[sight.place.kind];
    keep({ code: row[0], id: row[1], name: row[2], lat: row[3], lon: row[4], family, weight: lifted(row[5], family) });
  }
const sights = places.length;

/** Par famille, tous les points : pour compter ce qu'une ville a autour d'elle. */
const STEP = 0.1;
const cells = Object.fromEntries(PLACE_FAMILIES.map((family) => [family, new Map()]));
const count = (family, lat, lon) => {
  const key = Math.floor(lat / STEP) * 10_000 + Math.floor(lon / STEP);
  const points = cells[family].get(key);
  if (points) points.push(lat, lon);
  else cells[family].set(key, [lat, lon]);
};
/** Les familles que l'on voit de loin par leurs lieux ; les restos et les sorties, par le nombre qu'en a chaque ville. */
const SEEN = new Set(['water', 'fun', 'museums', 'nature', 'sights']);
const PARKS = new Set(['themePark', 'waterPark', 'zoo', 'aquarium']);
const seen = new Set();
const totals = Object.fromEntries(PLACE_FAMILIES.map((family) => [family, 0]));
const more = [];
for (const country of ['france', 'monde'])
  for (const layer of ['sorties', 'table'])
    for (const file of list(country, layer))
      for (const rows of Object.values(read(country, layer, file)))
        for (const row of rows) {
          const [id, name, kind, lat, lon] = row;
          const family = FAMILY_OF_KIND[kind];
          if (!family || !onGlobe(kind) || seen.has(id)) continue;
          seen.add(id);
          totals[family] += 1;
          count(family, lat, lon);
          const wiki = row[9];
          if (!SEEN.has(family) || (wiki && known.has(wiki)) || PLAIN.test(name.trim()) || CLOSED_OFF.test(name) || !LATIN.test(name)) continue;
          const told = (wiki ? 2 : 0) + (row[12] ? 1 : 0) + (row[6] ? 0.5 : 0);
          // Un square ou une chapelle sans fiche ni site : on les verra dans la rue, pas d'en haut.
          if (['sights', 'nature', 'museums'].includes(family) && told < (kind === 'museum' ? 1 : 2) && kind !== 'golf') continue;
          // Sous « Plages », de loin : des plages. Les ports et les loueurs de bateaux attendent la rue.
          if (family === 'water' && kind !== 'beach' && kind !== 'swimming') continue;
          if (family === 'fun' && !PARKS.has(kind) && told < 1) continue;
          more.push({ code: `.${kind}`, id, name: name.slice(0, 80), lat, lon, family, weight: lifted(0.5 + told, family) });
        }
more.sort((a, b) => b.weight - a.weight);
more.forEach(keep);

// ---- Villes
const towns = list('villes').flatMap((file) => read('villes', file));
const uniqueTowns = [...new Map(towns.map((row) => [`${row[0]}|${row[3]}|${row[4]}`, row])).values()].sort((a, b) => b[5] - a[5]);
const KM = 111.19;
const around = (family, lat, lon) => {
  const shrink = Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  const wide = app.TOWN_KM / KM;
  let found = 0;
  for (let y = Math.floor((lat - wide) / STEP); y <= Math.floor((lat + wide) / STEP); y += 1)
    for (let x = Math.floor((lon - wide / shrink) / STEP); x <= Math.floor((lon + wide / shrink) / STEP); x += 1) {
      const points = cells[family].get(y * 10_000 + x) ?? [];
      for (let at = 0; at < points.length; at += 2) if (Math.hypot(points[at] - lat, (points[at + 1] - lon) * shrink) <= wide) found += 1;
    }
  return found;
};
/** Le pays d'un lieu : celui de la ville la plus proche. */
const townCells = new Map();
for (const [, code, , lat, lon] of uniqueTowns) {
  const key = `${Math.floor(lat)}_${Math.floor(lon)}`;
  if (!townCells.has(key)) townCells.set(key, []);
  townCells.get(key).push([lat, lon, code]);
}
const countryOf = ({ lat, lon }) => {
  let best = [Infinity, ''];
  for (let y = -2; y <= 2; y += 1)
    for (let x = -2; x <= 2; x += 1)
      for (const [a, b, code] of townCells.get(`${Math.floor(lat) + y}_${Math.floor(lon) + x}`) ?? []) {
        const away = Math.hypot(a - lat, (b - lon) * Math.cos((lat * Math.PI) / 180));
        if (away < best[0]) best = [away, code];
      }
  return best[1];
};

// ---- Étages
fs.rmSync(OUT, { recursive: true, force: true });
places.sort((a, b) => b.weight - a.weight);
const counted = new Map();
let bytes = 0;
FILL_TIERS.forEach(({ cell, most }, tier) => {
  const files = new Map();
  const file = (lat, lon) => {
    const name = fillTile(tier, lat, lon);
    if (!files.has(name)) files.set(name, { places: {}, towns: [] });
    return files.get(name);
  };
  const taken = new Map();
  const room = (kind, lat, lon, limit) => {
    const key = `${kind}|${Math.floor(lat / cell)}|${Math.floor((lon * Math.max(0.15, Math.cos((Math.floor(lat / cell) * cell * Math.PI) / 180))) / cell)}`;
    const used = taken.get(key) ?? 0;
    if (used >= limit) return false;
    taken.set(key, used + 1);
    return true;
  };
  let kept = 0;
  for (const one of places) {
    if (tier === 0 && (one.code === 'volcano' || one.code.startsWith('.') || NOT_PUSHED.has(countryOf(one)))) continue;
    if (tier === 1 && one.code.startsWith('.') && one.weight < 6) continue;
    if (!room(one.family, one.lat, one.lon, one.family === 'water' ? most + 1 : most)) continue;
    const rows = (file(one.lat, one.lon).places[one.code] ??= []);
    rows.push([one.id, one.name, Number(one.lat.toFixed(4)), Number(one.lon.toFixed(4)), Math.round(one.weight * 10) / 10]);
    kept += 1;
  }
  let chosen = 0;
  for (const row of uniqueTowns) {
    const [name, code, region, lat, lon, population] = row;
    if ((tier === 0 && NOT_PUSHED.has(code)) || !room('ville', lat, lon, 1)) continue;
    const key = `${lat}|${lon}`;
    if (!counted.has(key)) counted.set(key, PLACE_FAMILIES.map((family) => around(family, lat, lon)));
    file(lat, lon).towns.push([name, code, region, lat, lon, population, counted.get(key)]);
    chosen += 1;
  }
  let size = 0;
  let largest = 0;
  for (const [name, content] of files) {
    const whole = tier === 0 ? { ...content, totals: { ...totals, towns: uniqueTowns.length } } : content;
    const text = JSON.stringify(whole);
    fs.mkdirSync(path.dirname(path.join(OUT, name)), { recursive: true });
    fs.writeFileSync(path.join(OUT, `${name}.json`), text);
    size += Buffer.byteLength(text);
    largest = Math.max(largest, text.length);
  }
  bytes += size;
  console.log(`étage ${tier} : ${files.size} fichiers, ${kept} lieux, ${chosen} villes, ${(size / 1e6).toFixed(1)} Mo (plus gros ${Math.round(largest / 1000)} ko)`);
});
console.log(`${sights} lieux connus, ${places.length - sights} autres ; ${(bytes / 1e6).toFixed(1)} Mo ; total ${JSON.stringify(totals)}`);
