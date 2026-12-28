/**
 * Prépare d'avance les lignes d'une ville AVEC leurs arrêts, pour dire comment aller d'une visite à l'autre dans la
 * proposition de séjour : `public/stay/trajets/<centre>.json` (lu par `src/services/rides.ts`).
 *
 *     node scripts/stay/trajets.mjs                 ce qui manque ou a plus de 25 jours
 *     node scripts/stay/trajets.mjs Lyon Annecy     ces villes-là, même récentes
 *
 * Même demande et même lecture que l'app. Ni horaires ni prix. © contributeurs OpenStreetMap (ODbL).
 */
import fs from 'node:fs';
import path from 'node:path';

import { ask, FRESH_MS, loadApp, ROOT } from './commun.mjs';

const OUT = path.join(ROOT, 'public', 'stay', 'trajets');
const INDEX = path.join(ROOT, 'src', 'data', 'ridePacks.ts');
/** Rayon demandé autour du centre, et ce que l'on garde des lignes qui en sortent. */
const RADIUS_KM = 9;
const KEEP_KM = 14;
/** Une très grande ville (Londres, Tokyo) : un fichier plus gros serait trop long à charger sur un téléphone. */
const MAX_BYTES = 900_000;
/** Villes de testeurs ou de vacances qui ne sont pas dans « Où partir ? ». */
const MORE = ['Annecy', 'Chamonix', 'Strasbourg', 'Colmar', 'Grenoble', 'Montpellier', 'Toulon', 'Brest', 'Perpignan', 'Lille', 'Rennes', 'Nantes', 'Toulouse', 'Dijon', 'Avignon', 'La Rochelle', 'Biarritz', 'Saint-Malo', 'Reims', 'Tours', 'Rouen', 'Clermont-Ferrand', 'Metz', 'Nancy', 'Rovaniemi'];

function writeIndex() {
  const keys = fs.readdirSync(OUT).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort();
  fs.writeFileSync(INDEX, `/**
 * FICHIER GÉNÉRÉ par scripts/stay/trajets.mjs : ne pas le modifier à la main.
 * Centres de ville dont les lignes et leurs arrêts sont livrés avec le site : \`public/stay/trajets/<centre>.json\`.
 */
export const RIDE_PACK_KM = ${RADIUS_KM};
export const RIDE_PACKS: readonly string[] = [
${keys.map((key) => `  '${key}',`).join('\n')}
];
`);
  return keys.length;
}

/** Une ville que « Où partir ? » ne connaît pas : la plus grande de ce nom dans `public/villes/` (GeoNames). */
function townPoint(name) {
  const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const file = path.join(ROOT, 'public', 'villes', `${plain(name).slice(0, 2)}.json`);
  if (!fs.existsSync(file)) return null;
  const town = JSON.parse(fs.readFileSync(file, 'utf8')).filter((one) => plain(one[0]) === plain(name)).sort((a, b) => b[5] - a[5])[0];
  return town ? { latitude: town[3], longitude: town[4] } : null;
}

const app = await loadApp();
const asked = process.argv.slice(2);
const cities = new Map();
for (const name of asked.length > 0 ? asked : [...MORE, ...app.DESTINATIONS.map((one) => one.name)]) {
  const center = app.knownStopPoint(name) ?? townPoint(name);
  if (!center) {
    console.log(`${name} : centre inconnu`);
    continue;
  }
  const key = `${center.latitude.toFixed(2)},${center.longitude.toFixed(2)}`;
  if (!cities.has(key)) cities.set(key, { name, center });
}
console.log(`${cities.size} villes`);
fs.mkdirSync(OUT, { recursive: true });
for (const [key, { name, center }] of cities) {
  const file = path.join(OUT, `${key}.json`);
  if (asked.length === 0 && fs.existsSync(file) && Date.now() - fs.statSync(file).mtimeMs < FRESH_MS) continue;
  try {
    let text = '';
    let lines = 0;
    // Trop gros : on resserre autour du centre, où sont les visites.
    for (const [radius, keep] of [[RADIUS_KM, KEEP_KM], [RADIUS_KM, 9], [5, 7]]) {
      const network = app.trimRides(app.ridesFromOverpass(await ask(app.cityRidesQuery(center, radius), { timeoutMs: 170_000, attempts: 3 })), center, keep);
      lines = network.lines.length;
      text = JSON.stringify(app.packRides(network));
      if (text.length <= MAX_BYTES) break;
    }
    if (lines === 0) throw new Error('aucune ligne');
    if (text.length > MAX_BYTES) throw new Error(`trop gros (${Math.round(text.length / 1024)} Ko)`);
    fs.writeFileSync(file, text);
    writeIndex();
    console.log(`${name} : ${lines} lignes, ${Math.round(text.length / 1024)} Ko`);
  } catch (error) {
    console.log(`${name} : raté, ${error.message}`);
  }
}
console.log(`${writeIndex()} en tout`);
