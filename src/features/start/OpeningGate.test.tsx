import { act } from 'react';
import { createRoot } from 'test-renderer';

import { syncState } from '@/data/syncState';

import { OpeningGate } from './OpeningGate';
import { isOpening, noteOpening } from './opening';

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
  noteOpening('/start', true);
  syncState.set({ accountUserId: null, pendingLogin: { email: 'lea@example.com', at: new Date().toISOString() } });
  expect(await open('start')).toContain('/');
  expect(await open('home')).toEqual([]);
  expect(isOpening()).toBe(false);
  // Le chevron de l'accueil ouvre bien le carrousel, même avec une alerte.
  expect(await open('start')).toEqual([]);
});
