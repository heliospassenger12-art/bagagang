/**
 * Transports à Rome : aéroports (Fiumicino, Ciampino), gare Termini, port de Civitavecchia, et tout
 * ce qui roule en ville. Prix INDICATIFS relevés fin 2026 : toujours vérifier sur le site officiel.
 */
import type { TransportCity } from '@/domain/transport';

import { optionFactory } from './build';
import { sharedOptions } from './shared';

const opt = optionFactory('rome');
const shared = sharedOptions('rome');

export const ROME_TRANSPORT: TransportCity = {
  key: 'rome',
  name: 'Rome',
  aliases: ['rome', 'roma'],
  center: { latitude: 41.8986, longitude: 12.4823 },
  hubs: [
    {
      id: 'rome-fco',
      kind: 'airport',
      name: 'Aéroport de Rome-Fiumicino',
      aliases: ['fiumicino', 'fco', 'leonardo da vinci'],
      point: { latitude: 41.8003, longitude: 12.2389 },
    },
    {
      id: 'rome-cia',
      kind: 'airport',
      name: 'Aéroport de Rome-Ciampino',
      aliases: ['ciampino', 'cia'],
      point: { latitude: 41.7994, longitude: 12.5949 },
    },
    {
      id: 'rome-termini',
      kind: 'station',
      name: 'Gare de Roma Termini',
      aliases: ['termini', 'roma termini'],
      point: { latitude: 41.901, longitude: 12.5016 },
    },
    {
      id: 'rome-civitavecchia',
      kind: 'port',
      name: 'Port de Civitavecchia',
      aliases: ['civitavecchia'],
      point: { latitude: 42.0935, longitude: 11.7894 },
    },
  ],
  options: [
    // --- Depuis l'aéroport de Fiumicino ---------------------------------------------------------
    opt('leonardo-express', 'airportTrain', 'Leonardo Express', {
      operator: 'Trenitalia',
      summary: 'Train direct et sans arrêt entre l’aéroport de Fiumicino et la gare Termini, toutes les 15 à 30 minutes.',
      price: '14 € par personne',
      duration: '32 min jusqu’à Termini',
      pros: ['Le plus rapide', 'Aucun embouteillage', 'Billet sur l’app Trenitalia ou en borne'],
      tip: 'Billet à valider avant de monter (ou billet numérique déjà daté).',
      url: 'https://www.trenitalia.com/fr.html',
      hubs: ['rome-fco'],
    }),
    opt('fl1', 'airportTrain', 'Train régional FL1', {
      operator: 'Trenitalia',
      summary: 'Train régional qui dessert Trastevere, Ostiense et Tiburtina (pas Termini) : idéal si vous logez au sud ou à l’est.',
      price: '8 € par personne',
      duration: '25 à 45 min selon la gare',
      pros: ['Moins cher que le Leonardo Express', 'Arrête à Trastevere'],
      url: 'https://www.trenitalia.com/fr.html',
      hubs: ['rome-fco'],
    }),
    opt('fco-bus', 'airportBus', 'Navettes en car (Terravision, SIT, TAM)', {
      summary: 'Cars directs vers la gare Termini (et le Vatican pour certains), à réserver en ligne.',
      price: 'Environ 6 à 8 € par personne',
      duration: '55 min à 1 h 15 selon la circulation',
      pros: ['Le moins cher', 'Bagages en soute', 'Départs tôt le matin et tard le soir'],
      url: 'https://www.terravision.eu/fr/',
      hubs: ['rome-fco', 'rome-cia'],
    }),
    opt('fco-taxi', 'taxi', 'Taxi officiel à tarif fixe', {
      operator: 'Taxis de Rome (blancs, avec « Roma Capitale »)',
      summary: 'Forfait fixe entre Fiumicino et le centre historique (à l’intérieur des murs d’Aurélien), jusqu’à 4 personnes avec bagages.',
      price: 'Forfait de 55 € (Fiumicino) ou 40 € (Ciampino)',
      duration: '40 à 50 min',
      pros: ['Porte à porte', 'Prix connu à l’avance', 'Rentable à 3 ou 4'],
      tip: 'Prenez uniquement les taxis blancs de la file officielle ; refusez les « taxis » qui vous abordent dans le hall.',
      url: 'https://www.3570.it/',
      hubs: ['rome-fco', 'rome-cia'],
    }),
    // --- Depuis Ciampino --------------------------------------------------------------------------
    opt('cia-train', 'airportBus', 'Bus + train via la gare de Ciampino', {
      operator: 'Cotral / ATAC + Trenitalia',
      summary: 'Petit bus jusqu’à la gare de Ciampino (10 min), puis train régional jusqu’à Termini (15 min).',
      price: 'Environ 3 à 4 € au total',
      duration: '40 min environ',
      pros: ['Très économique', 'Évite les bouchons du périphérique'],
      url: 'https://www.atac.roma.it/',
      hubs: ['rome-cia'],
    }),
    // --- Port de Civitavecchia --------------------------------------------------------------------
    opt('civitavecchia-train', 'train', 'Train Civitavecchia ↔ Rome', {
      operator: 'Trenitalia',
      summary: 'Le port des ferries et des croisières est relié à Rome par des trains régionaux fréquents.',
      price: 'Environ 5 à 10 €',
      duration: '45 min à 1 h 15',
      pros: ['Fréquent', 'Arrive à San Pietro, Ostiense ou Termini'],
      url: 'https://www.trenitalia.com/fr.html',
      hubs: ['rome-civitavecchia'],
    }),

    // --- Transports en commun ATAC ----------------------------------------------------------------
    opt('atac-metro', 'metro', 'Métro ATAC (lignes A, B et C)', {
      operator: 'ATAC',
      summary: 'Trois lignes : la A passe par Termini, la place d’Espagne et le Vatican (Ottaviano) ; la B par le Colisée.',
      price: '1,50 € le trajet (valable 100 min)',
      duration: 'Toutes les 3 à 10 min, 5 h 30 – 23 h 30',
      pros: ['Rapide', 'Paiement sans contact par carte bancaire aux portiques', 'Évite la circulation'],
      tip: 'Attention aux pickpockets aux heures de pointe, surtout sur la ligne A.',
      url: 'https://www.atac.roma.it/',
    }),
    opt('atac-bus', 'bus', 'Bus ATAC (dont bus de nuit « N »)', {
      operator: 'ATAC',
      summary: 'Le réseau qui va partout, y compris dans le centre historique où le métro ne passe pas (lignes 40, 64, 116…).',
      price: '1,50 € le trajet (valable 100 min)',
      pros: ['Dessert le centre historique', 'Bus de nuit toute la nuit', 'Même billet que le métro'],
      tip: 'Validez votre billet en montant : les contrôles sont fréquents (amende d’environ 50 €).',
      url: 'https://www.atac.roma.it/',
    }),
    opt('atac-tram', 'tram', 'Tram ATAC (ligne 8 pour Trastevere)', {
      operator: 'ATAC',
      summary: 'La ligne 8 relie la place de Venise au Trastevere en quelques minutes ; pratique pour les soirées.',
      price: '1,50 € le trajet (valable 100 min)',
      pros: ['Direct vers le Trastevere', 'Même billet que le métro'],
      url: 'https://www.atac.roma.it/',
    }),
    opt('atac-pass', 'transitPass', 'Pass Roma 24, 48 ou 72 h', {
      operator: 'ATAC',
      summary: 'Trajets illimités en métro, bus et tram (et trains régionaux dans Rome) pendant la durée choisie.',
      price: '24 h : 7 € · 48 h : 12,50 € · 72 h : 18 €',
      pros: ['Rentable dès 5 trajets par jour', 'Aucun billet à racheter'],
      url: 'https://www.atac.roma.it/',
    }),
    shared.citymapper({ summary: 'Combine métro, bus, tram et marche à Rome, avec les horaires en direct.' }),

    // --- Taxis et VTC -----------------------------------------------------------------------------
    opt('taxi', 'taxi', 'Taxi officiel (Radio Taxi 3570)', {
      summary: 'Les taxis blancs de Rome se prennent aux stations ou par téléphone (06 3570) ; compteur obligatoire.',
      price: 'Prise en charge 3 à 7 €, puis environ 1,30 € par km',
      pros: ['Peut emprunter les voies de bus', 'Peut entrer dans la ZTL'],
      url: 'https://www.3570.it/',
      hubs: ['rome-termini'],
      alsoInCity: true,
    }),
    opt('ittaxi', 'taxi', 'itTaxi', {
      summary: 'L’app des coopératives de taxis italiennes : commandez et payez un taxi officiel.',
      price: 'Prix du compteur',
      pros: ['Taxis officiels', 'Paiement dans l’app'],
      url: 'https://www.ittaxi.it/',
    }),
    shared.freeNow({ summary: 'Commande un taxi officiel romain depuis l’app ; très utilisé à Rome.' }),
    shared.uber({
      summary: 'À Rome, Uber commande surtout des berlines avec chauffeur (Uber Black) et des taxis officiels.',
      price: 'Plus cher qu’un taxi pour un court trajet',
    }),

    // --- Deux-roues -------------------------------------------------------------------------------
    shared.lime({
      tip: 'En Italie, casque obligatoire en trottinette et stationnement seulement dans les zones prévues.',
    }),
    shared.dott({ tip: 'Casque obligatoire en trottinette en Italie ; interdit sur les trottoirs.' }),
    opt('lime-bike', 'bike', 'Vélos électriques Lime', {
      operator: 'Lime',
      summary: 'Rome n’a pas de vélo en libre-service municipal : les vélos électriques Lime sont la meilleure option, les collines en douceur.',
      price: 'Environ 1 € + 0,30 € la minute',
      pros: ['Électrique (Rome a 7 collines)', 'Agréable le long du Tibre'],
      url: 'https://www.li.me/fr',
    }),
    opt('cooltra', 'moped', 'Scooters électriques Cooltra', {
      summary: 'Scooters électriques en libre-service (casques fournis) : l’expérience « à la romaine ».',
      price: 'Environ 0,30 € la minute',
      pros: ['Se faufile partout', 'Deux personnes', 'Casques dans le coffre'],
      tip: 'Permis voiture (B) demandé ; la ZTL reste interdite aux scooters non résidents en semaine.',
      url: 'https://www.cooltra.com/fr/',
    }),

    // --- À pied ------------------------------------------------------------------------------------
    opt('walk', 'walk', 'À pied', {
      summary: 'Le centre historique se visite très bien à pied : Colisée → fontaine de Trevi en 20 minutes, Trevi → Panthéon en 10.',
      price: 'Gratuit',
      pros: ['Le plus agréable', 'On découvre les ruelles', 'Pas de ZTL ni de bouchons'],
      tip: 'Pavés romains (« sampietrini ») : de bonnes chaussures et une gourde (fontaines « nasoni » gratuites).',
      url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
    }),

    // --- Voiture -------------------------------------------------------------------------------------
    shared.rentalcars({
      summary: 'Compare les loueurs de Fiumicino, Ciampino et Termini : utile pour Tivoli, les Castelli ou la côte.',
      tip: 'Le centre historique est une ZTL : y entrer sans autorisation = amende automatique par caméra.',
      hubs: ['rome-fco', 'rome-cia', 'rome-termini'],
      alsoInCity: true,
    }),
    opt('enjoy', 'carSharing', 'Autopartage Enjoy', {
      operator: 'Eni',
      summary: 'Petites voitures en libre-service, prises et laissées dans la rue, à la minute.',
      price: 'Environ 0,30 € la minute',
      pros: ['Sans agence', 'Parking gratuit sur les places payantes'],
      tip: 'Évitez la ZTL du centre : réservée aux véhicules autorisés.',
      url: 'https://enjoy.eni.com/',
    }),

    // --- Longues distances -------------------------------------------------------------------------
    opt('trenitalia', 'train', 'Trains Trenitalia (Frecciarossa et régionaux)', {
      operator: 'Trenitalia',
      summary: 'Pour une excursion : Florence en 1 h 30, Naples en 1 h 10, Tivoli ou Orvieto en train régional.',
      price: 'Régionaux dès 2 € ; grande vitesse dès 20 € réservé tôt',
      pros: ['Rapide', 'Départ de Termini, en plein centre'],
      url: 'https://www.trenitalia.com/fr.html',
    }),
    opt('italo', 'train', 'Italo (train à grande vitesse)', {
      summary: 'Concurrent de Trenitalia sur les grandes lignes (Florence, Naples, Venise, Milan), souvent moins cher.',
      price: 'Dès 15 à 20 € réservé tôt',
      pros: ['Petits prix', 'Wi-Fi et prises'],
      url: 'https://www.italotreno.com/fr',
    }),
    shared.blablacar(),
    shared.flixbus({ summary: 'Cars depuis la gare routière Tiburtina vers toute l’Italie et l’Europe.' }),
    shared.blablacarBus(),

    // --- Bateau ---------------------------------------------------------------------------------------
    opt('ferries', 'ferry', 'Ferries vers la Sardaigne, la Sicile ou la Corse', {
      operator: 'Comparateur Direct Ferries (Grimaldi, Tirrenia, Moby…)',
      summary: 'Les ferries partent du port de Civitavecchia, à 1 h de train de Rome.',
      price: 'Dès 40 à 80 € par personne, cabine en plus',
      pros: ['On peut emporter sa voiture', 'Traversées de nuit'],
      url: 'https://www.directferries.fr/',
      hubs: ['rome-civitavecchia'],
      alsoInCity: true,
    }),
  ],
};
