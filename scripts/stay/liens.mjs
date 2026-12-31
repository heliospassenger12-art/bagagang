/**
 * Fabrique `public/liens/` : le site et le menu des lieux dont la fiche ne les écrit pas (`src/domain/placeLinks.ts`).
 *
 * Marche à suivre : `docs/liens/README.md` (lecture de la planète dans $D/planete, puis `wikidata.py $D/fiches.json $D/p856.jsonl`).
 *   LIENS=$D node scripts/stay/liens.mjs fiches     la liste des fiches Wikidata de l'app ($D/fiches.json)
 *   LIENS=$D node scripts/stay/liens.mjs marques    les fiches des enseignes ($D/marques.json), à lire aussi avec wikidata.py ($D/marques.jsonl)
 *   LIENS=$D node scripts/stay/liens.mjs ranger     écrit public/liens/
 *
 *
 * Seulement des lieux de nos fichiers, seulement ce qu'OpenStreetMap ou Wikidata écrivent, en https.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

import { loadApp, ROOT } from './commun.mjs';

const DIR = process.env.LIENS;
const PUBLIC = path.join(ROOT, 'public');
if (!DIR) throw new Error('LIENS : le dossier de travail');

const app = await loadApp();

const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? walk(path.join(dir, one.name)) : one.name.endsWith('.json') ? [path.join(dir, one.name)] : []));

/** Toutes les lignes de lieux (`[id, nom, genre, lat, lon…]`) d'un fichier, où qu'elles soient rangées dedans. */
function* rowsIn(value) {
  if (Array.isArray(value)) {
    if (typeof value[0] === 'string' && typeof value[1] === 'string' && typeof value[3] === 'number' && typeof value[4] === 'number') yield value;
    else for (const one of value) yield* rowsIn(one);
  } else if (value && typeof value === 'object') for (const one of Object.values(value)) yield* rowsIn(one);
}

/** Identifiant court (« n123 ») → a-t-il déjà un site dans sa ligne ; et les fiches Wikidata citées. */
function ours() {
  const osm = new Map();
  const items = new Set();
  for (const folder of ['stay', 'france', 'monde', 'neige'])
    for (const file of walk(path.join(PUBLIC, folder)))
      for (const row of rowsIn(json(file))) {
        if (/^[nwr]\d+$/.test(row[0])) osm.set(row[0], (osm.get(row[0]) ?? false) || Boolean(row[12]));
        if (/^Q\d+$/.test(row[9] ?? '')) items.add(row[9]);
        if (/^q\d+$/.test(row[0])) items.add(row[0].toUpperCase());
      }
  // Le reste (lieux connus, tops, catalogue, pays) : toute fiche écrite dans un fichier.
  const seek = (text) => text.match(/\bQ\d{1,10}\b/g)?.forEach((one) => items.add(one));
  for (const folder of ['lieux', 'tops', 'pays']) if (fs.existsSync(path.join(PUBLIC, folder))) for (const file of walk(path.join(PUBLIC, folder))) seek(fs.readFileSync(file, 'utf8'));
  for (const file of fs.readdirSync(path.join(ROOT, 'src/data/catalog'), { recursive: true })) if (/\.ts$/.test(file)) seek(fs.readFileSync(path.join(ROOT, 'src/data/catalog', file), 'utf8'));
  return { osm, items };
}

/** Le site en français d'abord, puis celui sans langue, puis l'anglais. */
const TONGUES = ['Q150', '', 'Q1860'];
const best = (sites) => {
  const ranked = [...sites].sort((a, b) => ((TONGUES.indexOf(a[1]) + 9) % 9) - ((TONGUES.indexOf(b[1]) + 9) % 9));
  for (const [url] of ranked) {
    const site = app.safeWebsite(url);
    if (site) return site;
  }
  return null;
};
const sitesOf = (file) => new Map(fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((line) => Object.entries(JSON.parse(line))));
/** Les lignes « l » (liens d'un lieu) ou « b » (enseigne) de la planète lue par `planete.cpp`. Un tracé est lu deux fois : sans effet. */
async function* planet(letter) {
  const dir = path.join(DIR, 'planete', 'out');
  for (const name of fs.readdirSync(dir).filter((one) => /^[nwr]\d{4}$/.test(one)).sort())
    for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(dir, name)), crlfDelay: Infinity })) if (line[0] === letter && line[1] === '\t') yield line.split('\t');
}

