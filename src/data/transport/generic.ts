/**
 * Ville hors catalogue : options génériques. Pour le réseau local (métro, bus, taxis officiels,
 * navettes de l'aéroport), on ouvre une recherche web : l'app ne connaît pas l'opérateur.
 */
import {
  normalizeTransportText,
  type CityTransit,
  type CityTransitNetwork,
  type TransportCity,
  type TransportKind,
  type TransportOption,
} from '@/domain/transport';

import { optionFactory, webSearchUrl } from './build';
import { CITY_TRANSIT } from './cityTransit';
import { sharedOptions } from './shared';

/** Réseau officiel connu pour la ville saisie (nom exact ou un de ses alias), sinon `undefined`. */
export function cityTransitFor(name: string, list: readonly CityTransit[] = CITY_TRANSIT): CityTransit | undefined {
  return transitNamed(name, list)[0];
}

/** Tous les réseaux qui portent ce nom : Córdoba en a un en Argentine et un en Espagne. */
export function transitNamed(name: string, list: readonly CityTransit[] = CITY_TRANSIT): CityTransit[] {
  const needle = normalizeTransportText(name);
  if (!needle) return [];
  return list.filter((city) => city.aliases.some((alias) => normalizeTransportText(alias) === needle));
}

const MODE_KIND: Record<CityTransitNetwork['modes'][number], TransportKind> = {
  metro: 'metro',
  tram: 'tram',
  bus: 'bus',
  train: 'train',
  ferry: 'ferry',
  funicular: 'tram',
};

/** Un réseau officiel = une option (site + app d'itinéraires) ; une app de billets à part = une seconde option. */
function networkOptions(key: string, network: CityTransitNetwork, index: number): TransportOption[] {
  const opt = optionFactory(key);
  const kind = MODE_KIND[(['metro', 'tram', 'bus', 'train', 'ferry', 'funicular'] as const).find((m) => network.modes.includes(m)) ?? 'bus'];
  const planner = network.apps.find((app) => app.role !== 'tickets');
  const tickets = network.apps.find((app) => app.role === 'tickets');
  const storesOf = (app: CityTransitNetwork['apps'][number] | undefined) =>
    app ? { ...(app.ios ? { ios: app.ios } : {}), ...(app.android ? { android: app.android } : {}) } : undefined;
  const options: TransportOption[] = [
    opt(`network-${index}`, kind, network.name, {
      ...(network.operator ? { operator: network.operator } : {}),
      summary: network.summary || 'Réseau officiel de transports en commun.',
      pros: ['Réseau officiel'],
      url: network.url,
      ...(planner ? { stores: storesOf(planner) } : {}),
    }),
  ];
  if (tickets) {
    options.push(
      opt(`network-${index}-tickets`, 'transitPass', tickets.name, {
        summary: `Application officielle de billets de ${network.name}.`,
        pros: ['Billets sur le téléphone'],
        url: network.url,
        stores: storesOf(tickets),
      }),
    );
  }
  return options;
}

/** Options valables (presque) partout, pour la ville `name` saisie dans la destination. `inFrance` : ses trains sont ceux de la SNCF. */
export function genericTransportCity(name: string, transitList: readonly CityTransit[] = CITY_TRANSIT, inFrance = false): TransportCity {
  const key = `generic-${normalizeTransportText(name).replace(/ /g, '-') || 'ville'}`;
  const opt = optionFactory(key);
  const shared = sharedOptions(key);
  const known = cityTransitFor(name, transitList);
  const transit: TransportOption[] = known
    ? known.networks.flatMap((network, index) => networkOptions(key, network, index))
    : [
        opt('transit', 'metro', `Transports en commun de ${name}`, {
          summary: 'Métro, bus ou tram : trouvez l’opérateur officiel, ses tarifs et ses pass touristiques.',
          pros: ['Économique', 'Pass à la journée fréquents'],
          url: webSearchUrl(`transports en commun ${name} site officiel billets`),
        }),
      ];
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
      ...transit,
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
      inFrance
        ? opt('trains', 'train', 'Trains SNCF (TGV, Intercités, TER)', {
            summary: 'Pour venir ou pour une excursion : horaires et billets sur SNCF Connect.',
            pros: ['Centre à centre'],
            url: 'https://www.sncf-connect.com/',
          })
        : opt('trains', 'train', 'Trains régionaux et grandes lignes', {
            summary: `Pour une excursion autour de ${name} : trouvez la compagnie ferroviaire du pays.`,
            pros: ['Centre à centre'],
            url: webSearchUrl(`train depuis ${name} horaires billets`),
          }),
      shared.blablacar(),
      shared.flixbus(),
    ],
  };
}
