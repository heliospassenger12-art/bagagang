/**
 * Ville hors catalogue : options génériques. Pour le réseau local (métro, bus, taxis officiels,
 * navettes de l'aéroport), on ouvre une recherche web : l'app ne connaît pas l'opérateur.
 */
import { normalizeTransportText, type TransportCity } from '@/domain/transport';

import { optionFactory, webSearchUrl } from './build';
import { sharedOptions } from './shared';

/** Options valables (presque) partout, pour la ville `name` saisie dans la destination. */
export function genericTransportCity(name: string): TransportCity {
  const key = `generic-${normalizeTransportText(name).replace(/ /g, '-') || 'ville'}`;
  const opt = optionFactory(key);
  const shared = sharedOptions(key);
  return {
    key,
    name,
    // Le nom saisi suffit à reconnaître une arrivée (« Vol → Naples ») ; aucun point GPS connu.
    aliases: [normalizeTransportText(name)].filter((alias) => alias !== ''),
    center: { latitude: 0, longitude: 0 },
    hubs: [],
    generic: true,
    options: [
      opt('airport', 'airportBus', 'Navettes depuis l’aéroport', {
        summary: `Trains, navettes et cars entre l’aéroport et le centre de ${name} : recherchez l’option officielle.`,
        pros: ['Souvent bien moins cher qu’un taxi'],
        url: webSearchUrl(`navette aéroport centre ${name}`),
        hubs: [`${key}-arrival`],
      }),
      opt('transit', 'metro', `Transports en commun de ${name}`, {
        summary: 'Métro, bus ou tram : trouvez l’opérateur officiel, ses tarifs et ses pass touristiques.',
        pros: ['Économique', 'Pass à la journée fréquents'],
        url: webSearchUrl(`transports en commun ${name} site officiel billets`),
      }),
      shared.citymapper({
        name: 'Citymapper ou Moovit',
        summary: 'Calculent votre trajet en transports en commun dans la plupart des grandes villes du monde.',
      }),
      opt('taxi', 'taxi', 'Taxis officiels', {
        summary: 'Trouvez la compagnie de taxis officielle et ses tarifs (forfaits aéroport éventuels).',
        pros: ['Porte à porte'],
        tip: 'Toujours prendre un taxi à la file officielle, jamais un chauffeur qui vous aborde.',
        url: webSearchUrl(`taxi officiel ${name} tarif`),
      }),
      shared.uber({ summary: 'Disponible dans de nombreuses villes : ouvrez l’app sur place pour voir l’offre.' }),
      shared.bolt({ summary: 'Présent dans beaucoup de villes d’Europe et d’ailleurs, souvent moins cher.' }),
      shared.freeNow({ summary: 'Commande de taxis officiels dans de nombreuses villes européennes.' }),
      shared.lime(),
      shared.dott(),
      opt('bike', 'bike', 'Vélos en libre-service', {
        summary: `Beaucoup de villes ont leurs vélos en libre-service : vérifiez s’il en existe à ${name}.`,
        pros: ['Économique', 'Bon pour les petites distances'],
        url: webSearchUrl(`vélos en libre-service ${name}`),
      }),
      opt('walk', 'walk', 'À pied', {
        summary: 'Pour moins de 1,5 km, la marche est souvent le plus simple et le plus agréable.',
        price: 'Gratuit',
        pros: ['Gratuit', 'On découvre la ville'],
        url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
      }),
      shared.rentalcars(),
      opt('car-sharing', 'carSharing', 'Autopartage', {
        summary: 'Voitures en libre-service à la minute ou à l’heure, si la ville en propose.',
        pros: ['Sans agence'],
        url: webSearchUrl(`autopartage voiture ${name}`),
      }),
      opt('trains', 'train', 'Trains régionaux et grandes lignes', {
        summary: `Pour une excursion autour de ${name} : trouvez la compagnie ferroviaire du pays.`,
        pros: ['Centre à centre'],
        url: webSearchUrl(`train depuis ${name} horaires billets`),
      }),
      shared.blablacar(),
      shared.flixbus(),
    ],
  };
}
