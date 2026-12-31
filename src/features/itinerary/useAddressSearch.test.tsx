/** Quand l'app propose de chercher une adresse, et le moment exact où elle part : au toucher, jamais avant. */
import { act, createElement, useEffect } from 'react';
import { Platform } from 'react-native';
import { createRoot, type Root } from 'test-renderer';

import type { ISODate } from '@/domain/types';
import { findAddress } from '@/services/addressSearch';

import { useAddressAnswer, useSearchableAddress } from './useAddressSearch';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@/services/addressSearch', () => ({ findAddress: jest.fn() }));
// Les villes de ces essais sont connues de l'app : rien à télécharger.
jest.mock('@/services/towns', () => ({ findTown: async () => null }));
let mockTrip = { destination: 'Lyon', startDate: '2027-01-08', endDate: '2027-01-10' };
jest.mock('@/data/hooks', () => ({ useTripContext: () => ({ trip: { id: 't', timezone: 'Europe/Paris', ...mockTrip } }) }));

const search = findAddress as jest.Mock;
const FOUND = { point: { latitude: 45.76, longitude: 4.84 }, label: '10 Rue de la République 69001 Lyon', exact: true };
type Seen = { address: ReturnType<typeof useSearchableAddress>; answer: ReturnType<typeof useAddressAnswer> };
let seen: Seen;
function Probe({ written, day, active }: { written: string; day: ISODate | null; active: boolean }) {
  const address = useSearchableAddress(written, day);
  const answer = useAddressAnswer(address, active);
  useEffect(() => void (seen = { address, answer }));
  return null;
}

let root: Root;
beforeEach(() => {
  root = createRoot();
  mockTrip = { destination: 'Lyon', startDate: '2027-01-08', endDate: '2027-01-10' };
  search.mockReset().mockResolvedValue(FOUND);
  jest.replaceProperty(Platform, 'OS', 'web');
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});
const show = (written: string, { day = null, active = false }: { day?: ISODate | null; active?: boolean } = {}) =>
  act(async () => root.render(createElement(Probe, { written, day, active })));

it('une adresse en France : proposée, mais rien ne part tant que l’on n’a pas touché', async () => {
  await show('10 rue de la République, code 4512B');
  expect(seen.address).toEqual({ written: '10 rue de la République, code 4512B', town: 'Lyon', sent: '10 rue de la République' });
  expect(seen.answer).toBeNull();
  expect(search).not.toHaveBeenCalled();
});

it('au toucher, une seule recherche ; refermée puis rouverte, une autre', async () => {
  await show('10 rue de la République', { active: true });
  expect(search.mock.calls).toEqual([['10 rue de la République', 'Lyon']]);
  expect(seen.answer).toEqual(FOUND);
  await show('10 rue de la République');
  expect(seen.answer).toBeNull();
  await show('10 rue de la République', { active: true });
  expect(search).toHaveBeenCalledTimes(2);
});

it('jamais dans l’app (le téléphone a sa recherche), ni à l’étranger, ni pour « Chez Malik »', async () => {
  await show('Chez Malik', { active: true });
  expect(seen.address).toBeNull();
  mockTrip = { ...mockTrip, destination: 'Lisbonne' };
  await show('Rua Augusta 12, Lisbonne', { active: true });
  expect(seen.address).toBeNull();
  mockTrip = { ...mockTrip, destination: 'Lyon' };
  jest.replaceProperty(Platform, 'OS', 'ios');
  await show('10 rue de la République ', { active: true });
  expect(seen.address).toBeNull();
  expect(seen.answer).toBeNull();
  expect(search).not.toHaveBeenCalled();
});

it('dans un road trip, la ville est celle du jour de l’étape', async () => {
  mockTrip = { destination: 'Lyon (2 nuits) → Strasbourg (2 nuits) → Genève', startDate: '2027-01-08', endDate: '2027-01-14' };
  await show('10 rue de la République', { day: '2027-01-08' });
  expect(seen.address?.town).toBe('Lyon');
  await show('10 rue de la République', { day: '2027-01-10' });
  expect(seen.address?.town).toBe('Strasbourg');
  await show('10 rue de la République', { day: '2027-01-13' });
  expect(seen.address).toBeNull();
});
