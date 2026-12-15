/**
 * Aéroports connus de « Aller à l'aéroport » : code IATA, nom et position du terminal (coordonnées
 * publiques, à quelques centaines de mètres près : assez pour une estimation de trajet).
 * Aucun prix, numéro ni lien ici : les infos officielles vérifiées sont dans `airportInfo.ts`.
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
  // Capitales d'Europe (et l'aéroport qui dessert chacune).
  airport('AMS', 'Amsterdam-Schiphol', ['amsterdam', 'schiphol'], 52.3105, 4.7683, 'NL'),
  airport('BER', 'Berlin-Brandebourg', ['berlin', 'brandebourg', 'brandenburg', 'berlin brandenburg'], 52.3667, 13.5033, 'DE'),
  airport('VIE', 'Vienne-Schwechat', ['vienne', 'wien', 'vienna', 'schwechat'], 48.1103, 16.5697, 'AT'),
  airport('BRN', 'Berne-Belp', ['berne', 'bern', 'belp'], 46.9141, 7.4997, 'CH'),
  airport('LHR', 'Londres-Heathrow', ['heathrow', 'londres heathrow', 'london heathrow'], 51.47, -0.4543, 'GB'),
  airport('LGW', 'Londres-Gatwick', ['gatwick', 'londres gatwick', 'london gatwick'], 51.1537, -0.1821, 'GB'),
  airport('DUB', 'Dublin', ['dublin'], 53.4264, -6.2499, 'IE'),
  airport('CPH', 'Copenhague-Kastrup', ['copenhague', 'copenhagen', 'kobenhavn', 'kastrup'], 55.618, 12.6508, 'DK'),
  airport('OSL', 'Oslo-Gardermoen', ['oslo', 'gardermoen'], 60.1976, 11.1004, 'NO'),
  airport('ARN', 'Stockholm-Arlanda', ['stockholm', 'arlanda'], 59.6498, 17.9238, 'SE'),
  airport('HEL', 'Helsinki-Vantaa', ['helsinki', 'vantaa'], 60.3172, 24.9633, 'FI'),
  airport('KEF', 'Keflavík (Reykjavik)', ['reykjavik', 'keflavik'], 63.985, -22.6056, 'IS'),
  airport('TLL', 'Tallinn', ['tallinn'], 59.4133, 24.8328, 'EE'),
  airport('RIX', 'Riga', ['riga'], 56.9236, 23.9711, 'LV'),
  airport('VNO', 'Vilnius', ['vilnius'], 54.6341, 25.2858, 'LT'),
  airport('WAW', 'Varsovie-Chopin', ['varsovie', 'warsaw', 'warszawa', 'chopin'], 52.1657, 20.9671, 'PL'),
  airport('PRG', 'Prague', ['prague', 'praha', 'vaclav havel'], 50.1008, 14.26, 'CZ'),
  airport('BTS', 'Bratislava', ['bratislava'], 48.1702, 17.2127, 'SK'),
  airport('BUD', 'Budapest', ['budapest', 'liszt ferenc'], 47.4369, 19.2556, 'HU'),
  airport('LJU', 'Ljubljana', ['ljubljana', 'brnik'], 46.2237, 14.4576, 'SI'),
  airport('ZAG', 'Zagreb', ['zagreb'], 45.7429, 16.0688, 'HR'),
  airport('SJJ', 'Sarajevo', ['sarajevo'], 43.8246, 18.3315, 'BA'),
  airport('BEG', 'Belgrade', ['belgrade', 'beograd', 'nikola tesla'], 44.8184, 20.3091, 'RS'),
  airport('TGD', 'Podgorica', ['podgorica'], 42.3594, 19.2519, 'ME'),
  airport('TIA', 'Tirana', ['tirana', 'tirane'], 41.4147, 19.7206, 'AL'),
  airport('SKP', 'Skopje', ['skopje'], 41.9616, 21.6214, 'MK'),
  airport('PRN', 'Pristina', ['pristina', 'prishtina'], 42.5728, 21.0358, 'XK'),
  airport('SOF', 'Sofia', ['sofia'], 42.6967, 23.4114, 'BG'),
  airport('OTP', 'Bucarest-Otopeni', ['bucarest', 'bucharest', 'bucuresti', 'otopeni'], 44.5711, 26.085, 'RO'),
  airport('RMO', 'Chișinău', ['chisinau', 'kichinev'], 46.9277, 28.931, 'MD'),
  airport('ATH', 'Athènes', ['athenes', 'athens', 'athina'], 37.9364, 23.9445, 'GR'),
  airport('MLA', 'Malte', ['malte', 'malta', 'la valette', 'valletta', 'luqa'], 35.8575, 14.4775, 'MT'),
  airport('LCA', 'Larnaca (Chypre)', ['larnaca', 'larnaka', 'nicosie', 'nicosia', 'chypre'], 34.8751, 33.6249, 'CY'),
  airport('LUX', 'Luxembourg', ['luxembourg', 'findel'], 49.6233, 6.2044, 'LU'),
];
