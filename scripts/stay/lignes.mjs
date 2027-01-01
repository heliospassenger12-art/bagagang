/**
 * Prépare d'avance les lignes de métro, tram, bus et bateau de « Transports » : `public/stay/lignes/<centre>.json`.
 *
 *     node scripts/stay/lignes.mjs                 ce qui manque ou a plus de 25 jours
 *     node scripts/stay/lignes.mjs Lyon Strasbourg ces villes-là, même récentes
 *
 * Mêmes demandes et même lecture que l'app. Une ville sans bus lus n'est pas écrite. © contributeurs OpenStreetMap (ODbL).
 */
import fs from 'node:fs';
import path from 'node:path';

import { ask, FRESH_MS, loadApp, ROOT } from './commun.mjs';

const OUT = path.join(ROOT, 'public', 'stay', 'lignes');
const INDEX = path.join(ROOT, 'src', 'data', 'transitPacks.ts');

function writeIndex() {
  const keys = fs.readdirSync(OUT).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort();
  fs.writeFileSync(INDEX, `/**
 * FICHIER GÉNÉRÉ par scripts/stay/lignes.mjs : ne pas le modifier à la main.
 * Centres de ville dont les lignes sont livrées avec le site : \`public/stay/lignes/<centre>.json\`.
 */
export const TRANSIT_PACKS: readonly string[] = [
${keys.map((key) => `  '${key}',`).join('\n')}
];
`);
  return keys.length;
}

const app = await loadApp();
const asked = process.argv.slice(2);
const cities = new Map();
for (const name of asked.length > 0 ? asked : app.DESTINATIONS.map((one) => one.name)) {
  for (const city of app.tripTransportCities(name, [], app.TRANSPORT_CITIES, (city) => app.genericTransportCity(city))) {
    const center = city.generic ? app.knownStopPoint(city.name) : city.center;
    const key = center && app.transitKey(center);
    if (key) cities.set(key, { name, center });
  }
}
console.log(`${cities.size} villes`);
fs.mkdirSync(OUT, { recursive: true });
for (const [key, { name, center }] of cities) {
  const file = path.join(OUT, `${key}.json`);
  if (asked.length === 0 && fs.existsSync(file) && Date.now() - Date.parse(JSON.parse(fs.readFileSync(file, 'utf8')).fetchedAt) < FRESH_MS) continue;
  try {
    const read = async (modes, km) => app.transitLinesFromOverpass(await ask(app.transitLinesQuery(center, modes, km))).filter((line) => modes.includes(line.mode));
    const lines = app.sanitizeTransitLines([...(await read(app.RAIL_MODES, app.TRANSIT_RADIUS_KM)), ...(await read(app.BUS_MODES, app.BUS_RADIUS_KM))]);
    if (lines.length === 0) throw new Error('aucune ligne');
    fs.writeFileSync(file, JSON.stringify({ fetchedAt: new Date().toISOString(), lines }));
    writeIndex();
    console.log(`${name} : ${lines.length} lignes, ${Math.round(fs.statSync(file).size / 1024)} Ko`);
  } catch (error) {
    console.log(`${name} : raté, ${error.message}`);
  }
}
console.log(`${writeIndex()} en tout`);
