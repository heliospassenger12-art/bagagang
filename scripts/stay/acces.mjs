/**
 * Range l'accès en fauteuil roulant (PMR) dans tous les catalogues livrés avec le site. Rien n'est déduit : ce qu'OpenStreetMap écrit
 * (`wheelchair`, `toilets:wheelchair`), la base publique Acceslibre pour la France, et Wikidata (P2846) pour les lieux connus.
 *
 *   ACCES=<dossier> node scripts/stay/acces.mjs        à relancer après `france.mjs ranger`, `monde.mjs`, `preparer.mjs`, `stations.mjs`
 *                                                      et `docs/villes/ranger.py` ; le refaire ne change rien
 *
 * Le dossier contient (voir `docs/acces/README.md`) :
 *   planete/p*      lecture de la planète OpenStreetMap (`docs/acces/planete.cpp`)
 *   acceslibre.tsv  sortie de `docs/acces/acceslibre.py`
 *   wikidata.csv    lieux dont Wikidata dit l'accès
 *
 * Deux sources qui se contredisent (l'une oui, l'autre non) : on ne dit rien, l'écran affiche « à vérifier ». Sinon, la plus prudente.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

import { isClosed, loadApp, ROOT } from './commun.mjs';

const from = process.env.ACCES;
if (!from) throw new Error('ACCES manque : le dossier des relevés');
const app = await loadApp();
const publicDir = path.join(ROOT, 'public');
const FACTS = 15;

/** « A », « P », « N » et « T », comme `encodeAccess`. */
const ofTags = (wheelchair, toilets) => app.encodeAccess(app.accessOf({ wheelchair, 'toilets:wheelchair': toilets }));
function together(codes) {
  const all = codes.filter(Boolean).join('');
  const level = all.includes('A') && all.includes('N') ? '' : ['N', 'P', 'A'].find((one) => all.includes(one)) ?? '';
  return `${level}${all.includes('T') ? 'T' : ''}`;
}

// --- Noms et voisinage ----------------------------------------------------------------------
const GRID = 0.002;
const cellOf = (latitude, longitude) => `${Math.floor(latitude / GRID)}_${Math.floor(longitude / GRID)}`;
const SMALL = new Set('le la les de du des et au aux en sur the of saint sainte'.split(' '));
/** Mots qui ne distinguent pas un établissement de son voisin. */
const COMMON = new Set(
  `restaurant cafe bar brasserie pizzeria hotel boulangerie patisserie pharmacie supermarche supermarket superette epicerie musee museum eglise chapelle salle cinema theatre
   bibliotheque mediatheque mairie centre parc jardin tabac club maison place magasin market express city contact municipal municipale municipaux communal communale complexe sportif gymnase stade piscine
   office tourisme agence snack creperie glacier traiteur boucherie fromagerie veterinaire clinique cabinet nouveau nouvelle grand grande petit petite chez rue avenue`.split(/\s+/),
);
const words = (name) => [...new Set(name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1 && !SMALL.has(word)))];

// --- OpenStreetMap -------------------------------------------------------------------------
const osm = new Map();
/** Arrêts et stations, par petit carré : `[lat, lon, nom, lettre]`. */
const stations = new Map();
/** Toilettes adaptées et magasins de matériel médical, rangés par degré. */
const extras = new Map();
const degree = (latitude, longitude) => `${Math.floor(latitude)}_${Math.floor(longitude)}`;
const push = (map, key, value) => (map.has(key) ? map.get(key).push(value) : map.set(key, [value]));
for (const name of fs.readdirSync(path.join(from, 'planete')).filter((one) => /^p\d+$/.test(one))) {
  for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(from, 'planete', name)) })) {
    const cells = line.split('\t');
    const [id, wheelchair, toilets, kind] = cells;
    const code = ofTags(wheelchair, toilets);
    if (kind === 's') {
      const level = code.replace('T', '');
      if (level && Number(cells[4])) push(stations, cellOf(Number(cells[4]), Number(cells[5])), { latitude: Number(cells[4]), longitude: Number(cells[5]), code: level, words: words(cells[6]).join(' ') });
      continue;
    }
    if (code) osm.set(id, code);
    if (kind === '-') continue;
    const [latitude, longitude, title, access, , hours, phone, website, brand] = cells.slice(4);
    // Un point sans coordonnées est un contour : sa place n'est pas connue ici.
    if (!Number(latitude) || ['private', 'no', 'customers'].includes(access)) continue;
    if (kind === 't' && !['yes', 'designated'].includes(wheelchair)) continue;
    const row = [id, kind === 't' ? '' : title, kind === 't' ? 'adaptedToilets' : 'medicalShop', Number(latitude), Number(longitude), '', hours, '', brand, '', '', phone, app.safeWebsite(website) ?? '', '', 0, code];
    if (isClosed(row)) continue;
    push(extras, degree(row[3], row[4]), trimmed(row));
  }
}
console.log('OpenStreetMap :', osm.size, 'lieux,', [...extras.values()].reduce((sum, list) => sum + list.length, 0), 'toilettes et magasins');

