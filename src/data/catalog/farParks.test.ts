import { FUN_PARK_KINDS, FUN_PARK_THEMES } from '@/domain/places';

import { FAR_PARKS, FAR_PARKS_DATE } from './farParks';

/**
 * Le fichier des grands parcs est GÉNÉRÉ (docs/parcs/gen.py). Ces contrôles relisent ce qui en sort :
 * aucun parc sans texte, hors d'Europe, en double, ou avec un prix ou des horaires (les sources n'en donnent pas).
 */
describe('grands parcs de loisirs relevés', () => {
  /** Minuscules, sans accent ni ponctuation : « Zoo de Bâle » et « zoo de bale » sont le même nom. */
  const plain = (name: string) =>
    name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  it('contient au moins 50 parcs, datés, aux identifiants uniques', () => {
    expect(FAR_PARKS.length).toBeGreaterThanOrEqual(50);
    expect(FAR_PARKS_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Set(FAR_PARKS.map((park) => park.id)).size).toBe(FAR_PARKS.length);
    for (const park of FAR_PARKS) {
      expect(park.id).toMatch(/^parcs-q\d+$/);
      expect([park.id, park.wikidata]).toEqual([park.id, `Q${park.id.slice('parcs-q'.length)}`]);
    }
  });

  it('chaque parc a un point en Europe (Canaries, Madère et Açores compris)', () => {
    for (const park of FAR_PARKS) {
      const where = `${park.id} ${park.name}`;
      const inside = park.latitude >= 27 && park.latitude <= 72 && park.longitude >= -32 && park.longitude <= 45;
      expect([where, inside]).toEqual([where, true]);
    }
  });

  it('chaque parc a un genre permis et les goûts de ce genre, dont « Parcs de loisirs »', () => {
    for (const park of FAR_PARKS) {
      const where = `${park.id} ${park.name}`;
      expect([where, FUN_PARK_KINDS.includes(park.kind)]).toEqual([where, true]);
      const themes = FUN_PARK_THEMES[park.kind as keyof typeof FUN_PARK_THEMES];
      expect([where, park.themes]).toEqual([where, [...themes]]);
      expect([where, park.themes.includes('funParks')]).toEqual([where, true]);
    }
  });

  it('chaque parc a un nom, un texte et son article Wikipédia, mais ni prix, ni horaires, ni adresse, ni durée', () => {
    for (const park of FAR_PARKS) {
      const where = `${park.id} ${park.name}`;
      expect([where, park.name.trim().length >= 2]).toEqual([where, true]);
      expect([where, park.description.trim().length >= 25]).toEqual([where, true]);
      expect([where, Boolean(park.wikipedia)]).toEqual([where, true]);
      expect([where, park.city]).toEqual([where, 'parcs']);
      expect([where, park.price, park.priceNote, park.hours, park.address, park.durationMin]).toEqual([where, null, '', '', '', null]);
      expect([where, [2, 3, 4, 5].includes(park.escaleStars ?? 0)]).toEqual([where, true]);
    }
  });

  it('ne contient pas deux parcs du même nom', () => {
    const names = FAR_PARKS.map((park) => plain(park.name));
    const twice = names.filter((name, index) => names.indexOf(name) !== index);
    expect(twice).toEqual([]);
  });
});
