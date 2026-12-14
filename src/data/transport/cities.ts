/**
 * Transports des autres grandes villes du catalogue : Paris, Barcelone, Lisbonne, Londres,
 * Amsterdam, New York. Prix INDICATIFS relevés fin 2026 : toujours vérifier sur le site officiel.
 */
import type { TransportCity } from '@/domain/transport';

import { optionFactory } from './build';
import { sharedOptions } from './shared';

// ---------------------------------------------------------------------------
// Paris
// ---------------------------------------------------------------------------

const paris = optionFactory('paris');
const parisShared = sharedOptions('paris');

export const PARIS_TRANSPORT: TransportCity = {
  key: 'paris',
  name: 'Paris',
  aliases: ['paris'],
  center: { latitude: 48.8566, longitude: 2.3522 },
  hubs: [
    {
      id: 'paris-cdg',
      kind: 'airport',
      name: 'Aéroport Paris-Charles-de-Gaulle',
      aliases: ['charles de gaulle', 'cdg', 'roissy'],
      point: { latitude: 49.0097, longitude: 2.5479 },
    },
    {
      id: 'paris-ory',
      kind: 'airport',
      name: 'Aéroport de Paris-Orly',
      aliases: ['orly', 'ory'],
      point: { latitude: 48.7262, longitude: 2.3652 },
    },
    {
      id: 'paris-gare-lyon',
      kind: 'station',
      name: 'Gare de Lyon',
      aliases: ['gare de lyon'],
      point: { latitude: 48.8443, longitude: 2.3744 },
    },
    {
      id: 'paris-gare-nord',
      kind: 'station',
      name: 'Gare du Nord',
      aliases: ['gare du nord'],
      point: { latitude: 48.8809, longitude: 2.3553 },
    },
  ],
  options: [
    paris('rer-b', 'airportTrain', 'RER B', {
      operator: 'RATP / SNCF',
      summary: 'Relie Charles-de-Gaulle à Gare du Nord, Châtelet et Saint-Michel, toutes les 10 à 15 minutes.',
      price: 'Billet aéroport : 13 €',
      duration: '35 min jusqu’à Gare du Nord',
      pros: ['Évite les bouchons', 'Dessert le centre'],
      url: 'https://www.ratp.fr/',
      hubs: ['paris-cdg'],
    }),
    paris('roissybus', 'airportBus', 'Roissybus', {
      operator: 'RATP',
      summary: 'Car direct entre Charles-de-Gaulle et l’Opéra.',
      price: 'Billet aéroport : 13 €',
      duration: '60 à 75 min',
      pros: ['Direct jusqu’à l’Opéra', 'Place pour les bagages'],
      url: 'https://www.ratp.fr/',
      hubs: ['paris-cdg'],
    }),
    paris('metro-14', 'airportTrain', 'Métro 14 depuis Orly', {
      operator: 'RATP',
      summary: 'Depuis 2024, la ligne 14 relie Orly à Châtelet et Saint-Lazare, sans changement.',
      price: 'Billet aéroport : 13 €',
      duration: '25 min jusqu’à Châtelet',
      pros: ['Automatique et fréquent', 'Direct dans Paris'],
      url: 'https://www.ratp.fr/',
      hubs: ['paris-ory'],
    }),
    paris('airport-taxi', 'taxi', 'Taxi parisien à forfait', {
      summary: 'Prix fixes depuis les aéroports : CDG → rive droite 56 €, rive gauche 65 € ; Orly → rive gauche 36 €, rive droite 44 €.',
      price: 'Forfait de 36 à 65 € selon l’aéroport et la rive',
      pros: ['Prix fixe', 'Jusqu’à 4 personnes avec bagages'],
      tip: 'Uniquement la file officielle : refusez les chauffeurs qui vous abordent.',
      url: 'https://www.g7.fr/',
      hubs: ['paris-cdg', 'paris-ory'],
    }),
    paris('metro', 'metro', 'Métro parisien', {
      operator: 'RATP',
      summary: '16 lignes, une station tous les 500 m : le moyen le plus rapide dans Paris.',
      price: 'Ticket : 2,50 € (carte Navigo Easy ou app Bonjour RATP)',
      duration: 'Toutes les 2 à 6 min, de 5 h 30 à 1 h 15 (2 h 15 le week-end)',
      pros: ['Très dense', 'Rapide', 'Ticket sur le téléphone'],
      url: 'https://www.ratp.fr/',
    }),
    paris('bus', 'bus', 'Bus et Noctilien', {
      operator: 'RATP / Île-de-France Mobilités',
      summary: 'Pour voir la ville en roulant ; le Noctilien prend le relais la nuit.',
      price: 'Ticket : 2 €',
      pros: ['Vue sur la ville', 'Accessible aux poussettes'],
      url: 'https://www.ratp.fr/',
    }),
    paris('tram', 'tram', 'Tramways d’Île-de-France', {
      operator: 'RATP',
      summary: 'Surtout autour de Paris (T3 sur les boulevards des Maréchaux).',
      price: 'Ticket : 2 €',
      pros: ['Tout accessible', 'Agréable'],
      url: 'https://www.ratp.fr/',
    }),
    parisShared.citymapper(),
    paris('g7', 'taxi', 'Taxis G7', {
      summary: 'La plus grande compagnie de taxis parisiens, à commander dans l’app.',
      price: 'Prix du compteur (minimum environ 8 €)',
      pros: ['Voies de bus autorisées', 'Taxis officiels'],
      url: 'https://www.g7.fr/',
    }),
    parisShared.uber(),
    parisShared.bolt(),
    parisShared.freeNow(),
    paris('velib', 'bike', 'Vélib’ Métropole', {
      summary: 'Vélos en libre-service, mécaniques (verts) ou électriques (bleus), plus de 1 400 stations.',
      price: 'Pass 24 h : environ 5 € (classique) ou 10 € (électrique)',
      pros: ['Pistes cyclables partout', 'Stations très proches'],
      url: 'https://www.velib-metropole.fr/',
    }),
    paris('lime-bike', 'bike', 'Vélos électriques Lime et Dott', {
      summary: 'Les trottinettes en libre-service sont interdites à Paris depuis 2023, mais les vélos électriques restent là.',
      price: 'Environ 1 € + 0,30 € la minute',
      pros: ['À garer partout dans les zones prévues'],
      url: 'https://www.li.me/fr',
    }),
    paris('walk', 'walk', 'À pied', {
      summary: 'Paris est compacte : du Louvre à Notre-Dame en 20 minutes le long de la Seine.',
      price: 'Gratuit',
      pros: ['Le plus beau moyen de voir Paris'],
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),
    parisShared.rentalcars({ tip: 'Voiture déconseillée dans Paris (stationnement rare et cher, zone à faibles émissions).' }),
    paris('getaround', 'carSharing', 'Getaround', {
      summary: 'Louez la voiture d’un particulier ou d’un pro près de chez vous, ouverture avec le téléphone.',
      price: 'Dès 30 € la journée',
      pros: ['Sans agence', 'Idéal pour une excursion'],
      url: 'https://fr.getaround.com/',
    }),
    paris('sncf', 'train', 'Trains SNCF (TGV, TER, Transilien)', {
      summary: 'Versailles, Giverny ou une autre ville : tout se réserve sur SNCF Connect.',
      price: 'Transilien dès 2,50 € ; TGV dès 20 € réservé tôt',
      pros: ['Rapide', 'Départ des grandes gares parisiennes'],
      url: 'https://www.sncf-connect.com/',
    }),
    parisShared.blablacar(),
    parisShared.blablacarBus(),
    paris('batobus', 'ferry', 'Batobus', {
      summary: 'Bateau-bus sur la Seine : 9 escales (tour Eiffel, Louvre, Notre-Dame…), montez et descendez librement.',
      price: 'Pass 1 jour : environ 23 €',
      pros: ['Visite et transport à la fois'],
      url: 'https://www.batobus.com/',
    }),
  ],
};

// ---------------------------------------------------------------------------
// Barcelone
// ---------------------------------------------------------------------------

const bcn = optionFactory('barcelona');
const bcnShared = sharedOptions('barcelona');

export const BARCELONA_TRANSPORT: TransportCity = {
  key: 'barcelona',
  name: 'Barcelone',
  aliases: ['barcelone', 'barcelona'],
  center: { latitude: 41.3874, longitude: 2.1686 },
  hubs: [
    {
      id: 'barcelona-bcn',
      kind: 'airport',
      name: 'Aéroport de Barcelone-El Prat',
      aliases: ['el prat', 'bcn', 'prat'],
      point: { latitude: 41.2974, longitude: 2.0833 },
    },
    {
      id: 'barcelona-sants',
      kind: 'station',
      name: 'Gare de Barcelona-Sants',
      aliases: ['sants'],
      point: { latitude: 41.3793, longitude: 2.1404 },
    },
    {
      id: 'barcelona-port',
      kind: 'port',
      name: 'Port de Barcelone',
      aliases: ['port de barcelone', 'port of barcelona'],
      point: { latitude: 41.3714, longitude: 2.1797 },
    },
  ],
  options: [
    bcn('aerobus', 'airportBus', 'Aerobús', {
      summary: 'Car direct entre les terminaux T1/T2 et la place de Catalogne, toutes les 5 à 10 minutes.',
      price: 'Environ 7,25 € l’aller',
      duration: '35 min',
      pros: ['Très fréquent', 'Jusqu’au cœur de la ville'],
      url: 'https://www.aerobusbcn.com/fr',
      hubs: ['barcelona-bcn'],
    }),
    bcn('l9', 'airportTrain', 'Métro L9 Sud', {
      operator: 'TMB',
      summary: 'Métro depuis les deux terminaux vers Zona Universitària, avec correspondances.',
      price: 'Billet aéroport : 5,50 €',
      duration: '35 à 50 min',
      pros: ['Dessert le terminal T1 et T2'],
      url: 'https://www.tmb.cat/fr/',
      hubs: ['barcelona-bcn'],
    }),
    bcn('r2', 'airportTrain', 'Train R2 Nord (Rodalies)', {
      summary: 'Train depuis le terminal T2 vers Sants et Passeig de Gràcia.',
      price: 'Environ 4,90 € (ou T-casual)',
      duration: '25 min jusqu’à Sants',
      pros: ['Moins cher que l’Aerobús', 'Ticket T-casual accepté'],
      url: 'https://rodalies.gencat.cat/fr/',
      hubs: ['barcelona-bcn'],
    }),
    bcn('taxi', 'taxi', 'Taxi officiel (jaune et noir)', {
      summary: 'Aéroport → centre au compteur, avec supplément aéroport.',
      price: 'Environ 35 à 40 € aéroport → centre',
      pros: ['Porte à porte', 'Partout dans la ville'],
      url: 'https://www.taxi.amb.cat/',
      hubs: ['barcelona-bcn', 'barcelona-sants'],
      alsoInCity: true,
    }),
    bcn('metro', 'metro', 'Métro TMB', {
      operator: 'TMB',
      summary: '12 lignes, dont la L3 (Ramblas, Sagrada Família avec la L2/L5).',
      price: 'T-casual 10 trajets : environ 12,15 €',
      pros: ['Rapide', 'Ouvert toute la nuit le samedi'],
      url: 'https://www.tmb.cat/fr/',
    }),
    bcn('bus', 'bus', 'Bus TMB et NitBus', {
      operator: 'TMB',
      summary: 'Lignes H (horizontales) et V (verticales) faciles à suivre ; NitBus la nuit.',
      price: 'Même ticket que le métro',
      pros: ['Plan en quadrillage facile'],
      url: 'https://www.tmb.cat/fr/',
    }),
    bcn('hola', 'transitPass', 'Hola Barcelona (2 à 5 jours)', {
      summary: 'Trajets illimités en métro, bus et tram, trajets aéroport compris.',
      price: 'Environ 17 € (2 jours) à 38 € (5 jours)',
      pros: ['Inclut l’aéroport en métro'],
      url: 'https://www.holabarcelona.com/fr',
    }),
    bcnShared.citymapper(),
    bcnShared.freeNow(),
    bcn('cabify', 'rideHailing', 'Cabify', {
      summary: 'VTC espagnol très présent à Barcelone, prix fixé avant le départ.',
      price: 'Prix connu à l’avance',
      pros: ['Prix fixé', 'Paiement dans l’app'],
      url: 'https://cabify.com/fr',
    }),
    bcnShared.uber({ summary: 'À Barcelone, Uber commande surtout des taxis officiels.' }),
    bcn('donkey', 'bike', 'Vélos Donkey Republic', {
      summary: 'Le Bicing municipal est réservé aux habitants ; les visiteurs louent des vélos Donkey Republic dans l’app.',
      price: 'Environ 12 € la journée',
      pros: ['Pistes cyclables nombreuses', 'Agréable le long de la plage'],
      url: 'https://www.donkey.bike/fr/',
    }),
    bcn('cooltra', 'moped', 'Scooters et vélos Cooltra', {
      summary: 'Scooters électriques en libre-service, casques fournis.',
      price: 'Environ 0,30 € la minute',
      pros: ['Se faufile partout'],
      tip: 'Trottinettes en libre-service non autorisées à Barcelone.',
      url: 'https://www.cooltra.com/fr/',
    }),
    bcn('walk', 'walk', 'À pied', {
      summary: 'Barri Gòtic, Born et Ramblas se parcourent à pied ; prévoir le métro pour la Sagrada Família et le parc Güell.',
      price: 'Gratuit',
      pros: ['Ruelles du Barri Gòtic'],
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),
    bcnShared.rentalcars({ tip: 'Zone à faibles émissions (ZBE) en semaine : vérifiez la vignette de la voiture.' }),
    bcn('renfe', 'train', 'Trains Renfe et Rodalies', {
      summary: 'Montserrat, Sitges, Gérone ou Figueres en train depuis Sants ou Passeig de Gràcia.',
      price: 'Dès 4 à 15 € selon la destination',
      pros: ['Excursions faciles'],
      url: 'https://www.renfe.com/es/en',
    }),
    bcnShared.blablacar(),
    bcnShared.flixbus(),
    bcn('ferries', 'ferry', 'Ferries vers les Baléares', {
      operator: 'Comparateur Direct Ferries (Baleària, Trasmed…)',
      summary: 'Majorque, Minorque et Ibiza depuis le port de Barcelone.',
      price: 'Dès 50 € par personne',
      pros: ['Voiture à bord possible'],
      url: 'https://www.directferries.fr/',
      hubs: ['barcelona-port'],
      alsoInCity: true,
    }),
  ],
};

// ---------------------------------------------------------------------------
// Lisbonne
// ---------------------------------------------------------------------------

const lis = optionFactory('lisbon');
const lisShared = sharedOptions('lisbon');

export const LISBON_TRANSPORT: TransportCity = {
  key: 'lisbon',
  name: 'Lisbonne',
  aliases: ['lisbonne', 'lisboa', 'lisbon'],
  center: { latitude: 38.7116, longitude: -9.1399 },
  hubs: [
    {
      id: 'lisbon-lis',
      kind: 'airport',
      name: 'Aéroport Humberto-Delgado de Lisbonne',
      aliases: ['humberto delgado', 'lis', 'portela'],
      point: { latitude: 38.7742, longitude: -9.1342 },
    },
    {
      id: 'lisbon-oriente',
      kind: 'station',
      name: 'Gare d’Oriente',
      aliases: ['oriente'],
      point: { latitude: 38.7679, longitude: -9.0988 },
    },
    {
      id: 'lisbon-santa-apolonia',
      kind: 'station',
      name: 'Gare de Santa Apolónia',
      aliases: ['santa apolonia'],
      point: { latitude: 38.7137, longitude: -9.1225 },
    },
  ],
  options: [
    lis('airport-metro', 'airportTrain', 'Métro (ligne rouge) depuis l’aéroport', {
      operator: 'Metropolitano de Lisboa',
      summary: 'La ligne rouge part sous l’aéroport ; changement à Alameda ou São Sebastião pour le centre.',
      price: 'Environ 1,85 € + carte Viva Viagem (0,50 €)',
      duration: '25 min jusqu’au centre',
      pros: ['Le moins cher', 'Fréquent'],
      url: 'https://www.metrolisboa.pt/en/',
      hubs: ['lisbon-lis'],
    }),
    lis('aerobus', 'airportBus', 'Aerobus', {
      summary: 'Car direct vers Restauradores, Rossio et Cais do Sodré.',
      price: 'Environ 4 €',
      duration: '30 à 40 min',
      pros: ['Sans changement', 'Bagages faciles'],
      url: 'https://www.aerobus.pt/en-gb/',
      hubs: ['lisbon-lis'],
    }),
    lis('taxi', 'taxi', 'Taxi (beige ou vert et noir)', {
      summary: 'Aéroport → centre au compteur, bagages en supplément.',
      price: 'Environ 15 à 20 € aéroport → centre',
      pros: ['Bon marché pour une capitale', 'Porte à porte'],
      url: 'https://www.visitlisboa.com/fr',
      hubs: ['lisbon-lis', 'lisbon-oriente', 'lisbon-santa-apolonia'],
      alsoInCity: true,
    }),
    lis('metro', 'metro', 'Métro de Lisbonne', {
      summary: '4 lignes (bleue, jaune, verte, rouge) qui couvrent le centre ; Belém se rejoint en tram 15E ou en train.',
      price: 'Environ 1,85 € ; pass 24 h environ 7 €',
      pros: ['Rapide', 'Paiement par carte sans contact'],
      url: 'https://www.metrolisboa.pt/en/',
    }),
    lis('tram', 'tram', 'Trams Carris (dont le célèbre 28)', {
      operator: 'Carris',
      summary: 'Le tram 28 grimpe dans l’Alfama et la Graça ; le 15E file vers Belém.',
      price: 'Environ 3,10 € à bord, ou pass 24 h',
      pros: ['Inoubliable', 'Belém sans fatigue'],
      tip: 'Pickpockets fréquents dans le 28 : sac devant soi.',
      url: 'https://www.carris.pt/en/',
    }),
    lis('bus', 'bus', 'Bus Carris', {
      operator: 'Carris',
      summary: 'Complète le métro dans les quartiers en pente ; même carte Viva Viagem.',
      price: 'Environ 1,85 € avec la carte',
      pros: ['Dessert les collines'],
      url: 'https://www.carris.pt/en/',
    }),
    lisShared.citymapper(),
    lisShared.bolt({ summary: 'Le VTC le plus utilisé à Lisbonne, souvent moins cher qu’un taxi.' }),
    lisShared.uber(),
    lisShared.freeNow(),
    lisShared.lime({ tip: 'Les pentes et les pavés glissants : prudence en descente.' }),
    lis('gira', 'bike', 'Vélos Gira', {
      summary: 'Vélos en libre-service de la ville, électriques pour la plupart : parfait le long du Tage.',
      price: 'Pass 24 h : environ 2 €, puis à la minute',
      pros: ['Électriques', 'Piste le long du fleuve jusqu’à Belém'],
      url: 'https://www.gira-bicicletasdelisboa.pt/',
    }),
    lis('walk', 'walk', 'À pied', {
      summary: 'Baixa, Chiado et Alfama sont proches mais en pente : les ascenseurs et funiculaires aident.',
      price: 'Gratuit',
      pros: ['Miradouros à chaque coin de rue'],
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),
    lisShared.rentalcars({ summary: 'Pour l’Algarve, Óbidos ou la côte : comparez les loueurs de l’aéroport.' }),
    lis('cp', 'train', 'Trains CP (Sintra, Cascais)', {
      operator: 'Comboios de Portugal',
      summary: 'Sintra depuis Rossio (40 min) et Cascais depuis Cais do Sodré (40 min, en bord de mer).',
      price: 'Environ 2,40 € l’aller',
      pros: ['Excursions faciles', 'Très bon marché'],
      url: 'https://www.cp.pt/passageiros/en',
    }),
    lisShared.flixbus(),
    lisShared.blablacar(),
    lis('ferry', 'ferry', 'Bateaux Transtejo (Cacilhas)', {
      summary: 'Traversée du Tage vers Cacilhas pour la vue sur Lisbonne et le Cristo Rei.',
      price: 'Environ 1,40 €',
      duration: '10 min',
      pros: ['Vue unique sur la ville', 'Très bon marché'],
      url: 'https://ttsl.pt/en/',
    }),
  ],
};

// ---------------------------------------------------------------------------
// Londres
// ---------------------------------------------------------------------------

const lon = optionFactory('london');
const lonShared = sharedOptions('london');

export const LONDON_TRANSPORT: TransportCity = {
  key: 'london',
  name: 'Londres',
  aliases: ['londres', 'london'],
  center: { latitude: 51.5079, longitude: -0.1281 },
  hubs: [
    {
      id: 'london-lhr',
      kind: 'airport',
      name: 'Aéroport de Londres-Heathrow',
      aliases: ['heathrow', 'lhr'],
      point: { latitude: 51.47, longitude: -0.4543 },
    },
    {
      id: 'london-lgw',
      kind: 'airport',
      name: 'Aéroport de Londres-Gatwick',
      aliases: ['gatwick', 'lgw'],
      point: { latitude: 51.1537, longitude: -0.1821 },
    },
    {
      id: 'london-stn',
      kind: 'airport',
      name: 'Aéroport de Londres-Stansted',
      aliases: ['stansted', 'stn'],
      point: { latitude: 51.885, longitude: 0.235 },
    },
    {
      id: 'london-st-pancras',
      kind: 'station',
      name: 'Gare de St Pancras (Eurostar)',
      aliases: ['st pancras', 'saint pancras', 'eurostar'],
      point: { latitude: 51.5319, longitude: -0.1263 },
    },
  ],
  options: [
    lon('elizabeth', 'airportTrain', 'Elizabeth line', {
      operator: 'TfL',
      summary: 'De Heathrow à Paddington, Bond Street et Liverpool Street, sans changement.',
      price: 'Environ 13 £',
      duration: '30 à 40 min',
      pros: ['Moins cher que l’Express', 'Traverse tout le centre'],
      url: 'https://tfl.gov.uk/',
      hubs: ['london-lhr'],
    }),
    lon('heathrow-express', 'airportTrain', 'Heathrow Express', {
      summary: 'Train direct Heathrow → Paddington toutes les 15 minutes.',
      price: 'Dès 10 £ réservé tôt, 25 £ en gare',
      duration: '15 min',
      pros: ['Le plus rapide'],
      url: 'https://www.heathrowexpress.com/',
      hubs: ['london-lhr'],
    }),
    lon('piccadilly', 'airportTrain', 'Métro Piccadilly line', {
      operator: 'TfL',
      summary: 'Le métro relie Heathrow au centre (Piccadilly Circus, King’s Cross).',
      price: 'Environ 5,60 £ avec la carte sans contact',
      duration: '50 à 60 min',
      pros: ['Le moins cher'],
      url: 'https://tfl.gov.uk/',
      hubs: ['london-lhr'],
    }),
    lon('gatwick-express', 'airportTrain', 'Gatwick Express', {
      summary: 'Train direct Gatwick → Victoria toutes les 15 minutes ; Thameslink dessert aussi London Bridge et St Pancras.',
      price: 'Environ 20 £',
      duration: '30 min',
      pros: ['Rapide', 'Direct jusqu’à Victoria'],
      url: 'https://www.gatwickexpress.com/',
      hubs: ['london-lgw'],
    }),
    lon('stansted-express', 'airportTrain', 'Stansted Express', {
      summary: 'Train direct Stansted → Liverpool Street.',
      price: 'Environ 10 à 20 £',
      duration: '50 min',
      pros: ['Sans embouteillage'],
      url: 'https://www.stanstedexpress.com/',
      hubs: ['london-stn'],
    }),
    lon('national-express', 'airportBus', 'Cars National Express', {
      summary: 'Cars depuis les trois aéroports vers Victoria Coach Station, jour et nuit.',
      price: 'Dès 6 à 15 £',
      duration: '1 h à 1 h 30',
      pros: ['Le moins cher', 'Toute la nuit'],
      url: 'https://www.nationalexpress.com/en',
      hubs: ['london-lhr', 'london-lgw', 'london-stn'],
    }),
    lon('tube', 'metro', 'Métro (« Tube »)', {
      operator: 'TfL',
      summary: '11 lignes ; payez avec votre carte bancaire sans contact, la dépense du jour est plafonnée automatiquement.',
      price: 'Environ 2,90 £ le trajet en zone 1, plafond ≈ 8,90 £ par jour',
      pros: ['Plafond quotidien automatique', 'Pas de ticket à acheter'],
      url: 'https://tfl.gov.uk/',
    }),
    lon('bus', 'bus', 'Bus à impériale', {
      operator: 'TfL',
      summary: 'Les bus rouges : un tarif unique, et une heure de correspondances gratuites (« Hopper »).',
      price: '1,75 £ le trajet',
      pros: ['Vue depuis l’étage', 'Le moins cher'],
      tip: 'Pas d’argent liquide à bord : carte sans contact ou téléphone.',
      url: 'https://tfl.gov.uk/',
    }),
    lonShared.citymapper({ summary: 'Né à Londres : le meilleur calculateur de trajets de la ville.' }),
    lon('black-cab', 'taxi', 'Black cab', {
      summary: 'Les taxis noirs se hèlent dans la rue (voyant orange allumé) ; chauffeurs qui connaissent chaque rue.',
      price: 'Compteur, environ 15 à 25 £ pour 5 km',
      pros: ['Se hèle partout', 'Voies de bus'],
      url: 'https://tfl.gov.uk/modes/taxis-and-minicabs/',
      hubs: ['london-st-pancras'],
      alsoInCity: true,
    }),
    lonShared.uber(),
    lonShared.bolt(),
    lonShared.freeNow({ summary: 'Commande un black cab depuis l’app.' }),
    lon('santander', 'bike', 'Santander Cycles', {
      operator: 'TfL',
      summary: 'Vélos en libre-service de la ville, 800 stations ; parfait dans Hyde Park.',
      price: 'Environ 1,65 £ les 30 min',
      pros: ['Stations partout dans le centre'],
      url: 'https://tfl.gov.uk/modes/cycling/santander-cycles',
    }),
    lon('lime-bike', 'bike', 'Vélos électriques Lime', {
      summary: 'Vélos électriques en libre-service partout dans Londres, à garer dans les zones prévues.',
      price: 'Environ 1 £ + 0,30 £ la minute',
      pros: ['Électriques', 'Disponibles presque partout'],
      url: 'https://www.li.me/',
    }),
    lon('walk', 'walk', 'À pied', {
      summary: 'Westminster → Covent Garden → la City se font très bien à pied, le long de la Tamise.',
      price: 'Gratuit',
      pros: ['Souvent plus rapide que le métro sur 1 km'],
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),
    lonShared.rentalcars({ tip: 'On roule à gauche ; péage urbain (Congestion Charge) et zone ULEZ dans Londres.' }),
    lon('trains', 'train', 'Trains National Rail', {
      summary: 'Oxford, Cambridge, Brighton ou Windsor en une heure environ.',
      price: 'Dès 10 à 30 £ réservé tôt',
      pros: ['Excursions faciles'],
      url: 'https://www.nationalrail.co.uk/',
    }),
    lonShared.flixbus(),
    lon('uber-boat', 'ferry', 'Uber Boat by Thames Clippers', {
      summary: 'Bateaux rapides sur la Tamise, de Putney à Greenwich, avec la carte sans contact.',
      price: 'Environ 6 à 12 £',
      pros: ['Vue sur Londres', 'Greenwich sans changement'],
      url: 'https://www.thamesclippers.com/',
    }),
  ],
};

// ---------------------------------------------------------------------------
// Amsterdam
// ---------------------------------------------------------------------------

const ams = optionFactory('amsterdam');
const amsShared = sharedOptions('amsterdam');

export const AMSTERDAM_TRANSPORT: TransportCity = {
  key: 'amsterdam',
  name: 'Amsterdam',
  aliases: ['amsterdam'],
  center: { latitude: 52.3676, longitude: 4.9041 },
  hubs: [
    {
      id: 'amsterdam-ams',
      kind: 'airport',
      name: 'Aéroport d’Amsterdam-Schiphol',
      aliases: ['schiphol', 'ams'],
      point: { latitude: 52.3105, longitude: 4.7683 },
    },
    {
      id: 'amsterdam-centraal',
      kind: 'station',
      name: 'Gare centrale d’Amsterdam',
      aliases: ['centraal', 'amsterdam centraal', 'gare centrale'],
      point: { latitude: 52.3791, longitude: 4.9003 },
    },
  ],
  options: [
    ams('ns', 'airportTrain', 'Train NS Schiphol → Centraal', {
      operator: 'NS',
      summary: 'La gare est sous l’aéroport ; trains toutes les 5 à 10 minutes vers la gare centrale.',
      price: 'Environ 6 €',
      duration: '15 min',
      pros: ['Rapide', 'Paiement sans contact aux portiques'],
      url: 'https://www.ns.nl/en',
      hubs: ['amsterdam-ams'],
    }),
    ams('bus-397', 'airportBus', 'Bus 397 Amsterdam Airport Express', {
      summary: 'Car direct vers le Museumplein et Leidseplein.',
      price: 'Environ 7 €',
      duration: '25 à 30 min',
      pros: ['Direct vers les musées'],
      url: 'https://www.connexxion.nl/',
      hubs: ['amsterdam-ams'],
    }),
    ams('taxi', 'taxi', 'Taxi officiel (TCA)', {
      summary: 'Taxis à la file officielle (toit bleu) ; prix réglementé au compteur.',
      price: 'Environ 50 € Schiphol → centre',
      pros: ['Porte à porte'],
      url: 'https://www.tcataxi.nl/',
      hubs: ['amsterdam-ams', 'amsterdam-centraal'],
      alsoInCity: true,
    }),
    ams('gvb-tram', 'tram', 'Trams GVB', {
      operator: 'GVB',
      summary: 'Le moyen roi dans le centre : 14 lignes qui rayonnent depuis la gare centrale.',
      price: 'Environ 3,40 € l’heure ; GVB 1 à 7 jours dès 9 €',
      pros: ['Partout dans le centre', 'Paiement sans contact (on badge à l’entrée ET à la sortie)'],
      url: 'https://www.gvb.nl/en',
    }),
    ams('gvb-metro', 'metro', 'Métro GVB (dont la ligne 52)', {
      operator: 'GVB',
      summary: 'La ligne 52 traverse la ville du nord au sud (De Pijp, Centraal, Noord).',
      price: 'Même billet que le tram',
      pros: ['Rapide nord-sud'],
      url: 'https://www.gvb.nl/en',
    }),
    ams('gvb-bus', 'bus', 'Bus GVB', {
      operator: 'GVB',
      summary: 'Complète le tram vers les quartiers périphériques.',
      price: 'Même billet que le tram',
      pros: ['Même pass'],
      url: 'https://www.gvb.nl/en',
    }),
    amsShared.citymapper(),
    amsShared.uber(),
    amsShared.bolt(),
    ams('macbike', 'bike', 'Location de vélo (MacBike et autres)', {
      summary: 'La meilleure façon de vivre Amsterdam : 500 km de pistes cyclables.',
      price: 'Environ 12 à 15 € la journée',
      pros: ['Comme un local', 'Pistes partout'],
      tip: 'Cadenassez toujours le vélo et méfiez-vous des rails de tram.',
      url: 'https://www.macbike.nl/',
    }),
    ams('felyx', 'moped', 'Scooters électriques Felyx', {
      summary: 'Scooters électriques en libre-service, casques fournis.',
      price: 'Environ 0,35 € la minute',
      pros: ['Pratique pour deux'],
      url: 'https://felyx.com/nl/en',
    }),
    ams('walk', 'walk', 'À pied', {
      summary: 'Le centre et ses canaux se traversent en 30 minutes à pied.',
      price: 'Gratuit',
      pros: ['Canaux et ponts à chaque rue'],
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),
    amsShared.rentalcars({ tip: 'Voiture déconseillée dans le centre : parking très cher (jusqu’à 7,50 € l’heure).' }),
    ams('ns-trains', 'train', 'Trains NS (Haarlem, Utrecht, La Haye)', {
      operator: 'NS',
      summary: 'Toutes les villes des Pays-Bas en moins d’une heure, trains très fréquents.',
      price: 'Environ 5 à 15 €',
      pros: ['Très fréquents'],
      url: 'https://www.ns.nl/en',
    }),
    amsShared.flixbus(),
    ams('ferry', 'ferry', 'Ferries gratuits GVB', {
      summary: 'Ferries gratuits derrière la gare centrale vers Amsterdam-Noord (musée EYE, A’DAM Lookout).',
      price: 'Gratuit',
      duration: '5 min, toutes les 5 à 10 min',
      pros: ['Gratuit', 'Vélos acceptés'],
      url: 'https://www.gvb.nl/en',
    }),
  ],
};

// ---------------------------------------------------------------------------
// New York
// ---------------------------------------------------------------------------

const nyc = optionFactory('new-york');
const nycShared = sharedOptions('new-york');

export const NEW_YORK_TRANSPORT: TransportCity = {
  key: 'new-york',
  name: 'New York',
  aliases: ['new york', 'nyc', 'manhattan', 'brooklyn'],
  center: { latitude: 40.7128, longitude: -74.006 },
  hubs: [
    {
      id: 'nyc-jfk',
      kind: 'airport',
      name: 'Aéroport John-F.-Kennedy (JFK)',
      aliases: ['jfk', 'john f kennedy', 'kennedy'],
      point: { latitude: 40.6413, longitude: -73.7781 },
    },
    {
      id: 'nyc-ewr',
      kind: 'airport',
      name: 'Aéroport de Newark (EWR)',
      aliases: ['newark', 'ewr'],
      point: { latitude: 40.6895, longitude: -74.1745 },
    },
    {
      id: 'nyc-lga',
      kind: 'airport',
      name: 'Aéroport de LaGuardia (LGA)',
      aliases: ['laguardia', 'la guardia', 'lga'],
      point: { latitude: 40.7769, longitude: -73.874 },
    },
    {
      id: 'nyc-penn',
      kind: 'station',
      name: 'Penn Station',
      aliases: ['penn station', 'moynihan'],
      point: { latitude: 40.7506, longitude: -73.9935 },
    },
  ],
  options: [
    nyc('airtrain-jfk', 'airportTrain', 'AirTrain JFK + métro ou LIRR', {
      summary: 'Navette AirTrain jusqu’à Jamaica, puis métro (E) ou train LIRR jusqu’à Penn Station.',
      price: 'AirTrain environ 8,50 $ + métro 2,90 $ (ou LIRR ≈ 9 $)',
      duration: '50 à 70 min',
      pros: ['Évite les bouchons', 'Le moins cher'],
      url: 'https://www.jfkairport.com/to-from-airport/air-train',
      hubs: ['nyc-jfk'],
    }),
    nyc('airtrain-ewr', 'airportTrain', 'AirTrain Newark + NJ Transit', {
      summary: 'AirTrain jusqu’à la gare de l’aéroport, puis train NJ Transit jusqu’à Penn Station.',
      price: 'Environ 16 $ le tout',
      duration: '35 à 45 min',
      pros: ['Rapide', 'Arrive à Midtown'],
      url: 'https://www.njtransit.com/',
      hubs: ['nyc-ewr'],
    }),
    nyc('q70', 'airportBus', 'Bus LaGuardia Link Q70', {
      operator: 'MTA',
      summary: 'Bus express gratuit de LaGuardia vers les métros E, F, M, R et 7 à Jackson Heights.',
      price: 'Gratuit (puis métro 2,90 $)',
      duration: '45 min jusqu’à Midtown',
      pros: ['Gratuit', 'Express'],
      url: 'https://new.mta.info/',
      hubs: ['nyc-lga'],
    }),
    nyc('yellow-cab', 'taxi', 'Taxi jaune (« yellow cab »)', {
      summary: 'Forfait JFK → Manhattan ; ailleurs au compteur. Pourboire de 15 à 20 % attendu.',
      price: 'Forfait JFK ≈ 70 $ + péages et pourboire',
      pros: ['File officielle aux aéroports', 'Se hèle dans Manhattan'],
      url: 'https://www.nyc.gov/site/tlc/index.page',
      hubs: ['nyc-jfk', 'nyc-lga', 'nyc-penn'],
      alsoInCity: true,
    }),
    nyc('subway', 'metro', 'Métro (« Subway »)', {
      operator: 'MTA',
      summary: 'Ouvert 24 h/24 ; payez avec votre carte ou téléphone sans contact (OMNY), illimité après 12 trajets dans la semaine.',
      price: '2,90 $ le trajet ; plafond hebdomadaire ≈ 34 $',
      pros: ['24 h/24', 'Plafond automatique'],
      tip: 'Vérifiez « Uptown » ou « Downtown » avant de passer le portique.',
      url: 'https://new.mta.info/',
    }),
    nyc('bus', 'bus', 'Bus MTA', {
      operator: 'MTA',
      summary: 'Utiles pour traverser Manhattan d’est en ouest, là où le métro manque.',
      price: '2,90 $ (même paiement OMNY)',
      pros: ['Traverse Central Park'],
      url: 'https://new.mta.info/',
    }),
    nycShared.citymapper(),
    nycShared.uber(),
    nyc('lyft', 'rideHailing', 'Lyft', {
      summary: 'L’autre grand VTC américain ; comparez avec Uber avant de commander.',
      price: 'Prix connu à l’avance',
      pros: ['Souvent moins cher qu’Uber'],
      url: 'https://www.lyft.com/',
    }),
    nyc('citibike', 'bike', 'Citi Bike', {
      summary: 'Vélos en libre-service (dont électriques), parfaits le long de l’Hudson et dans Central Park.',
      price: 'Pass journée ≈ 25 $ (trajets de 30 min)',
      pros: ['Pistes le long des fleuves', '2 000 stations'],
      url: 'https://citibikenyc.com/',
    }),
    nyc('walk', 'walk', 'À pied', {
      summary: 'Le quadrillage de Manhattan se marche facilement : 20 rues ≈ 1,6 km ≈ 20 min.',
      price: 'Gratuit',
      pros: ['High Line, Brooklyn Bridge'],
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),
    nycShared.rentalcars({ tip: 'Voiture déconseillée à Manhattan : parking ≈ 40 à 60 $ par jour et péage d’entrée.' }),
    nyc('amtrak', 'train', 'Trains Amtrak', {
      summary: 'Washington, Boston ou Philadelphie depuis Penn Station / Moynihan Hall.',
      price: 'Dès 30 à 80 $ selon la date',
      pros: ['Centre à centre'],
      url: 'https://www.amtrak.com/',
    }),
    nycShared.flixbus({ summary: 'Cars vers Washington, Boston ou Philadelphie à petit prix.', url: 'https://www.flixbus.com/' }),
    nyc('nyc-ferry', 'ferry', 'NYC Ferry et ferry de Staten Island', {
      summary: 'NYC Ferry relie Manhattan, Brooklyn et Queens ; le ferry de Staten Island, gratuit, passe devant la statue de la Liberté.',
      price: 'NYC Ferry 4,50 $ ; Staten Island gratuit',
      pros: ['Vue sur la skyline', 'Staten Island gratuit'],
      url: 'https://www.ferry.nyc/',
    }),
  ],
};