function trimmed(row) {
  while (row.length > 5 && (row[row.length - 1] === '' || row[row.length - 1] === 0)) row.pop();
  return row;
}

// --- Acceslibre ----------------------------------------------------------------------------
const french = new Map();
for (const line of fs.readFileSync(path.join(from, 'acceslibre.tsv'), 'utf8').split('\n')) {
  const [latitude, longitude, level, toilets, , name] = line.split('\t');
  if (!name) continue;
  const code = `${{ yes: 'A', limited: 'P', no: 'N' }[level] ?? ''}${toilets}`;
  push(french, cellOf(Number(latitude), Number(longitude)), { latitude: Number(latitude), longitude: Number(longitude), code, words: words(name) });
}
const SAME_M = 120;
const CLOSE_M = 60;

/** Le même nom tout près, ou un nom contenu dans l'autre avec au moins un mot qui compte : sinon, rien. */
function frenchOf(name, latitude, longitude) {
  const mine = words(name);
  if (!mine.length) return '';
  const y = Math.floor(latitude / GRID);
  const x = Math.floor(longitude / GRID);
  const exact = [];
  const inside = [];
  for (let dy = -1; dy <= 1; dy += 1)
    for (let dx = -1; dx <= 1; dx += 1)
      for (const one of french.get(`${y + dy}_${x + dx}`) ?? []) {
        const [short, long] = mine.length <= one.words.length ? [mine, one.words] : [one.words, mine];
        if (!short.length || !short.every((word) => long.includes(word))) continue;
        const away = app.haversineMeters({ latitude, longitude }, one);
        if (short.length === long.length && away <= SAME_M) exact.push(one.code);
        else if (away <= CLOSE_M && short.some((word) => word.length > 3 && !COMMON.has(word))) inside.push(one.code);
      }
  return together(exact.length ? exact : inside);
}

// --- Wikidata ------------------------------------------------------------------------------
const LEVELS = { Q24192067: 'A', Q24192068: 'P', Q63731120: 'P', Q63731151: 'P', Q24192069: 'N' };
const wiki = new Map();
for (const line of fs.readFileSync(path.join(from, 'wikidata.csv'), 'utf8').split(/\r?\n/).slice(1)) {
  const [item, value] = line.split(',').map((cell) => cell.split('/').pop());
  if (LEVELS[value]) wiki.set(item, together([wiki.get(item), LEVELS[value]]));
}
console.log('Acceslibre :', [...french.values()].reduce((sum, list) => sum + list.length, 0), '; Wikidata :', wiki.size);

// --- Les fichiers --------------------------------------------------------------------------
/** Fiche Wikidata → ce que disent les lignes d'OpenStreetMap qui la portent. */
const byItem = new Map();
const total = {};

function complete(rows, sums) {
  for (const row of rows) {
    if (row[2] === 'adaptedToilets' || row[2] === 'medicalShop') continue;
    const code = together([osm.get(row[0]), frenchOf(String(row[1]), row[3], row[4]), wiki.get(row[9])]);
    if (row[9] && code) byItem.set(row[9], together([byItem.get(row[9]), code]));
    sums.rows += 1;
    if (code) sums.known += 1;
    if (code.includes('A')) sums.yes += 1;
    const facts = `${String(row[FACTS] ?? '').replace(/[APNT]/g, '')}${code}`;
    if (facts === (row[FACTS] ?? '')) continue;
    while (row.length <= FACTS) row.push(row.length === 14 ? 0 : '');
    row[FACTS] = facts;
    trimmed(row);
  }
}

const around = (latitude, longitude, reach) => {
  const found = [];
  for (let y = Math.floor(latitude - reach); y <= Math.floor(latitude + reach); y += 1) for (let x = Math.floor(longitude - reach); x <= Math.floor(longitude + reach); x += 1) found.push(...(extras.get(`${y}_${x}`) ?? []));
  return found;
};
const isExtra = (row) => row[2] === 'adaptedToilets' || row[2] === 'medicalShop';

function rewrite(relative, change) {
  const file = path.join(publicDir, relative);
  const text = fs.readFileSync(file, 'utf8');
  const json = JSON.parse(text);
  change(json);
  const next = JSON.stringify(json);
  const sums = (total[relative.split('/')[0]] ??= { files: 0, bytes: 0, rows: 0, known: 0, yes: 0, extras: 0 });
  if (next === text) return;
  fs.writeFileSync(file, next);
  sums.files += 1;
  sums.bytes += next.length - text.length;
}
const sumsOf = (name) => (total[name] ??= { files: 0, bytes: 0, rows: 0, known: 0, yes: 0, extras: 0 });

