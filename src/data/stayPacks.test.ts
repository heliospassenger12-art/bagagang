/** Les fichiers préparés (`scripts/stay/`) : tous présents, entiers, et bien ceux que l'app ira chercher. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { inFranceCatalog, readFranceIndex } from '@/domain/franceCatalog';
import { readStayPack } from '@/domain/stayPack';
import { catalogKey, catalogPoint } from '@/domain/tripCatalog';
import { sanitizeTransitLines, transitKey } from '@/domain/transitLines';
import { knownStopPoint } from '@/features/roadtrip/routePoints';

import { STAY_PACKS } from './stayPacks';
import { TRANSIT_PACKS } from './transitPacks';

const DIR = join(__dirname, '..', '..', 'public', 'stay');
const json = (path: string) => JSON.parse(readFileSync(join(DIR, path), 'utf8')) as { lines?: unknown[]; daily?: unknown[] };
const files = (path: string) => (existsSync(join(DIR, path)) ? readdirSync(join(DIR, path)).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort() : []);

it('chaque destination préparée a son fichier, lisible sans rien perdre', () => {
  expect(files('.')).toEqual([...STAY_PACKS]);
  for (const key of STAY_PACKS) {
    const raw = json(`${key}.json`);
    const pack = readStayPack(key, raw);
    expect([key, pack?.daily.length]).toEqual([key, raw.daily?.length]);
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
  const index = readFranceIndex(france)!;
  for (const name of ['Lyon', 'Strasbourg', 'Annecy']) {
    expect(STAY_PACKS).not.toContain(key(name));
    expect([name, inFranceCatalog(index, knownStopPoint(name)!)]).toEqual([name, true]);
  }
  for (const name of ['Lyon', 'Strasbourg']) expect(TRANSIT_PACKS).toContain(transitKey(knownStopPoint(name)!));
});
