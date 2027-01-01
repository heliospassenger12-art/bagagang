/** « Je suis arrivé » : le bon pays, donc les bons numéros d'urgence, sans jamais supposer que tout train arrive à destination. */
import { emergencyNumbers } from '@/domain/arrival';
import { makeEvent, makeTrip } from '@/domain/testing';
import type { PlanEvent } from '@/domain/types';

import { arrivalPlaceOf } from './arrivalPlace';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const annecy = makeTrip({ destination: 'Annecy, France', timezone: 'Europe/Paris' });
const at = (event: Partial<PlanEvent>, trip = annecy, countries = ['FR']) => arrivalPlaceOf(makeEvent({ type: 'train', title: 'Train', location: '', endLocation: '', ...event }), trip, countries);

it('un train : la ville écrite, sinon celle du titre ; en France, tous les numéros', () => {
  expect(at({ endLocation: 'Gare d’Annecy' })).toMatchObject({ name: 'Annecy', country: 'FR', numbers: emergencyNumbers('FR') });
  expect(at({ title: 'TGV Paris → Annecy' })).toMatchObject({ name: 'Annecy', country: 'FR' });
});

it('le train du retour s’arrête ailleurs : les numéros français ne se montrent pas en Suisse', () => {
  expect(at({ endLocation: 'Genève' })).toMatchObject({ country: 'CH', numbers: emergencyNumbers('CH') });
});

it('un lieu non reconnu : le 112 si le voyage est en Europe, et jamais l’adresse écrite', () => {
  expect(at({ endLocation: 'Chez Mamie, 12 allée des Tilleuls' })).toEqual({ airport: null, name: '', point: null, country: null, numbers: emergencyNumbers('CH') });
  expect(at({ endLocation: 'Chez Mamie' }, makeTrip({ destination: 'New York', timezone: 'America/New_York' }), ['US']).numbers).toEqual(emergencyNumbers('US'));
  expect(at({ endLocation: 'Chez Mamie' }, annecy, []).numbers).toEqual([]);
});

it('un vol : le pays de l’aéroport', () => {
  expect(at({ type: 'flight', title: 'Vol MRS → FCO' })).toMatchObject({ country: 'IT', numbers: emergencyNumbers('CH') });
});
