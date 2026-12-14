/**
 * Règles du service « Comment se déplacer ici ? » :
 * - seul le créateur du voyage choisit « propre véhicule » / « idées sur place » ;
 * - ouvrir un transport tente l'app puis le site, sans jamais lever d'erreur ni interroger canOpenURL.
 */
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { makeTrip } from '@/domain/testing';
import type { TripMobility, User } from '@/domain/types';

import { ServiceError } from './errors';
import { openTransportOption, setTripMobility } from './transport';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-linking', () => ({ openURL: jest.fn(), canOpenURL: jest.fn() }));

const openURL = Linking.openURL as jest.Mock;
const canOpenURL = Linking.canOpenURL as jest.Mock;

function user(id: string): User {
  return { id, name: id, color: '#2A7FFF', isSimulated: id !== 'me', createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z' } as User;
}

beforeEach(() => {
  db.reset();
  openURL.mockReset();
  canOpenURL.mockReset();
  for (const id of ['me', 'lea', 'intrus']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: ['me', 'lea'], createdBy: 'me' }));
});

async function expectCode(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ code });
}

describe('setTripMobility', () => {
  it('le créateur règle « propre véhicule », puis revient aux idées', async () => {
    expect((await setTripMobility('trip-1', 'own', 'me')).mobility).toBe('own');
    expect(db.get('trips', 'trip-1')?.mobility).toBe('own');
    expect((await setTripMobility('trip-1', 'ideas', 'me')).mobility).toBe('ideas');
  });

  it('un autre participant ne peut pas changer ce réglage', async () => {
    await expectCode(setTripMobility('trip-1', 'own', 'lea'), 'forbidden');
    expect(db.get('trips', 'trip-1')?.mobility).toBeUndefined();
  });

  it('une personne hors du voyage non plus', async () => {
    await expectCode(setTripMobility('trip-1', 'own', 'intrus'), 'forbidden');
  });

  it('voyage introuvable, valeur inconnue', async () => {
    await expectCode(setTripMobility('nope', 'own', 'me'), 'not-found');
    await expectCode(setTripMobility('trip-1', 'bateau' as TripMobility, 'me'), 'invalid');
  });
});

describe('openTransportOption', () => {
  it('ouvre l’app si possible, sans interroger canOpenURL', async () => {
    openURL.mockResolvedValue(true);
    await expect(openTransportOption({ url: 'https://www.uber.com/fr/fr/ride/', appUrl: 'uber://' })).resolves.toBe(true);
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith('uber://');
    expect(canOpenURL).not.toHaveBeenCalled();
  });

  it('app absente : repli sur le site officiel', async () => {
    openURL.mockRejectedValueOnce(new Error('no app')).mockResolvedValueOnce(true);
    await expect(openTransportOption({ url: 'https://www.uber.com/fr/fr/ride/', appUrl: 'uber://' })).resolves.toBe(true);
    expect(openURL).toHaveBeenLastCalledWith('https://www.uber.com/fr/fr/ride/');
  });

  it('rien ne s’ouvre : renvoie faux sans lever d’erreur', async () => {
    openURL.mockRejectedValue(new Error('offline'));
    await expect(openTransportOption({ url: 'https://www.atac.roma.it/' })).resolves.toBe(false);
  });

  it('refuse un lien qui n’est pas en https', async () => {
    await expect(openTransportOption({ url: 'http://exemple.com' })).resolves.toBe(false);
    expect(openURL).not.toHaveBeenCalled();
  });
  describe('dans un navigateur', () => {
    const realOS = Platform.OS;
    const g = globalThis as { open?: unknown };
    const realOpen = g.open;
    beforeEach(() => {
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    });
    afterEach(() => {
      Object.defineProperty(Platform, 'OS', { value: realOS, configurable: true });
      g.open = realOpen;
    });

    it('ouvre un nouvel onglet coupé d’Escale', async () => {
      const tab = { opener: 'escale' as unknown };
      const open = jest.fn(() => tab);
      g.open = open;
      await expect(openTransportOption({ url: 'https://www.atac.roma.it/' })).resolves.toBe(true);
      expect(open).toHaveBeenCalledWith('https://www.atac.roma.it/', '_blank');
      expect(tab.opener).toBeNull();
    });

    it('fenêtre bloquée : signale l’échec au lieu de prétendre l’avoir ouverte', async () => {
      g.open = jest.fn(() => null);
      await expect(openTransportOption({ url: 'https://www.atac.roma.it/' })).resolves.toBe(false);
    });
  });
});
