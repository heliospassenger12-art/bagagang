import { ALL_COUNTRIES } from '@/data/destinations';

import { skiDestinations, skiResorts } from './index';
import { SKI_RESORTS_DATE } from './resorts';

/**
 * Le fichier des stations est GÉNÉRÉ (docs/ski/gen.py). Ces contrôles relisent ce qui en sort :
 * aucune station sans pays connu de l'app, sans point sur un des continents relevés, ou avec un lien qui ne serait pas https.
 */
const EUROPE = { south: 34, north: 72, west: -25, east: 45 };
const AMERICA = { south: -56, north: 72, west: -170, east: -34 };
const ASIA = { south: 20, north: 72, west: 25, east: 150 };
const SOUTH = { south: -50, north: 38, west: -20, east: 180 };

describe('stations de ski relevées', () => {
  const resorts = skiResorts();

  it('contient des centaines de stations, datées, sans doublon de fiche', () => {
    expect(resorts.length).toBeGreaterThan(500);
    expect(SKI_RESORTS_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Set(resorts.map((resort) => resort.id)).size).toBe(resorts.length);
    for (const resort of resorts) expect(resort.id).toMatch(/^Q\d+$/);
  });

  it('chaque station a un nom lisible, un point sur un continent relevé, et des altitudes cohérentes', () => {
    for (const resort of resorts) {
      const where = `${resort.id} ${resort.name}`;
      expect([where, resort.name.trim().length >= 2 && resort.name.length <= 40]).toEqual([where, true]);
      const inside = [EUROPE, AMERICA, ASIA, SOUTH].some(
        (box) => resort.latitude >= box.south && resort.latitude <= box.north && resort.longitude >= box.west && resort.longitude <= box.east,
      );
      expect([where, inside]).toEqual([where, true]);
      if (resort.low !== null) expect([where, resort.low > -100 && resort.low < 5000]).toEqual([where, true]);
      if (resort.high !== null) expect([where, resort.high > 0 && resort.high < 5700]).toEqual([where, true]);
      if (resort.low !== null && resort.high !== null) expect([where, resort.low <= resort.high]).toEqual([where, true]);
      if (resort.website) expect([where, resort.website.startsWith('https://')]).toEqual([where, true]);
    }
  });

  it('chaque pays d’une station est connu de l’app : fuseau, devise et papiers suivent', () => {
    const countries = [...new Set(resorts.map((resort) => resort.country))].sort();
    for (const code of countries) {
      expect([code, Boolean(ALL_COUNTRIES[code])]).toEqual([code, true]);
    }
  });

  it('une station devient une destination au nom et au pays de sa fiche', () => {
    const destinations = skiDestinations();
    expect(destinations).toHaveLength(resorts.length);
    expect(new Set(destinations.map((destination) => destination.key)).size).toBe(destinations.length);
    for (const destination of destinations) expect(destination.key).toMatch(/^ski-Q\d+$/);
  });
});
