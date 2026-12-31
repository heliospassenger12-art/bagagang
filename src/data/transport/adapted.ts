/**
 * Transport adapté à la demande, ville par ville : ce que dit la page OFFICIELLE du service, lue à la date indiquée. Tenu à la main,
 * jamais complété de mémoire. Une ville absente : l'écran propose une recherche web neutre.
 */
export interface AdaptedService {
  /** Nom de la ville, comme dans le catalogue des transports. */
  city: string;
  name: string;
  /** Clé de `transport.adapted.services`. */
  key: 'mobistras' | 'optibus' | 'sibra';
  url: string;
  phone: string;
  readOn: string;
}

export const ADAPTED_SERVICES: readonly AdaptedService[] = [
  { city: 'Strasbourg', name: 'Mobistras', key: 'mobistras', phone: '03 68 98 51 15', readOn: '2026-12-31', url: 'https://www.cts-strasbourg.eu/fr/nous-connaitre/notre-reseau/transports-a-la-demande/mobistras/' },
  { city: 'Lyon', name: 'Optibus', key: 'optibus', phone: '04 37 25 24 24', readOn: '2026-12-31', url: 'https://www.optibus.fr/fr/' },
  { city: 'Annecy', name: 'Sibra Access', key: 'sibra', phone: '04 65 40 60 06', readOn: '2026-12-31', url: 'https://mobilites.grandannecy.fr/sibra-access-1419' },
];

export const adaptedServiceOf = (city: string): AdaptedService | null => ADAPTED_SERVICES.find((one) => one.city === city) ?? null;

/** Stationnement avec la carte mobilité inclusion : page de Service Public (lue le 31/12/2026). */
export const PARKING_CARD_URL = 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34049';
