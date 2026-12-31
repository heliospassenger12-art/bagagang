/**
 * Lyon et Strasbourg : relevé du 31 décembre 2026 (sources dans `docs/transports/lyon-strasbourg.md`). Prix INDICATIFS.
 * Les travaux ont leurs dates : la page ne les montre que si le voyage tombe dedans, ils disparaissent donc tout seuls.
 */
import type { TransportCity } from '@/domain/transport';

import { optionFactory } from './build';
import { sharedOptions } from './shared';

// ---------------------------------------------------------------------------
// Lyon
// ---------------------------------------------------------------------------

const lyon = optionFactory('lyon');
const lyonShared = sharedOptions('lyon');
const TCL_STORES = {
  ios: 'https://apps.apple.com/us/app/tcl/id579379606',
  android: 'https://play.google.com/store/apps/details?id=com.micropole.android.tcl_mobile',
};

export const LYON_TRANSPORT: TransportCity = {
  key: 'lyon',
  name: 'Lyon',
  aliases: ['lyon'],
  center: { latitude: 45.7578, longitude: 4.8322 },
  hubs: [
    {
      id: 'lyon-lys',
      kind: 'airport',
      name: 'Aéroport Lyon-Saint-Exupéry',
      aliases: ['saint exupery', 'lys'],
      point: { latitude: 45.7256, longitude: 5.0811 },
    },
    {
      id: 'lyon-part-dieu',
      kind: 'station',
      name: 'Gare de Lyon-Part-Dieu',
      aliases: ['part dieu'],
      point: { latitude: 45.7608, longitude: 4.8593 },
    },
    {
      id: 'lyon-perrache',
      kind: 'station',
      name: 'Gare de Lyon-Perrache',
      aliases: ['perrache'],
      point: { latitude: 45.7506, longitude: 4.8252 },
    },
  ],
  works: [
    {
      id: 'lyon-metro-c',
      from: '2026-11-02',
      until: '2027-03-31',
      title: 'Métro C à l’arrêt',
      text: 'Des bus le remplacent entre Cuire et l’Hôtel de Ville. Pas de reprise avant fin mars 2027.',
      url: 'https://www.tcl.fr/',
    },
    {
      id: 'lyon-f1',
      from: '2027-01-04',
      until: '2027-03-21',
      title: 'Funiculaire F1 (Saint-Just) fermé',
      text: 'Le F2 vers Fourvière roule normalement.',
      url: 'https://www.tcl.fr/',
    },
    {
      id: 'lyon-metro-d-hiver',
      from: '2027-01-04',
      until: '2027-03-09',
      title: 'Métro D coupé les lundis et mardis soir',
      text: 'Derniers départs vers 21 h 15.',
      url: 'https://www.tcl.fr/',
    },
    {
      id: 'lyon-metro-d-printemps',
      from: '2027-03-15',
      until: '2027-05-26',
      title: 'Métro D coupé du lundi au mercredi soir',
      text: 'Vérifiez l’heure du dernier métro sur le site des TCL.',
      url: 'https://www.tcl.fr/',
    },
  ],
  options: [
    lyon('rhonexpress', 'airportTrain', 'Rhônexpress', {
      summary: 'Le tram direct entre l’aéroport et la gare Part-Dieu.',
      price: '16 € l’aller, 28 € l’aller-retour (12-25 ans : 10,70 € et 20,30 €)',
      duration: 'Moins de 30 min, toutes les 15 min de 6 h à 21 h',
      pros: ['Direct', 'Évite les bouchons'],
      url: 'https://www.rhonexpress.fr/',
      hubs: ['lyon-lys'],
    }),
    lyon('bus-47', 'airportBus', 'Bus 47 puis tram T3', {
      operator: 'TCL',
      summary: 'Le moins cher : bus 47 jusqu’à « Meyzieu ZI », puis tram T3 vers la Part-Dieu.',
      price: 'Au tarif TCL',
      pros: ['Bien moins cher que le Rhônexpress'],
      tip: 'Tous les bus 47 ne vont pas jusqu’à l’aéroport : regardez l’horaire avant.',
      url: 'https://www.tcl.fr/en/help/tcl-network/how-do-i-get-to-lyon-from-saint-exupery-airport',
      hubs: ['lyon-lys'],
    }),
    lyon('taxi', 'taxi', 'Taxis de Lyon', {
      summary: 'Taxi Radio : 04 72 10 86 86. Allo Taxi : 04 72 10 41 06. Jour et nuit.',
      price: 'Au compteur ; environ 70 € entre l’aéroport et le centre',
      pros: ['Jour et nuit', 'Pratique avec des bagages'],
      url: 'https://www.lyonaeroports.com/en/services/taxi',
      hubs: ['lyon-lys', 'lyon-part-dieu', 'lyon-perrache'],
      alsoInCity: true,
    }),
    lyon('metro', 'metro', 'Métro et funiculaires', {
      operator: 'TCL',
      summary: '4 lignes de métro (A à D). Le funiculaire F2 monte du Vieux-Lyon à Fourvière.',
      price: 'Ticket 1 h : 2,10 €, correspondances comprises',
      duration: 'Jusqu’à 2 h du matin les vendredis et samedis',
      pros: ['Le plus rapide', 'Carte bancaire acceptée sur les valideurs rouges'],
      url: 'https://www.tcl.fr/',
      stores: TCL_STORES,
      hubs: ['lyon-part-dieu', 'lyon-perrache'],
      alsoInCity: true,
    }),
    lyon('tram-bus', 'tram', 'Tram et bus', {
      operator: 'TCL',
      summary: 'Pour la Confluence, la Croix-Rousse, le parc OL et les quartiers sans métro.',
      price: 'Même ticket que le métro',
      pros: ['Vue sur la ville'],
      url: 'https://www.tcl.fr/lignes',
      stores: TCL_STORES,
    }),
    lyon('day-pass', 'transitPass', 'Pass TCL 24 h', {
      operator: 'TCL',
      summary: 'Métro, tram, bus et funiculaires à volonté pendant 24 heures.',
      price: '7,10 €',
      pros: ['Rentable dès 4 trajets'],
      url: 'https://www.tcl.fr/',
    }),
    lyon('city-card', 'transitPass', 'Lyon City Card', {
      operator: 'Office du tourisme',
      summary: 'Transports, musées et visites en une carte, de 1 à 4 jours.',
      pros: ['Utile si vous visitez beaucoup'],
      url: 'https://shop.visiterlyon.com/lyon-city-card',
    }),
    lyonShared.citymapper(),
    lyonShared.uber({ hubs: ['lyon-lys', 'lyon-part-dieu', 'lyon-perrache'], alsoInCity: true }),
    lyonShared.bolt({ summary: 'VTC : la voiture se commande dans l’app.', pros: ['Prix affiché avant de partir'] }),
    lyon('velov', 'bike', 'Vélo’v', {
      summary: 'Les vélos en libre-service de la ville.',
      price: 'Environ 4 € les 24 h, 30 premières minutes de chaque trajet comprises',
      pros: ['Bien pour longer les quais'],
      url: 'https://velov.grandlyon.com/',
    }),
    lyon('walk', 'walk', 'Presqu’île et Vieux-Lyon à pied', {
      summary: 'Bellecour, les Terreaux, le Vieux-Lyon et ses traboules se suivent à pied.',
      price: 'Gratuit',
      pros: ['Tout est proche'],
      url: 'https://www.visiterlyon.com/',
    }),
    lyon('zfe', 'carRental', 'En voiture : la vignette', {
      summary: 'Seuls les véhicules Crit’Air 0, 1 et 2 roulent et stationnent dans la zone à faibles émissions.',
      pros: ['Vérifiez avant de venir'],
      tip: 'Vignette Crit’Air obligatoire.',
      url: 'https://zfe.grandlyon.com/',
    }),
    lyonShared.rentalcars(),
    lyonShared.blablacar(),
    lyonShared.flixbus(),
  ],
};

