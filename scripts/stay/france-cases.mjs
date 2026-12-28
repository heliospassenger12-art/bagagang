/** Les cases d'un demi-degré à relever : celles où il y a une commune française, ou une commune à moins de dix kilomètres. */
import fs from 'node:fs';
import path from 'node:path';

import { ROOT } from './commun.mjs';

const STEP = 0.5;
const MARGIN = 0.1;

/** Les communes de l'app : [nom, département, latitude, longitude, habitants]. */
export function communes() {
  const folder = path.join(ROOT, 'public', 'villes');
  const seen = new Map();
  for (const name of fs.readdirSync(folder)) {
    if (!name.endsWith('.json')) continue;
    for (const [town, country, region, lat, lon, people] of JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')))
      if (country === 'FR') seen.set(`${town}|${region}`, [town, region, lat, lon, people]);
  }
  return [...seen.values()];
}

/** Les villes du reste du monde : [nom, pays, latitude, longitude, habitants]. */
export function villes() {
  const folder = path.join(ROOT, 'public', 'villes');
  const seen = new Map();
  for (const name of fs.readdirSync(folder))
    for (const [town, country, , lat, lon, people] of JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')))
      if (country !== 'FR') seen.set(`${town}|${country}`, [town, country, lat, lon, people]);
  return [...seen.values()];
}

/** [sud, ouest, nord, est], du plus peuplé au moins peuplé : un relevé interrompu a déjà le plus utile. */
export function relevees() {
  const cells = new Map();
  for (const [, , lat, lon, people] of communes())
    for (const dy of [-MARGIN, MARGIN])
      for (const dx of [-MARGIN, MARGIN]) {
        const key = `${Math.floor((lat + dy) / STEP) * STEP},${Math.floor((lon + dx) / STEP) * STEP}`;
        cells.set(key, (cells.get(key) ?? 0) + (people ?? 0));
      }
  return [...cells].sort((a, b) => b[1] - a[1]).map(([key]) => {
    const [south, west] = key.split(',').map(Number);
    return [south, west, south + STEP, west + STEP];
  });
}
