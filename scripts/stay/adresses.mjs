/**
 * Complète les lieux DÉJÀ rangés dans `public/france/`. À relancer après `france.mjs ranger` ; le refaire ne change rien.
 *
 *   node scripts/stay/adresses.mjs rues     la ville qui manque à une adresse (« 28 rue de la Thumenau » → « …, Strasbourg ») et, pour un lieu sans
 *                                           adresse, le numéro de rue le plus proche, écrit « ~12 rue X, Lyon » : l'app dit « Près du… », jamais
 *                                           que c'est la sienne. Base Adresse Nationale (Licence Ouverte), par paquets, points des lieux seulement.
 *   node scripts/stay/adresses.mjs main     les sites, menus et tables reconnues relevés à la main (`docs/liens/main.json`), chacun avec sa source
 */
import fs from 'node:fs';
import path from 'node:path';

import { loadApp, ROOT } from './commun.mjs';

const SERVER = 'https://data.geopf.fr/geocodage/reverse/csv';
const LOT = 4000;
const AT_ONCE = 3;
/** Au-delà, « près du 12 » ne dit plus rien. */
const NEAR_METERS = 50;
/** Une adresse écrite n'a besoin que de sa commune : le point de rue peut être plus loin. */
const TOWN_METERS = 400;
/** Ce que l'on rejoint par un sentier, une plage ou une grille, pas par un numéro. */
const NO_NUMBER = new Set('park viewpoint beach swimming climbing paragliding viaFerrata nordicSki snowshoe skiTour harbor waterSport playground dogPark snowPark sledRun zipLine golf adventurePark themePark zoo waterPark skydiving bungee'.split(' '));
const STREET = /^(\d|rue|avenue|boulevard|place|quai|chemin|route|all[ée]e|impasse|cours|square|passage|mont[ée]e|ruelle|esplanade|promenade|faubourg|sentier|voie|grande? rue|grand'rue|parvis)/i;

const app = await loadApp();
const files = ['sorties', 'table'].flatMap((folder) => fs.readdirSync(path.join(ROOT, 'public', 'france', folder)).map((name) => path.join(ROOT, 'public', 'france', folder, name)));
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const listsOf = (tile) => Object.values(tile).filter(Array.isArray);

/** Écrit la colonne d'une ligne courte, en comblant les vides (la 15e, le nombre de places, est un nombre). */
function put(row, column, value) {
  while (row.length <= column) row.push(row.length === 14 ? 0 : '');
  row[column] = value;
}

/** Une ligne de CSV, guillemets compris. */
const cells = (line) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(([, cell]) => (cell.startsWith('"') ? cell.slice(1, -1).replaceAll('""', '"') : cell));

async function nearest(points) {
  const body = new FormData();
  body.append('data', new Blob([`id,lat,lon,type\n${points.map(({ latitude, longitude }, index) => `${index},${latitude},${longitude},housenumber`).join('\n')}\n`]), 'points.csv');
  body.append('type', 'type');
  for (const column of ['result_distance', 'result_housenumber', 'result_street', 'result_city']) body.append('result_columns', column);
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await fetch(SERVER, { method: 'POST', body, headers: { 'User-Agent': 'catalog-builder/1.0' }, signal: AbortSignal.timeout(180_000) });
      if (!response.ok) throw new Error(String(response.status));
      const [head, ...lines] = (await response.text()).trim().split(/\r?\n/);
      const names = cells(head);
      return lines.map((line) => { const row = cells(line); return Object.fromEntries(names.map((name, at) => [name, row[at] ?? ''])); });
    } catch (error) {
      if (attempt >= 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 5000 * (attempt + 1)));
    }
  }
}

if (process.argv[2] === 'rues') {
  /** Un même lieu est dans plusieurs cases : on ne demande qu'une fois. */
  const wanted = new Map();
  for (const file of files) for (const rows of listsOf(read(file))) for (const [id, , kind, latitude, longitude, , , address = ''] of rows) {
    if (address ? address.startsWith('~') || address.includes(', ') : NO_NUMBER.has(kind)) continue;
    wanted.set(id, { latitude, longitude, address });
  }
  const entries = [...wanted];
  const lots = Array.from({ length: Math.ceil(entries.length / LOT) }, (_, index) => entries.slice(index * LOT, (index + 1) * LOT));
  console.log(entries.length, 'lieux,', lots.length, 'paquets');
  const found = new Map();
  let done = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let lot = lots.shift(); lot; lot = lots.shift()) {
      for (const answer of await nearest(lot.map(([, point]) => point))) {
        const [id, { address }] = lot[Number(answer.id)];
        const { result_distance: away, result_housenumber: number, result_street: street, result_city: town } = answer;
        if (!town || away === '') continue;
        if (address && STREET.test(address)) {
          if (Number(away) <= TOWN_METERS) found.set(id, `${address}, ${town}`);
        } else if (number && street && Number(away) <= NEAR_METERS && !(address && /\d/.test(address))) found.set(id, `~${app.tidyAddress(`${street} ${number}`)}, ${town}`);
      }
      done += 1;
      if (done % 10 === 0) console.log(done, 'paquets,', found.size, 'adresses');
    }
  }));
  let changed = 0;
  for (const file of files) {
    const tile = read(file);
    let touched = false;
    for (const rows of listsOf(tile)) for (const row of rows) {
      const address = found.get(row[0]);
      // Un parc ou une plage à l'adresse vague (« Annecy ») n'a pas de numéro.
      if (!address || (address.startsWith('~') && NO_NUMBER.has(row[2])) || row[7] === address) continue;
      put(row, 7, address.slice(0, 120));
      touched = true;
      changed += 1;
    }
    if (touched) fs.writeFileSync(file, JSON.stringify(tile));
  }
  console.log(changed, 'lignes complétées');
} else if (process.argv[2] === 'main') {
  const known = read(path.join(ROOT, 'docs', 'liens', 'main.json'));
  const seen = new Set();
  for (const file of files) {
    const tile = read(file);
    let touched = false;
    for (const rows of listsOf(tile)) rows.forEach((row, at) => {
      const own = known[row[0]];
      const place = own && app.decodeCatalogPlace(row);
      if (!place) return;
      seen.add(row[0]);
      if (own.site && app.safeWebsite(own.site)) place.website = own.site;
      if (own.menu && app.safeWebsite(own.menu)) place.menu = own.menu;
      if (own.table) {
        place.label = own.table;
        if (!place.themes.includes('localFood')) place.themes.push('localFood');
      }
      const next = app.encodeCatalogPlace(place);
      if (JSON.stringify(next) === JSON.stringify(row)) return;
      rows[at] = next;
      touched = true;
    });
    if (touched) fs.writeFileSync(file, JSON.stringify(tile));
  }
  console.log(seen.size, 'lieux sur', Object.keys(known).length, '; introuvables :', Object.keys(known).filter((id) => !seen.has(id)).join(' ') || 'aucun');
} else console.log('étape : rues ou main');