for (const region of ['france', 'monde']) {
  const index = app.readSiteIndex(JSON.parse(fs.readFileSync(path.join(publicDir, region, 'index.json'), 'utf8')));
  for (const layer of ['sorties', 'table'])
    for (const name of index.tiles[layer])
      rewrite(`${region}/${layer}/${name}.json`, (tile) => {
        for (const rows of Object.values(tile)) complete(rows, sumsOf(region));
        if (layer !== 'table') return;
        const { south, west, size } = app.tileBox(name, index.size);
        const here = [];
        for (let y = Math.floor(south); y < south + size; y += 1)
          for (let x = Math.floor(west); x < west + size; x += 1)
            for (const row of extras.get(`${y}_${x}`) ?? []) if (row[3] >= south && row[3] < south + size && row[4] >= west && row[4] < west + size) here.push(row);
        sumsOf(region).extras += here.length;
        const daily = [...(tile.daily ?? []).filter((row) => !isExtra(row)), ...here];
        if (daily.length) tile.daily = daily;
      });
  console.log(region, total[region]);
}
for (const name of fs.readdirSync(path.join(publicDir, 'stay')).filter((one) => /^-?[\d.]+,-?[\d.]+\.json$/.test(one)))
  rewrite(`stay/${name}`, (pack) => {
    const [latitude, longitude] = name.slice(0, -5).split(',').map(Number);
    for (const rows of [...Object.values(pack.parts), pack.daily]) complete(rows, sumsOf('stay'));
    const near = around(latitude, longitude, 0.2)
      .map((row) => ({ row, away: app.haversineMeters({ latitude, longitude }, { latitude: row[3], longitude: row[4] }) }))
      .filter(({ away }) => away <= app.PACK_DAILY_KM * 1000)
      .sort((a, b) => a.away - b.away);
    const kept = ['adaptedToilets', 'medicalShop'].flatMap((kind) => near.filter(({ row }) => row[2] === kind).slice(0, 80)).map(({ row }) => row);
    sumsOf('stay').extras += kept.length;
    pack.daily = [...pack.daily.filter((row) => !isExtra(row)), ...kept];
  });
for (const name of fs.readdirSync(path.join(publicDir, 'neige')).filter((one) => /^Q\d+\.json$/.test(one))) rewrite(`neige/${name}`, (file) => complete(file.rows, sumsOf('neige')));

// Les lieux connus autour des villes (`public/lieux/`) : une dernière colonne. Avant elle, la phrase d'un lieu insolite, parfois vide :
// un lieu qui n'est PAS insolite y porte 0, jamais un texte vide.
for (const name of fs.readdirSync(path.join(publicDir, 'lieux')).filter((one) => one.endsWith('.json')))
  rewrite(`lieux/${name}`, (rows) => {
    const sums = sumsOf('lieux');
    for (const row of rows) {
      const code = together([byItem.get(row[1]), wiki.get(row[1]), frenchOf(row[2], row[3], row[4])]);
      sums.rows += 1;
      if (code) sums.known += 1;
      if (code.includes('A')) sums.yes += 1;
      if (!code && row.length < 9) continue;
      while (row.length < 8) row.push(0);
      row[8] = code;
    }
  });

// Les arrêts des trajets d'une visite à l'autre : le même point, sinon la station du même nom tout près.
const POINT_M = 8;
const STATION_M = 150;
let stops = 0;
let knownStops = 0;
for (const name of fs.readdirSync(path.join(publicDir, 'stay', 'trajets')).filter((one) => one.endsWith('.json')))
  rewrite(`stay/trajets/${name}`, (pack) => {
    for (const stop of pack.stops) {
      const here = { latitude: stop[1] / 1e5, longitude: stop[2] / 1e5 };
      const called = words(stop[0]).join(' ');
      const point = [];
      const station = [];
      const y = Math.floor(here.latitude / GRID);
      const x = Math.floor(here.longitude / GRID);
      for (let dy = -1; dy <= 1; dy += 1)
        for (let dx = -1; dx <= 1; dx += 1)
          for (const one of stations.get(`${y + dy}_${x + dx}`) ?? []) {
            const away = app.haversineMeters(here, one);
            if (away <= POINT_M) point.push(one.code);
            else if (away <= STATION_M && called && one.words === called) station.push(one.code);
          }
      const code = together(point.length ? point : station);
      stops += 1;
      if (code) knownStops += 1;
      stop.length = 3;
      if (code) stop.push(code);
    }
  });
console.log('arrêts :', knownStops, 'sur', stops);

// Les villes du catalogue et les grands parcs.
const codes = {};
for (const place of [...app.ALL_CATALOG_PLACES, ...app.FAR_PARKS]) {
  const item = place.wikidata ?? /-(q\d+)$/.exec(place.id)?.[1]?.toUpperCase();
  const code = together([item && byItem.get(item), item && wiki.get(item), frenchOf(place.name, place.latitude, place.longitude)]);
  if (code) codes[place.id] = code;
}
fs.writeFileSync(
  path.join(ROOT, 'src', 'data', 'catalog', 'placeAccess.ts'),
  `/** GÉNÉRÉ par scripts/stay/acces.mjs : ne pas modifier à la main. Accès en fauteuil des lieux du catalogue (OpenStreetMap, Acceslibre, Wikidata), en lettres (\`src/domain/access.ts\`). */\nexport const PLACE_ACCESS: Readonly<Record<string, string>> = {\n${Object.keys(codes).sort().map((id) => `  '${id}': '${codes[id]}',`).join('\n')}\n};\n`,
);
console.log(total, 'catalogue :', Object.keys(codes).length, 'sur', app.ALL_CATALOG_PLACES.length + app.FAR_PARKS.length);
