/**
 * Le fuseau de chaque station de ski et de chaque idée de « Où partir ? » quand ce n'est pas celui que l'app donne au pays (États-Unis, Canada,
 * Mexique, Brésil…) : celui de la ville la plus proche du même pays (`public/villes/`, GeoNames) → `src/data/timezones.ts` (GÉNÉRÉ).
 *
 *     node docs/ski/fuseaux.mjs        sans Internet, à relancer après `docs/ski/gen.py` et `docs/destinations/inspiration.py`
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const countries = {};
for (const [, code, row] of read('src/data/townCountries.ts').matchAll(/^ {2}([A-Z]{2}): (\[.*\]),$/gm)) countries[code] = JSON.parse(row);
const codeOf = new Map(Object.entries(countries).map(([code, [name]]) => [name, code]));

const towns = {};
for (const file of fs.readdirSync(path.join(ROOT, 'public/villes'))) {
  for (const [, country, , lat, lon, , zone] of JSON.parse(read(`public/villes/${file}`))) (towns[country] ??= []).push([lat, lon, zone || countries[country]?.[1]]);
}

const rad = Math.PI / 180;
function zoneAt(country, lat, lon) {
  let best = null;
  let least = Infinity;
  const wide = Math.cos(lat * rad);
  for (const [a, b, zone] of towns[country] ?? []) {
    const far = (a - lat) ** 2 + ((b - lon) * wide) ** 2;
    if (far < least) [least, best] = [far, zone];
  }
  return best;
}

const found = {};
const add = (id, country, lat, lon) => {
  const zone = zoneAt(country, lat, lon);
  if (zone && zone !== countries[country][1]) found[id] = zone;
};
for (const file of ['resorts', 'resortsAmerica', 'resortsAsia', 'resortsSouth']) {
  for (const [, row] of read(`src/data/ski/${file}.ts`).matchAll(/^ {2}(\[".*\]),$/gm)) {
    const [id, , country, lat, lon] = JSON.parse(row);
    add(id, country, lat, lon);
  }
}
const themes = JSON.parse(read('src/data/inspiration.ts').match(/InspirationTheme\[\] = ([\s\S]*);\s*$/)[1]);
for (const { destinations } of themes) for (const { id, country, point } of destinations) if (point && codeOf.has(country)) add(id, codeOf.get(country), point.latitude, point.longitude);

const lines = Object.entries(found).sort(([a], [b]) => a.localeCompare(b)).map(([id, zone]) => `  '${id}': '${zone}',`);
fs.writeFileSync(
  path.join(ROOT, 'src/data/timezones.ts'),
  `// GÉNÉRÉ par docs/ski/fuseaux.mjs — ne pas modifier à la main.
import type { TimeZone } from '@/domain/types';

/** Fuseau d'une station de ski (fiche Wikidata) ou d'une idée de « Où partir ? » (son identifiant), quand ce n'est pas celui du pays. */
export const TIMEZONES: Readonly<Record<string, TimeZone>> = {
${lines.join('\n')}
};
`,
);
console.log(lines.length, 'fuseaux à part');
