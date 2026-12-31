/**
 * Prépare d'avance le catalogue du séjour des destinations connues : `public/stay/<latitude,longitude>.json`, livré avec le
 * site. Le téléphone n'a alors plus rien à demander aux serveurs gratuits d'OpenStreetMap, souvent saturés.
 *
 *     node scripts/stay/preparer.mjs                 ce qui manque ou a plus de 25 jours
 *     node scripts/stay/preparer.mjs Lyon Strasbourg ces destinations-là, même récentes
 *
 * La France n'en est pas : tout le pays est déjà là, par cases (`france.mjs`).
 *
 * Les demandes et la lecture sont celles de l'app (`entree.ts`). Serveur d'OpenStreetMap France, deux demandes à la fois au plus, une
 * pause entre deux. Une ville n'est écrite que si TOUT est arrivé : jamais de catalogue à moitié. © contributeurs OpenStreetMap (ODbL).
 */
import fs from 'node:fs';
import path from 'node:path';

import { ask, FRESH_MS, isClosed, loadApp, ROOT } from './commun.mjs';
import { communes } from './france-cases.mjs';

const OUT = path.join(ROOT, 'public', 'stay');
const INDEX = path.join(ROOT, 'src', 'data', 'stayPacks.ts');
/** Par famille de commerces : au-delà, la réponse serait coupée au hasard, et la ville est refusée. */
const DAILY_LIMIT = 6000;

/** Une partie, cercle après cercle, comme l'app le ferait. */
async function part(app, job, point, found = [], from = 0) {
  let places = found;
  for (let round = from; ; round += 1) {
    const blocks = app.catalogBlocks(job, round, places);
    if (!blocks) return places;
    places = app.mergePlaces(places, app.placesFromOverpass(await ask(app.overpassBlocksQuery(point, blocks)), app.JOB_MODE[job]));
  }
}

async function pack(app, point) {
  const rows = (places) => places.map(app.encodeCatalogPlace).filter((row) => !isClosed(row));
  const parts = {};
  for (const job of app.CATALOG_PARTS) parts[job] = rows(await part(app, job, point));
  // Commerces utiles : TOUS ceux du cercle, pour servir aussi un logement un peu plus loin sans redemander.
  let daily = [];
  for (const group of app.DAILY_GROUPS) {
    const json = await ask(app.overpassBlocksQuery(point, [{ filters: app.DAILY_FILTERS[group], radiusKm: app.PACK_DAILY_KM, limit: DAILY_LIMIT, unnamed: true }]));
    if (json.elements.length >= DAILY_LIMIT) throw new Error(`trop de commerces (${group})`);
    daily = app.mergePlaces(daily, app.placesFromOverpass(json, 'daily'));
  }
  // Un village : on va chercher plus loin ce qui manque (dernier cercle de l'app).
  daily = await part(app, 'daily', point, daily, 2);
  if (parts.visit.length + parts.eat.length + daily.length === 0) throw new Error('rien trouvé');
  return { v: 1, at: new Date().toISOString(), parts, daily: rows(daily) };
}

function writeIndex() {
  const keys = fs.readdirSync(OUT).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort();
  fs.writeFileSync(INDEX, `/**
 * FICHIER GÉNÉRÉ par scripts/stay/preparer.mjs : ne pas le modifier à la main.
 * Centres (« latitude,longitude ») dont le catalogue du séjour est livré avec le site : \`public/stay/<centre>.json\`.
 */
export const STAY_PACKS: readonly string[] = [
${keys.map((key) => `  '${key}',`).join('\n')}
];
`);
  return keys.length;
}

const app = await loadApp();
const france = communes();
/** À moins de deux kilomètres et demi du centre d'une commune française. */
const isFrench = ({ latitude, longitude }) => france.some(([, , lat, lon]) => Math.hypot((lat - latitude) * 111, (lon - longitude) * 111 * Math.cos((latitude * Math.PI) / 180)) < 2.5);
const asked = process.argv.slice(2);
const names = asked.length > 0 ? asked : [...app.DESTINATIONS.map((one) => one.name), ...app.INSPIRATION.flatMap((theme) => theme.destinations.map((one) => one.name))];
const wanted = new Map();
for (const name of names) {
  const point = app.knownStopPoint(name);
  if (!point) console.log(`${name} : centre inconnu`);
  else if (isFrench(point)) fs.rmSync(path.join(OUT, `${app.catalogKey(app.catalogPoint(point))}.json`), { force: true });
  else wanted.set(app.catalogKey(app.catalogPoint(point)), { name, point: app.catalogPoint(point) });
}
fs.mkdirSync(OUT, { recursive: true });
let row = 0;
let done = 0;
let failed = 0;
async function prepare([key, { name, point }]) {
  row += 1;
  const file = path.join(OUT, `${key}.json`);
  if (asked.length === 0 && fs.existsSync(file) && Date.now() - Date.parse(JSON.parse(fs.readFileSync(file, 'utf8')).at) < FRESH_MS) return;
  try {
    const data = await pack(app, point);
    fs.writeFileSync(file, JSON.stringify(data));
    done += 1;
    writeIndex();
    console.log(`${row}/${wanted.size} ${name} : ${Object.entries(data.parts).map(([job, list]) => `${job} ${list.length}`).join(', ')}, daily ${data.daily.length}, ${Math.round(fs.statSync(file).size / 1024)} Ko`);
  } catch (error) {
    failed += 1;
    console.log(`${row}/${wanted.size} ${name} : raté, ${error.message}`);
  }
}
const queue = [...wanted];
console.log(`${queue.length} destinations`);
await Promise.all([0, 1].map(async () => {
  for (let next = queue.shift(); next; next = queue.shift()) await prepare(next);
}));
console.log(`${done} préparées, ${failed} ratées, ${writeIndex()} en tout`);