// ---------------------------------------------------------------------------
// Strasbourg
// ---------------------------------------------------------------------------

const strasbourg = optionFactory('strasbourg');
const strasbourgShared = sharedOptions('strasbourg');
const CTS_STORES = {
  ios: 'https://apps.apple.com/fr/app/cts-transports-strasbourg/id1241895758',
  android: 'https://play.google.com/store/apps/details?id=fr.cts.strasbourg.ugo',
};

export const STRASBOURG_TRANSPORT: TransportCity = {
  key: 'strasbourg',
  name: 'Strasbourg',
  aliases: ['strasbourg', 'strassburg'],
  // Le point de la ville, pas la place de la cathédrale : le plan des lignes préparé (`transitPacks.ts`) est rangé sous lui.
  center: { latitude: 48.5734, longitude: 7.7521 },
  hubs: [
    {
      id: 'strasbourg-sxb',
      kind: 'airport',
      name: 'Aéroport de Strasbourg',
      aliases: ['entzheim', 'sxb'],
      point: { latitude: 48.5383, longitude: 7.6282 },
    },
    {
      id: 'strasbourg-gare',
      kind: 'station',
      name: 'Gare de Strasbourg',
      aliases: ['gare de strasbourg', 'strasbourg ville'],
      point: { latitude: 48.5843, longitude: 7.734 },
    },
  ],
  options: [
    strasbourg('airport-train', 'airportTrain', 'Train de l’aéroport', {
      operator: 'TER Grand Est',
      summary: 'Le train relie l’aéroport à la gare de Strasbourg.',
      price: 'Quelques euros',
      duration: 'Environ 8 min, plusieurs trains par heure',
      pros: ['Très rapide', 'Arrive au bord du centre'],
      url: 'https://www.strasbourg.aeroport.fr/en/passengers/car-parks-and-access/shuttle-train/',
      hubs: ['strasbourg-sxb'],
    }),
    strasbourg('taxi', 'taxi', 'Taxi 13', {
      summary: 'La centrale de taxis de Strasbourg : 03 88 36 13 13, jour et nuit.',
      price: 'Au compteur',
      pros: ['Jour et nuit'],
      url: 'https://taxi13.fr/',
      hubs: ['strasbourg-sxb', 'strasbourg-gare'],
      alsoInCity: true,
    }),
    strasbourg('tram', 'tram', 'Tram et bus', {
      operator: 'CTS',
      summary: '6 lignes de tram. Les lignes A, C et D passent à la gare ; la D va jusqu’à Kehl, en Allemagne.',
      price: 'Aller simple : 2,10 €, valable 1 h',
      duration: 'Du lundi au samedi, de 4 h 30 à 0 h 30',
      pros: ['Même ticket pour Kehl', 'Dessert tout le centre'],
      url: 'https://www.cts-strasbourg.eu/',
      stores: CTS_STORES,
      hubs: ['strasbourg-gare'],
      alsoInCity: true,
    }),
    strasbourg('day-pass', 'transitPass', 'Ticket CTS 24 h', {
      operator: 'CTS',
      summary: 'Tram et bus à volonté pendant 24 heures. Le « Trio » vaut pour 1 à 3 personnes.',
      price: 'Seul : 4,60 €. Trio : environ 10 €',
      pros: ['Rentable dès 3 trajets'],
      url: 'https://www.cts-strasbourg.eu/en/buy/our-tickets/occasional-tickets/24h-solo/index.html',
    }),
    strasbourg('city-card', 'transitPass', 'Strasbourg City Card', {
      operator: 'Office du tourisme',
      summary: 'Des réductions sur les visites pendant 7 jours.',
      price: '5 € (3,50 € de 3 à 17 ans)',
      pros: ['Valable une semaine'],
      url: 'https://shop.visitstrasbourg.fr/visite/strasbourg-city-card/',
    }),
    strasbourg('velhop', 'bike', 'Vélhop', {
      summary: 'Les vélos à louer de la ville : le centre est plat et plein de pistes cyclables.',
      price: '1,20 € l’heure, 7 € les 24 h',
      pros: ['Idéal pour la Petite France et la Neustadt'],
      url: 'https://velhop.strasbourg.eu/',
    }),
    strasbourg('walk', 'walk', 'La Grande Île à pied', {
      summary: 'De la gare à la cathédrale puis à la Petite France, tout se fait en marchant.',
      price: 'Gratuit',
      pros: ['Centre piéton'],
      url: 'https://www.visitstrasbourg.fr/',
    }),
    strasbourgShared.uber({ hubs: ['strasbourg-sxb', 'strasbourg-gare'], alsoInCity: true }),
    strasbourg('zfe', 'carRental', 'En voiture : la vignette', {
      summary: 'Les véhicules Crit’Air 4, 5 ou sans vignette sont interdits dans l’agglomération, jour et nuit.',
      pros: ['Vérifiez avant de venir'],
      tip: 'Vignette Crit’Air obligatoire.',
      url: 'https://www.strasbourg.eu/zfe-m',
    }),
    strasbourg('park-ride', 'carRental', 'Parkings relais', {
      operator: 'CTS',
      summary: 'Laissez la voiture à l’entrée de la ville et finissez en tram.',
      price: '4,20 € la journée, tram compris pour toute la voiture (7 personnes au plus)',
      pros: ['Bien moins cher que le centre'],
      url: 'https://www.cts-strasbourg.eu/en/buy/our-tickets/occasional-tickets/pr/',
    }),
    strasbourgShared.rentalcars(),
    strasbourgShared.blablacar(),
    strasbourgShared.flixbus(),
  ],
};
