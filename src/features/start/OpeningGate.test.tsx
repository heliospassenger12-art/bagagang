import { act } from 'react';
import { createRoot } from 'test-renderer';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { makeTrip } from '@/domain/testing';
import type { User } from '@/domain/types';

import { OpeningGate } from './OpeningGate';
import * as opening from './opening';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockSent: string[] = [];
jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    mockSent.push(href);
    return null;
  },
}));

async function open(screen: 'home' | 'start') {
  mockSent.length = 0;
  const root = createRoot();
  await act(async () => root.render(<OpeningGate screen={screen}>{null}</OpeningGate>));
  await act(async () => root.unmount());
  return [...mockSent];
}

it('un code de connexion attendu : l’accueil d’abord, puis chacun son écran', async () => {
  opening.noteOpening('/start', true);
  syncState.set({ accountUserId: null, pendingLogin: { email: 'lea@example.com', at: new Date().toISOString() } });
  expect(await open('start')).toContain('/');
  expect(await open('home')).toEqual([]);
  expect(opening.isOpening()).toBe(false);
  // Le chevron de l'accueil ouvre bien le carrousel, même avec une alerte.
  expect(await open('start')).toEqual([]);
});

describe('premier écran selon les voyages enregistrés', () => {
  // Chaque lancement repart de zéro : on simule l'ouverture en cours.
  const launch = async (screen: 'home' | 'start') => {
    const spy = jest.spyOn(opening, 'isOpening').mockReturnValue(true);
    const sent = await open(screen);
    spy.mockRestore();
    return sent;
  };
  beforeEach(() => {
    syncState.set({ accountUserId: null, pendingLogin: null });
    db.insert('users', { id: 'me', name: 'Léa' } as User);
    session.set({ deviceUserId: 'me', currentUserId: 'me' });
  });

  it('aucun voyage : le carrousel', async () => {
    expect(await launch('home')).toContain('/start');
    expect(await launch('start')).toEqual([]);
  });

  it('que des voyages terminés : le carrousel', async () => {
    db.insert('trips', makeTrip({ id: 'old', memberIds: ['me'], startDate: '2020-01-10', endDate: '2020-01-12' }));
    expect(await launch('home')).toContain('/start');
    expect(await launch('start')).toEqual([]);
  });

  it('un seul voyage à venir suffit : « Mes futurs voyages »', async () => {
    db.insert('trips', makeTrip({ id: 'trip', memberIds: ['me'], startDate: '2099-01-10', endDate: '2099-01-12' }));
    expect(await launch('start')).toContain('/');
    expect(await launch('home')).toEqual([]);
  });
});