/** Enseigne → fiche Wikidata, telle que les magasins l'écrivent (`brand` et `brand:wikidata`). Un nom qui désigne deux enseignes est laissé. */
async function brands() {
  const seen = new Map();
  for await (const [, brand, item] of planet('b')) {
    const key = app.brandKeyOf(brand);
    if (!key || !/^Q\d+$/.test(item ?? '')) continue;
    const counts = seen.get(key) ?? new Map();
    counts.set(item, (counts.get(item) ?? 0) + 1);
    seen.set(key, counts);
  }
  const out = new Map();
  for (const [key, counts] of seen) {
    const all = [...counts.values()].reduce((a, b) => a + b, 0);
    const [item, most] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (all >= 5 && most / all >= 0.95) out.set(key, item);
  }
  return out;
}

const step = process.argv[2];
if (step === 'fiches') {
  const { items } = ours();
  fs.writeFileSync(path.join(DIR, 'fiches.json'), JSON.stringify([...items]));
  console.log('fiches', items.size);
} else if (step === 'marques') {
  const items = [...new Set((await brands()).values())];
  fs.writeFileSync(path.join(DIR, 'marques.json'), JSON.stringify(items));
  console.log('enseignes', items.length);
} else if (step === 'ranger') {
  const { osm, items } = ours();
  const files = new Map();
  const put = (key, row) => {
    const file = app.linkFileOf(key);
    const all = files.get(file) ?? {};
    all[key] = row;
    files.set(file, all);
  };
  const count = { fiches: 0, sites: 0, pages: 0, menus: 0 };
  for (const [item, sites] of sitesOf(path.join(DIR, 'p856.jsonl'))) {
    const site = items.has(item) ? best(sites) : null;
    if (!site) continue;
    put(item, [site]);
    count.fiches += 1;
  }
  const found = new Map();
  for await (const [, key, rawSite, rawMenu, rawPage] of planet('l')) {
    if (!osm.has(key) || found.has(key)) continue;
    const own = osm.get(key);
    const site = own ? null : app.safeWebsite(rawSite);
    // Sans site, la page Facebook ou Instagram que la carte donne : l'app dit que c'en est une.
    const page = own || site ? null : app.safeWebsite(rawPage);
    const menu = app.safeWebsite(rawMenu);
    if (!site && !page && !menu) continue;
    found.set(key, [site ?? (page && app.socialPageOf(page) ? page : ''), menu ?? '']);
    if (site) count.sites += 1;
    else if (page && app.socialPageOf(page)) count.pages += 1;
    if (menu) count.menus += 1;
  }
  for (const [key, [site, menu]] of found) if (site || menu) put(key, menu ? [site, menu] : [site]);
  const out = path.join(PUBLIC, 'liens');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  let bytes = 0;
  const write = (name, value) => {
    const text = JSON.stringify(value);
    bytes += text.length;
    fs.writeFileSync(path.join(out, `${name}.json`), text);
  };
  for (let file = 0; file < app.LINK_FILES; file += 1) write(file, files.get(file) ?? {});
  const brandSites = fs.existsSync(path.join(DIR, 'marques.jsonl')) ? sitesOf(path.join(DIR, 'marques.jsonl')) : new Map();
  const named = Object.fromEntries([...(await brands())].flatMap(([key, item]) => { const site = best(brandSites.get(item) ?? []); return site ? [[key, site]] : []; }).sort(([a], [b]) => (a < b ? -1 : 1)));
  write('enseignes', named);
  console.log({ ...count, enseignes: Object.keys(named).length, Mo: (bytes / 1e6).toFixed(1) });
} else console.log('étape : fiches, marques ou ranger');
