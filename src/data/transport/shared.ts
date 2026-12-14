/**
 * Services présents dans beaucoup de villes (VTC, covoiturage, location, trottinettes…).
 * Chaque ville les reprend avec ses propres précisions (`overrides`).
 */
import type { TransportOption } from '@/domain/transport';

import { optionFactory } from './build';

type Overrides = Partial<Omit<TransportOption, 'id' | 'kind'>>;

export function sharedOptions(cityKey: string) {
  const opt = optionFactory(cityKey);
  return {
    uber: (o: Overrides = {}) =>
      opt('uber', 'rideHailing', 'Uber', {
        summary: 'Commandez une voiture avec chauffeur depuis l’app : prix affiché avant de partir.',
        price: 'Prix connu à l’avance, selon la demande',
        pros: ['Prix fixé avant le départ', 'Paiement dans l’app', 'Pratique la nuit'],
        url: 'https://www.uber.com/fr/fr/ride/',
        appUrl: 'uber://',
        ...o,
      }),
    bolt: (o: Overrides = {}) =>
      opt('bolt', 'rideHailing', 'Bolt', {
        summary: 'VTC souvent moins cher qu’Uber ; la même app loue aussi trottinettes et vélos.',
        price: 'Souvent le moins cher des VTC',
        pros: ['Tarifs bas', 'Trottinettes dans la même app'],
        url: 'https://bolt.eu/fr/',
        ...o,
      }),
    freeNow: (o: Overrides = {}) =>
      opt('freenow', 'taxi', 'FREENOW', {
        summary: 'Commande un vrai taxi officiel depuis l’app, avec paiement par carte.',
        price: 'Prix du compteur du taxi',
        pros: ['Taxis officiels', 'Paiement par carte dans l’app', 'Suivi du taxi en direct'],
        url: 'https://www.free-now.com/fr/',
        ...o,
      }),
    blablacar: (o: Overrides = {}) =>
      opt('blablacar', 'carpool', 'BlaBlaCar', {
        summary: 'Covoiturage pour les longues distances : partagez la route (et les frais) avec un conducteur.',
        price: 'Souvent moins cher que le train',
        pros: ['Économique', 'Départs variés', 'Convivial'],
        url: 'https://www.blablacar.fr/',
        ...o,
      }),
    blablacarBus: (o: Overrides = {}) =>
      opt('blablacar-bus', 'coach', 'BlaBlaCar Bus', {
        summary: 'Cars longue distance à petit prix vers les autres villes, réservés dans l’app BlaBlaCar.',
        price: 'Dès quelques euros, selon la date',
        pros: ['Très économique', 'Bagage en soute inclus', 'Wi-Fi à bord'],
        url: 'https://www.blablacar.fr/bus',
        ...o,
      }),
    flixbus: (o: Overrides = {}) =>
      opt('flixbus', 'coach', 'FlixBus', {
        summary: 'Le plus grand réseau de cars en Europe : pratique pour une excursion ou changer de ville.',
        price: 'Dès quelques euros, selon la date',
        pros: ['Beaucoup de destinations', 'Prises et Wi-Fi'],
        url: 'https://www.flixbus.fr/',
        ...o,
      }),
    rentalcars: (o: Overrides = {}) =>
      opt('car-rental', 'carRental', 'Location de voiture (comparateur)', {
        operator: 'Rentalcars',
        summary: 'Compare les loueurs (Hertz, Europcar, Sixt, Avis…) à l’aéroport ou en ville, en un écran.',
        price: 'Environ 30 à 60 € par jour hors saison',
        pros: ['Liberté totale', 'Idéal pour les excursions', 'Retrait à l’aéroport'],
        url: 'https://www.rentalcars.com/fr/',
        ...o,
      }),
    lime: (o: Overrides = {}) =>
      opt('lime', 'scooter', 'Lime', {
        summary: 'Trottinettes et vélos électriques en libre-service : on scanne, on roule, on gare.',
        price: 'Environ 1 € + 0,25 à 0,40 € la minute',
        pros: ['Partout en ville', 'Pas d’attente', 'Pass à la journée'],
        url: 'https://www.li.me/fr',
        ...o,
      }),
    dott: (o: Overrides = {}) =>
      opt('dott', 'scooter', 'Dott', {
        summary: 'Trottinettes et vélos électriques en libre-service, avec forfaits à la journée.',
        price: 'Environ 1 € + 0,25 € la minute',
        pros: ['Forfaits avantageux', 'Vélos et trottinettes'],
        url: 'https://ridedott.com/fr/',
        ...o,
      }),
    citymapper: (o: Overrides = {}) =>
      opt('citymapper', 'planner', 'Citymapper', {
        summary: 'Calcule le meilleur trajet en combinant métro, bus, tram, vélo et marche, en temps réel.',
        price: 'Gratuit',
        pros: ['Horaires en direct', 'Compare tous les moyens', 'Alerte « descendez ici »'],
        url: 'https://citymapper.com/',
        ...o,
      }),
  };
}
