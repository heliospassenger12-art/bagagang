import { transportLink } from '@/domain/partners';

import { PARTNER_PROGRAMS } from './partners';
import { SEARCH_SITES, searchSites } from './searchSites';

const all = Object.values(SEARCH_SITES).flat();
const ids = (step: 'tickets' | 'lodging', ...countries: string[]) => searchSites(step, countries).map((site) => site.id);

describe('chercher un billet ou un logement', () => {
  it('des pages d’accueil en https, sans rien du voyage ni suivi, chacune une seule fois', () => {
    for (const { url } of all) {
      expect(url).toMatch(/^https:\/\/[^?#]+$/);
      expect(transportLink(url, PARTNER_PROGRAMS)).toEqual({ url, partner: null });
    }
    expect(new Set(all.map((site) => site.id)).size).toBe(all.length);
    expect(new Set(all.map((site) => site.url)).size).toBe(all.length);
  });

  it('par genre, puis par ordre alphabétique : personne n’achète la première place', () => {
    for (const sites of Object.values(SEARCH_SITES)) {
      const kinds = [...new Set(sites.map((site) => site.what))];
      expect(sites.map((site) => site.name)).toEqual(
        kinds.flatMap((kind) => sites.filter((site) => site.what === kind).map((site) => site.name).sort((a, b) => a.localeCompare(b, 'fr'))),
      );
    }
  });

  it('pas de train pour New York, un bateau pour Tunis, des gîtes de France en France', () => {
    expect(ids('tickets', 'FR')).toEqual(SEARCH_SITES.tickets.map((site) => site.id));
    expect(ids('tickets', 'US')).toEqual(['google-flights', 'skyscanner']);
    expect(ids('tickets', 'TN')).toEqual(['google-flights', 'skyscanner', 'direct-ferries']);
    expect(ids('lodging', 'FR')).toContain('gites-de-france');
    expect(ids('lodging', 'IT')).not.toContain('gites-de-france');
    // Un road trip compte chaque pays.
    expect(ids('lodging', 'IT', 'FR')).toContain('gites-de-france');
  });

  it('pays inconnu : tout reste proposé', () => {
    expect(ids('tickets')).toHaveLength(SEARCH_SITES.tickets.length);
    expect(ids('lodging', 'ZZ')).toHaveLength(SEARCH_SITES.lodging.length);
  });
});
