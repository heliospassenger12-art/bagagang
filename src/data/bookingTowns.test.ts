import { stationCity } from '@/domain/bookingImport';

import { bookingCity, bookingStayCity } from './bookingTowns';
import { BOOKING_PLACES, writtenPlace } from './destinations';

const arrives = (to: string, from = '', kind: 'train' | 'flight' = 'train') => {
  const city = bookingCity(stationCity(to, BOOKING_PLACES), to, { kind, from });
  return city && writtenPlace(city);
};
const sleeps = (address: string, text = '') => {
  const city = bookingStayCity(address, text);
  return city && writtenPlace(city);
};

it('la gare dit le pays : un train de France arrive en France', () => {
  expect(arrives('Strasbourg', 'Paris Est')).toBe('Strasbourg');
  expect(arrives('VALENCE TGV', 'PARIS GARE DE LYON')).toBe('Valence (Drôme)');
  expect(arrives('Valence Ville', 'Lyon Part-Dieu')).toBe('Valence (Drôme)');
  expect(arrives('Vienne', 'Lyon Part-Dieu')).toBe('Vienne (Isère)');
  expect(arrives('Vienne', 'Paris Gare de Lyon')).toBe('Vienne (Isère)');
  expect(arrives('Valence d’Agen', 'Toulouse Matabiau')).toBe('Valence (Tarn-et-Garonne)');
});

it('et un train ou un avion pour l’étranger y arrive', () => {
  expect(arrives('Vienne', 'Salzbourg')).toBe('Vienne');
  expect(arrives('Wien Hbf', 'Lyon Part-Dieu')).toBe('Vienne');
  expect(arrives('Valence', 'Madrid')).toBe('Valence, Espagne');
  expect(arrives('Valencia Joaquín Sorolla', 'Barcelona Sants')).toBe('Valence, Espagne');
  expect(arrives('Valence', 'Paris Orly', 'flight')).toBe('Valence, Espagne');
  expect(arrives('Vienne (VIE)', 'Lyon Saint-Exupéry', 'flight')).toBe('Vienne');
  expect(arrives('Montréal', 'Paris CDG', 'flight')).toBe('Montréal');
});

it('l’adresse dit le pays, en français ou non, ou par son code postal', () => {
  expect(sleeps('5 rue Madier de Montjau, 26000 Valence')).toBe('Valence (Drôme)');
  expect(sleeps('Carrer de Colón 1, 46004 Valencia, Spain')).toBe('Valence, Espagne');
  expect(sleeps('Gran Via 12, Valence, Espagne')).toBe('Valence, Espagne');
  expect(sleeps('4 quai Riondet, 38200 Vienne, France')).toBe('Vienne (Isère)');
  expect(sleeps('Mariahilfer Strasse 1, 1060 Vienne, Autriche')).toBe('Vienne');
  expect(sleeps('200 5th Ave S, Naples, FL 34102, USA')).toBe('Naples, États-Unis');
  expect(sleeps('King Street 3, London, Ontario, Canada')).toBe('London, Canada');
  expect(sleeps('Via Toledo 5, Napoli, Italia')).toBe('Naples');
});

it('une ville citée ailleurs dans le mail n’est pas celle d’une adresse à l’étranger', () => {
  expect(sleeps('1 Main Street, Springfield, USA', 'Booking.com B.V., Amsterdam')).toBeNull();
  expect(sleeps('', 'Votre séjour à Valence commence bientôt')).toBe('Valence (Drôme)');
  expect(sleeps('', 'Votre séjour à Rome commence bientôt')).toBe('Rome');
  expect(sleeps('', 'rien ici')).toBeNull();
});
