import { INTEREST_THEMES } from '@/domain/interests';
import { nextOccurrence, SEASONAL_KINDS } from '@/domain/seasonalEvents';

import { CATALOG_CITIES } from './index';
import { SEASONAL_EVENTS } from './seasonalEvents';

describe('relevé des rendez-vous éphémères (fichier généré)', () => {
  it('rattache chaque rendez-vous à une ville du catalogue, sans doublon', () => {
    const cities = new Set(CATALOG_CITIES.map((city) => city.key));
    const ids = new Set<string>();
    for (const event of SEASONAL_EVENTS) {
      expect(event.at !== undefined || cities.has(event.city)).toBe(true);
      expect(ids.has(event.id)).toBe(false);
      ids.add(event.id);
    }
    expect(SEASONAL_EVENTS.length).toBeGreaterThan(0);
  });

  it('donne à chacun un nom, un texte, une source, un genre et des goûts connus', () => {
    for (const event of SEASONAL_EVENTS) {
      expect(event.name.trim().length).toBeGreaterThan(2);
      expect(event.description.length).toBeGreaterThanOrEqual(25);
      expect(event.wikipedia.trim()).not.toBe('');
      expect(SEASONAL_KINDS).toContain(event.kind);
      expect(event.themes.length).toBeGreaterThan(0);
      for (const theme of event.themes) expect(INTEREST_THEMES).toContain(theme);
      // « On peut s'y inscrire » ne se dit que d'une compétition sportive.
      if (event.join) expect(event.kind).toBe('sport');
    }
  });

  it('a pour chacun une règle lisible : une prochaine édition se calcule', () => {
    for (const event of SEASONAL_EVENTS) {
      const occurrence = nextOccurrence(event, '2027-01-01');
      expect(occurrence).not.toBeNull();
      // Jamais plus de quatre mois : une « période » plus longue n'est plus un rendez-vous éphémère.
      const days = (Date.parse(occurrence!.end) - Date.parse(occurrence!.start)) / 86_400_000;
      expect(days).toBeGreaterThanOrEqual(0);
      expect(days).toBeLessThanOrEqual(125);
    }
  });
});
