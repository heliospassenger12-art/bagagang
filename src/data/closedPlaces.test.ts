/** Un lieu de `docs/fermes/fermes.json` (fermé pour de bon ou pour longtemps) n'est plus dans aucun fichier livré. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', '..');
type Entry = [name: string, why: string, again?: string, source?: string];
const { fermes: closed, gardes: kept } = JSON.parse(readFileSync(join(ROOT, 'docs', 'fermes', 'fermes.json'), 'utf8')) as Record<'fermes' | 'gardes', Record<string, Entry>>;
const files = (folder: string, end = '.json') => readdirSync(join(ROOT, folder)).filter((name) => name.endsWith(end)).map((name) => join(ROOT, folder, name));
/** Fiches Wikidata écrites entre guillemets, seules (« Q9494 ») ou dans un identifiant (« lyon-q9494 »). */
const sheets = new RegExp(`["'](?:[\\w-]+-)?(?:${Object.keys(closed).filter((id) => id.startsWith('Q')).join('|')})["']`, 'i');
const rows = new RegExp(`\\["(?:${Object.keys(closed).filter((id) => !id.startsWith('Q')).join('|')})"`);
const guilty = (paths: string[], ids: RegExp) => paths.flatMap((path) => ids.exec(readFileSync(path, 'latin1'))?.map((found) => `${path.slice(ROOT.length)} ${found}`) ?? []);

describe('lieux fermés', () => {
  it('la liste est bien écrite : une raison, une date à revoir « AAAA-MM » ou rien, une source en https', () => {
    for (const [id, [name, why, again = '', source = '']] of [...Object.entries(closed), ...Object.entries(kept)]) {
      expect([id, /^(?:Q|[nwrq])\d+$/.test(id), name.length > 0, why.length > 0, /^(?:20\d\d-(?:0[1-9]|1[0-2]))?$/.test(again), /^(?:https:\/\/\S+)?$/.test(source)]).toEqual([id, true, true, true, true, true]);
    }
    expect(Object.keys(closed).filter((id) => id in kept)).toEqual([]);
    expect(Object.keys(closed).length).toBeGreaterThan(300);
  });

  it('aucun dans les visites, les idées, les tops, les guides et les stades', () => {
    const data = ['generated.ts', 'farParks.ts', 'photoCredits.ts', 'cities.ts', 'rome.ts'].map((name) => join(ROOT, 'src', 'data', 'catalog', name));
    const paths = [...files('public/lieux'), ...files('public/pays'), ...files('src/data/catalog/tops/rows', '.ts'), ...files('src/data/catalog/tops/around', '.ts'), ...data, join(ROOT, 'src/data/ski/resorts.ts'), join(ROOT, 'docs/stades/stades.json')];
    expect(paths.length).toBeGreaterThan(8000);
    expect(guilty(paths, sheets)).toEqual([]);
  });

  it('aucun dans les restos, loisirs et stades autour des villes', () => {
    const paths = ['france/sorties', 'france/table', 'monde/sorties', 'monde/table', 'stay'].flatMap((folder) => files(`public/${folder}`));
    expect(guilty(paths, rows)).toEqual([]);
  });
});
