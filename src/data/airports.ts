/**
 * Aéroports connus de « Aller à l'aéroport » : code IATA, nom et position du terminal (coordonnées
 * publiques, à quelques centaines de mètres près : assez pour une estimation de trajet).
 * Aucun prix, numéro ni lien ici : ils viendront aéroport par aéroport, vérifiés sur le site officiel.
 * `country` : code pays ISO à 2 lettres (langue des phrases utiles, numéro d'urgence 112).
 * `aliases` : mots simplifiés (sans accents, minuscules) qui désignent l'aéroport dans un lieu saisi.
 */
import type { Airport } from '@/domain/airportAccess';

const airport = (
  code: string,
  name: string,
  aliases: string[],
  latitude: number,
  longitude: number,
  country = 'FR',
): Airport => ({
  code,
  name,
  country,
  aliases,
  point: { latitude, longitude },
});

export const AIRPORTS: readonly Airport[] = [
  airport('MRS', 'Marseille Provence', ['marseille', 'marignane', 'marseille provence'], 43.4393, 5.2214),
  airport('NCE', 'Nice Côte d’Azur', ['nice', 'nice cote d azur'], 43.6584, 7.2159),
  airport('TLN', 'Toulon-Hyères', ['toulon', 'hyeres', 'toulon hyeres'], 43.0973, 6.146),
  airport('MPL', 'Montpellier Méditerranée', ['montpellier'], 43.5762, 3.963),
  airport('LYS', 'Lyon Saint-Exupéry', ['lyon', 'saint exupery', 'lyon saint exupery'], 45.7256, 5.0811),
  airport('CDG', 'Paris-Charles de Gaulle', ['roissy', 'charles de gaulle', 'paris cdg'], 49.0097, 2.5479),
  airport('ORY', 'Paris-Orly', ['orly', 'paris orly'], 48.7262, 2.3652),
  airport('BOD', 'Bordeaux-Mérignac', ['bordeaux', 'merignac'], 44.8283, -0.7156),
  airport('TLS', 'Toulouse-Blagnac', ['toulouse', 'blagnac'], 43.6291, 1.3638),
  airport('NTE', 'Nantes Atlantique', ['nantes'], 47.1532, -1.6107),
  airport('LIL', 'Lille', ['lille', 'lesquin'], 50.5633, 3.0869),
  airport('SXB', 'Strasbourg', ['strasbourg', 'entzheim'], 48.5383, 7.6282),
  airport('BSL', 'Bâle-Mulhouse', ['bale', 'mulhouse', 'bale mulhouse', 'basel'], 47.5896, 7.5299),
  airport('GVA', 'Genève', ['geneve', 'geneva'], 46.2381, 6.109, 'CH'),
  airport('BRU', 'Bruxelles', ['bruxelles', 'brussels', 'zaventem'], 50.901, 4.4844, 'BE'),
  airport('AJA', 'Ajaccio', ['ajaccio'], 41.9236, 8.8029),
  airport('BIA', 'Bastia', ['bastia'], 42.5527, 9.4837),
  airport('FCO', 'Rome Fiumicino', ['fiumicino', 'rome fiumicino'], 41.8003, 12.2389, 'IT'),
  airport('LIS', 'Lisbonne', ['lisbonne', 'lisboa', 'lisbon'], 38.7742, -9.1342, 'PT'),
  airport('BCN', 'Barcelone', ['barcelone', 'barcelona', 'el prat'], 41.2974, 2.0833, 'ES'),
  airport('MAD', 'Madrid-Barajas', ['madrid', 'barajas'], 40.4983, -3.5676, 'ES'),
];
