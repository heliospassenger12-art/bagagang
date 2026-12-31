/** Les fichiers préparés (`scripts/stay/`) : tous présents, entiers, et bien ceux que l'app ira chercher. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { saysClosed } from '@/domain/closedPlaces';
import type { PlaceKind } from '@/domain/places';
import { inSiteCatalog, readSiteIndex, siteTiles } from '@/domain/siteCatalog';
import { readStayPack } from '@/domain/stayPack';
import { catalogKey, catalogPoint } from '@/domain/tripCatalog';
import { sanitizeTransitLines, transitKey } from '@/domain/transitLines';
import { knownStopPoint } from '@/features/roadtrip/routePoints';

import { CATALOG_CITIES, catalogCityFor } from './catalog';
import { STAY_PACKS } from './stayPacks';
import { TRANSIT_PACKS } from './transitPacks';
import { TRANSPORT_CITIES } from './transport';

const DIR = join(__dirname, '..', '..', 'public', 'stay');
const json = (path: string) => JSON.parse(readFileSync(join(DIR, path), 'utf8')) as { lines?: unknown[]; daily?: [id: string, name: string, kind: PlaceKind, latitude: number, longitude: number, themes?: string, hours?: string][] };
const files = (path: string) => (existsSync(join(DIR, path)) ? readdirSync(join(DIR, path)).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort() : []);

it('chaque destination préparée a son fichier, lisible sans rien perdre', () => {
  expect(files('.')).toEqual([...STAY_PACKS]);
  for (const key of STAY_PACKS) {
    const raw = json(`${key}.json`);
    const pack = readStayPack(key, raw);
    // Une supérette « closed » dans sa propre fiche n'est pas montrée : c'est la seule chose que l'on saute.
    expect([key, pack?.daily.length]).toEqual([key, raw.daily?.filter(([, name, kind, , , , hours]) => !saysClosed(name, hours ?? '', kind)).length]);
  }
});

it('chaque ville préparée a ses lignes', () => {
  expect(files('lignes')).toEqual([...TRANSIT_PACKS]);
  for (const key of TRANSIT_PACKS) {
    const lines = json(`lignes/${key}.json`).lines ?? [];
    expect([key, sanitizeTransitLines(lines).length]).toEqual([key, lines.length]);
    expect(lines.length).toBeGreaterThan(0);
  }
});

it('la Laponie est préparée ; la France n’en a pas besoin, elle est déjà là tout entière', () => {
  const key = (name: string) => catalogKey(catalogPoint(knownStopPoint(name)!));
  expect(STAY_PACKS).toContain(key('Laponie'));
  const france = JSON.parse(readFileSync(join(DIR, '..', 'france', 'index.json'), 'utf8')) as unknown;
  const index = readSiteIndex(france)!;
  for (const name of ['Lyon', 'Strasbourg', 'Annecy']) {
    expect(STAY_PACKS).not.toContain(key(name));
    expect([name, inSiteCatalog(index, knownStopPoint(name)!)]).toEqual([name, true]);
  }
  const world = readSiteIndex(JSON.parse(readFileSync(join(DIR, '..', 'monde', 'index.json'), 'utf8')))!;
  for (const [latitude, longitude] of [[41.9, 12.5], [35.68, 139.69], [40.71, -74], [-23.55, -46.63], [28.61, 77.21], [-33.87, 151.21], [6.45, 3.39]]) {
    const point = { latitude: latitude!, longitude: longitude! };
    expect(inSiteCatalog(world, point)).toBe(true);
    for (const layer of ['sorties', 'table'] as const) expect(siteTiles(world, layer, point, 5).length).toBeGreaterThan(0);
  }
  for (const [folder, one] of [['france', index], ['monde', world]] as const)
    for (const layer of ['sorties', 'table'] as const) expect(readdirSync(join(DIR, '..', folder, layer)).length).toBe(one.tiles[layer].length);
  for (const name of ['Lyon', 'Strasbourg']) expect(TRANSIT_PACKS).toContain(transitKey(knownStopPoint(name)!));
});

it('une place centrale (`heart`) ou un guide des transports ne décroche jamais une ville de ses lignes préparées', () => {
  const guided = TRANSPORT_CITIES.filter((city) => !city.generic && catalogCityFor(city.name));
  expect(guided.map((city) => city.name)).toEqual(expect.arrayContaining(['Lyon', 'Strasbourg']));
  const lost = guided.filter((city) => TRANSIT_PACKS.includes(transitKey(knownStopPoint(city.name)!)!) && !TRANSIT_PACKS.includes(transitKey(city.center)!));
  expect(lost.map((city) => city.name)).toEqual([]);
  const moved = CATALOG_CITIES.filter((city) => city.heart && !TRANSIT_PACKS.includes(transitKey(knownStopPoint(city.name)!)!));
  expect(moved.map((city) => city.name)).toEqual([]);
});
