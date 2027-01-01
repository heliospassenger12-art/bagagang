import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { FILL_TIERS, fillTier, fillTiles, fillView, inView, onGlobe, readFill, spreadOut } from './globeFill';

const ROOT = join(__dirname, '../../public/globe');
const read = (name: string) => {
  const file = readFill(JSON.parse(readFileSync(join(ROOT, `${name}.json`), 'utf8')));
  if (!file) throw new Error(`${name} illisible`);
  return file;
};

describe('globe rempli', () => {
  it('change d’étage en s’approchant, puis passe aux fichiers des voyages', () => {
    expect([1.1, 5, 8, 11].map(fillTier)).toEqual([0, 1, 2, -1]);
  });

  it('regarde des deux côtés de la ligne de changement de date', () => {
    const fiji = fillView(179.5, -17, 300, 2);
    expect(inView(fiji, { latitude: -17, longitude: -179.8 })).toBe(true);
    expect(inView(fiji, { latitude: -17, longitude: 170 })).toBe(false);
    expect(fillTiles(2, fiji).some((name) => name.includes('_-180'))).toBe(true);
  });

  it('lit peu de fichiers à la fois, même sur une vue large', () => {
    expect(fillTiles(2, fillView(2, 46, 4000, 2)).length).toBeLessThanOrEqual(12);
  });

  it('répartit les lieux au lieu de garder les plus lourds du même quartier', () => {
    const list = [5, 4, 3].map((weight) => ({ weight, lat: 0.1, lon: 0.1 })).concat({ weight: 1, lat: 1.5, lon: 1.5 });
    expect(spreadOut(list, { lon: 0, lat: 0, dLat: 2, dLon: 2 }, 4, 2, 9).map(({ weight }) => weight)).toEqual([5, 4, 1]);
  });

  it('ignore un fichier illisible', () => {
    for (const bad of [null, 3, {}, { places: [], towns: 4 }]) expect(() => readFill(bad)).not.toThrow();
  });

  it('a la Terre entière, avec des lieux lisibles et tous les comptes', () => {
    const { places, towns, totals } = read('0');
    expect(places.length).toBeGreaterThan(8000);
    expect(towns.length).toBeGreaterThan(1200);
    expect(Object.values(totals ?? {}).every((count) => count > 50_000)).toBe(true);
    expect(places.every(({ place }) => onGlobe(place.kind) && place.name && Math.abs(place.latitude) <= 90)).toBe(true);
  });

  it('a des plages et des villes en France, en Afrique et outre-mer', () => {
    for (const [lon, lat] of [[6.2, 43.1], [-17, 14.5], [-9.7, 30.5], [18.5, -34], [55.4, -21.1], [-61, 14.6]]) {
      const view = fillView(lon, lat, 120, 2);
      const files = fillTiles(2, view).filter((name) => existsSync(join(ROOT, `${name}.json`))).map(read);
      expect([lon, lat, files.some((file) => file.places.some(({ place }) => place.kind === 'beach' && inView(view, place)))]).toEqual([lon, lat, true]);
      expect(files.some(({ towns }) => towns.some((town) => town.counts.food > 0 && inView(view, town)))).toBe(true);
    }
  });

  it('reste léger', () => {
    FILL_TIERS.forEach(({ tile }, tier) => {
      const names = tile === 0 ? ['0.json'] : readdirSync(join(ROOT, String(tier))).map((name) => `${tier}/${name}`);
      const heaviest = Math.max(...names.map((name) => readFileSync(join(ROOT, name)).length));
      expect(heaviest).toBeLessThan(700_000);
    });
  });
});
