import { CATALOG_CITIES } from '@/data/catalog';
import { DESTINATIONS, DESTINATION_COUNTRIES, PLACES } from '@/data/destinations';
import { CITY_TRANSIT } from '@/data/transport/cityTransit';

import {
  destinationDefaults,
  destinationLabel,
  findDestination,
  normalizeDestination,
  searchDestinations,
  type Destination,
} from './destinations';
import { CURRENCIES } from './money';

const LIST: Destination[] = [
  { key: 'split', name: 'Split', country: 'HR', aliases: ['spalato'] },
  { key: 'seville', name: 'Séville', country: 'ES', aliases: ['sevilla'] },
  { key: 'new-york', name: 'New York', country: 'US', aliases: ['nyc'] },
  { key: 'newcastle', name: 'Newcastle', country: 'GB' },
  { key: 'la', name: 'Los Angeles', country: 'US', timezone: 'America/Los_Angeles' },
];
const COUNTRIES = {
  HR: { name: 'Croatie', timezone: 'Europe/Zagreb', currency: 'EUR' },
  US: { name: 'États-Unis', timezone: 'America/New_York', currency: 'USD' },
  RS: { name: 'Serbie', timezone: 'Europe/Belgrade' },
};

describe('destinations reconnues', () => {
  it('reconnaît une ville quelle que soit l’écriture', () => {
    expect(normalizeDestination('  Düsseldorf ')).toBe('dusseldorf');
    expect(findDestination('split', LIST)?.key).toBe('split');
    expect(findDestination('SPLIT, Croatie', LIST)?.key).toBe('split');
    expect(findDestination('Sevilla', LIST)?.key).toBe('seville');
    expect(findDestination('seville', LIST)?.key).toBe('seville');
  });

  it('une ville inconnue ou incomplète ne trouve rien (et ne bloque rien)', () => {
    expect(findDestination('Spl', LIST)).toBeNull();
    expect(findDestination('Trifouilly-les-Oies', LIST)).toBeNull();
    expect(findDestination('   ', LIST)).toBeNull();
  });

  it('propose les villes pendant la saisie, celles qui commencent par le texte d’abord', () => {
    expect(searchDestinations('s', LIST)).toEqual([]);
    expect(searchDestinations('se', LIST).map((d) => d.key)).toEqual(['seville']);
    expect(searchDestinations('new', LIST).map((d) => d.key)).toEqual(['new-york', 'newcastle']);
    expect(searchDestinations('york', LIST).map((d) => d.key)).toEqual(['new-york']);
    expect(searchDestinations('ang', LIST).map((d) => d.key)).toEqual(['la']);
    // Déjà reconnue : plus de propositions.
    expect(searchDestinations('Split', LIST)).toEqual([]);
    expect(searchDestinations('zzz', LIST)).toEqual([]);
  });

  it('règle le fuseau et la devise, sans inventer une devise inconnue', () => {
    expect(destinationLabel(LIST[0], COUNTRIES)).toBe('Split, Croatie');
    expect(destinationDefaults(LIST[0], COUNTRIES)).toEqual({ timezone: 'Europe/Zagreb', currency: 'EUR' });
    expect(destinationDefaults(LIST[4], COUNTRIES)).toEqual({ timezone: 'America/Los_Angeles', currency: 'USD' });
    expect(destinationDefaults({ key: 'b', name: 'Belgrade', country: 'RS' }, COUNTRIES)).toEqual({
      timezone: 'Europe/Belgrade',
      currency: null,
    });
  });
});

describe('liste des villes de l’app', () => {
  it('chaque ville a un pays connu, un fuseau valide et une devise gérée par l’app', () => {
    for (const destination of DESTINATIONS) {
      const country = DESTINATION_COUNTRIES[destination.country];
      expect(country).toBeDefined();
      const { timezone, currency } = destinationDefaults(destination, DESTINATION_COUNTRIES);
      expect(() => new Intl.DateTimeFormat('fr-FR', { timeZone: timezone ?? '' })).not.toThrow();
      if (currency) expect(CURRENCIES[currency]).toBeDefined();
    }
  });

  it('aucun nom ni identifiant en double', () => {
    const keys = DESTINATIONS.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    const names = DESTINATIONS.flatMap((d) => [d.name, ...(d.aliases ?? [])].map(normalizeDestination));
    expect(new Set(names).size).toBe(names.length);
  });

  it('reconnaît toutes les villes qui ont déjà un guide ou des transports', () => {
    for (const known of [...CATALOG_CITIES.map((c) => c.name), ...CITY_TRANSIT.filter((c) => !c.at).map((c) => c.city)]) {
      // Avec un point (hors d'Europe), la ville se lit dans les fichiers de villes.
      // « Bâle-Mulhouse », « Cologne-Bonn » : chaque ville du nom double suffit. L'Algarve est une région.
      const found = Boolean(findDestination(known, PLACES)) || known.split('-').some((part) => findDestination(part, PLACES));
      expect([known, found]).toEqual([known, true]);
    }
  });
});
