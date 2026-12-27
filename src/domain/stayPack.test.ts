/** Catalogue préparé d'avance : tout ou rien, et jamais une liste de commerces à trous autour d'un logement. */
import { packKeyFor, packPlaces, readStayPack } from './stayPack';
import { CATALOG_PARTS, type CatalogTask } from './tripCatalog';

const KEY = '45.900,6.130';
const row = (id: number, kind: string, latitude: number) => [`n${id}`, `Essai ${id}`, kind, latitude, 6.13];
const shops = (from: number, latitude: number) => [0, 1, 2].flatMap((n) => [
  row(from + n, 'supermarket', latitude), row(from + 10 + n, 'bakery', latitude), row(from + 20 + n, 'pharmacy', latitude), row(from + 30 + n, 'vet', latitude),
]);
const file = (daily: unknown[]) => ({ v: 1, at: '2026-12-27T14:00:00.000Z', parts: Object.fromEntries(CATALOG_PARTS.map((job) => [job, job === 'visit' ? [row(1, 'museum', 45.9)] : []])), daily });
const task = (latitude: number, job: CatalogTask['job'] = 'daily', snow = false) => ({ job, key: `${latitude.toFixed(3)},6.130`, point: { latitude, longitude: 6.13 }, snow });

describe('catalogue préparé', () => {
  it('se relit en entier, et un fichier abîmé ou incomplet est refusé', () => {
    const pack = readStayPack(KEY, file(shops(100, 45.9)));
    expect(pack?.parts.visit.map((place) => place.name)).toEqual(['Essai 1']);
    expect(pack?.daily).toHaveLength(12);
    expect(readStayPack(KEY, null)).toBeNull();
    expect(readStayPack(KEY, { ...file([]), v: 2 })).toBeNull();
    expect(readStayPack(KEY, { ...file([]), parts: { visit: [] } })).toBeNull();
    expect(readStayPack('ailleurs', file([]))).toBeNull();
  });

  it('sert le même centre, ou un logement assez proche pour les commerces seulement', () => {
    expect(packKeyFor(task(45.9, 'visit'), [KEY])).toBe(KEY);
    expect(packKeyFor(task(45.92, 'visit'), [KEY])).toBeNull();
    expect(packKeyFor(task(45.92), [KEY])).toBe(KEY);
    expect(packKeyFor(task(45.95), [KEY])).toBeNull();
    expect(packKeyFor(task(45.9, 'fun', true), [KEY])).toBeNull();
  });

  it('près d’un logement, ne garde que le cercle complet ; trop peu de commerces : on demandera à OpenStreetMap', () => {
    const pack = readStayPack(KEY, file([...shops(100, 45.92), ...shops(200, 45.86)]));
    if (!pack) throw new Error('illisible');
    expect(packPlaces(pack, task(45.92))?.map((place) => place.latitude)).toEqual(Array(12).fill(45.92));
    expect(packPlaces(pack, task(45.9))).toHaveLength(24);
    const poor = readStayPack(KEY, file([row(1, 'bakery', 45.92)]));
    expect(poor && packPlaces(poor, task(45.92))).toBeNull();
    expect(poor && packPlaces(poor, task(45.9))).toHaveLength(1);
  });
});
