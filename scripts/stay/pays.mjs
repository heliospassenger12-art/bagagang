/**
 * De quel pays est ce point ? Une petite grille pour « Plats typiques » (`src/domain/homeFood.ts`), faite avec les villes de
 * `public/villes/` (GeoNames, CC BY 4.0) : node scripts/stay/pays.mjs     écrit public/monde/pays.json
 * Seuls les pays qui ont une cuisine dans `HOME_CUISINES` y sont. À relancer après `scripts/stay/monde.mjs` ou `docs/villes/villes.py`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const SIZE = 4;
const FINE = 0.5;
const source = readFileSync('src/domain/homeFood.ts', 'utf8');
const body = source.slice(source.indexOf('HOME_CUISINES'), source.indexOf('\n};'));
const home = new Set([...body.matchAll(/\b([A-Z]{2}): \[/g)].map((one) => one[1]));

const towns = [];
for (const file of readdirSync('public/villes')) {
  const rows = JSON.parse(readFileSync(`public/villes/${file}`, 'utf8'));
  if (Array.isArray(rows)) for (const [, country, , lat, lon, population] of rows) if (/^[A-Z]{2}$/.test(country)) towns.push({ country, lat, lon, weight: 1 + Math.log10(1 + (population || 0)) });
}
const cell = (town, size) => `${Math.floor(town.lat / size)}_${Math.floor(town.lon / size)}`;
function vote(size) {
  const cells = new Map();
  for (const town of towns) {
    const key = cell(town, size);
    const votes = cells.get(key) ?? new Map();
    votes.set(town.country, (votes.get(town.country) ?? 0) + town.weight);
    cells.set(key, votes);
  }
  return cells;
}
const first = (votes) => [...votes].sort((a, b) => b[1] - a[1])[0][0];
const big = {};
const shared = new Set();
for (const [key, votes] of vote(SIZE)) {
  if (votes.size > 1) shared.add(key);
  else if (home.has(first(votes))) big[key] = first(votes);
}
const small = {};
for (const [key, votes] of vote(FINE)) {
  const [y, x] = key.split('_').map((one) => Number(one) * FINE);
  if (shared.has(`${Math.floor(y / SIZE)}_${Math.floor(x / SIZE)}`) && home.has(first(votes))) small[key] = first(votes);
}
const sorted = (one) => Object.fromEntries(Object.entries(one).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync('public/monde/pays.json', JSON.stringify({ size: SIZE, fine: FINE, big: sorted(big), small: sorted(small) }));
console.log(`${Object.keys(big).length} grandes cases, ${Object.keys(small).length} petites, ${home.size} pays`);
