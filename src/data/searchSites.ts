/**
 * Où chercher un billet ou un logement qu'on n'a pas encore : la page d'accueil de sites connus, sans rien du voyage dans l'adresse.
 * Rangés par genre, puis par ordre alphabétique ; aucun ne nous paie. Adresses relues le 30 décembre 2026.
 */
import { ALL_COUNTRIES } from './destinations';

export type SearchStep = 'tickets' | 'lodging';
export type SearchWhat = 'train' | 'plane' | 'bus' | 'boat' | 'hotel' | 'rental' | 'cottage' | 'hostel';

export interface SearchSite {
  id: string;
  name: string;
  url: string;
  what: SearchWhat;
  /** Fuseaux des pays où le site sert ; absent : partout. */
  zones?: RegExp;
}

const FRANCE = /^Europe\/Paris$/;
/** On y va sans avion. */
const BY_LAND = /^Europe\//;
const BY_SEA = /^(Europe\/|Africa\/(Algiers|Casablanca|Tunis)$)/;

export const SEARCH_SITES: Readonly<Record<SearchStep, readonly SearchSite[]>> = {
  tickets: [
    { id: 'sncf-connect', name: 'SNCF Connect', url: 'https://www.sncf-connect.com/', what: 'train', zones: BY_LAND },
    { id: 'trainline', name: 'Trainline', url: 'https://www.thetrainline.com/fr', what: 'train', zones: BY_LAND },
    { id: 'google-flights', name: 'Google Flights', url: 'https://www.google.com/travel/flights', what: 'plane' },
    { id: 'skyscanner', name: 'Skyscanner', url: 'https://www.skyscanner.fr/', what: 'plane' },
    { id: 'flixbus', name: 'FlixBus', url: 'https://www.flixbus.fr/', what: 'bus', zones: BY_LAND },
    { id: 'direct-ferries', name: 'Direct Ferries', url: 'https://www.directferries.fr/', what: 'boat', zones: BY_SEA },
  ],
  lodging: [
    { id: 'booking', name: 'Booking.com', url: 'https://www.booking.com/', what: 'hotel' },
    { id: 'abritel', name: 'Abritel', url: 'https://www.abritel.fr/', what: 'rental' },
    { id: 'airbnb', name: 'Airbnb', url: 'https://www.airbnb.fr/', what: 'rental' },
    { id: 'gites-de-france', name: 'Gîtes de France', url: 'https://www.gites-de-france.com/fr', what: 'cottage', zones: FRANCE },
    { id: 'hostelworld', name: 'Hostelworld', url: 'https://www.hostelworld.com/', what: 'hostel' },
  ],
};

/** Les sites utiles pour aller dans ces pays (codes « FR ») ; pays inconnu : tous. */
export function searchSites(step: SearchStep, countries: readonly string[]): readonly SearchSite[] {
  const zones = countries.flatMap((code) => ALL_COUNTRIES[code]?.timezone ?? []);
  return SEARCH_SITES[step].filter((site) => !site.zones || zones.length === 0 || zones.some((zone) => site.zones?.test(zone)));
}
