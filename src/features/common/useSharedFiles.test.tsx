/** Un fichier absent : l'écran dit s'il arrive, s'il attend le réseau, ou sur quel appareil il est resté. */
import { act, createElement } from 'react';
import { Platform, Text } from 'react-native';
import { createRoot, type Root } from 'test-renderer';

import { syncState } from '@/data/syncState';

import { missingFileText, useFilesReach, useMissingFile } from './useSharedFiles';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockWorld = { here: false, offline: false, elsewhere: false };
jest.mock('@/services/files', () => ({ isHere: () => mockWorld.here, uriFor: () => null }));
jest.mock('@/services/network', () => ({ useIsOffline: () => mockWorld.offline }));
jest.mock('@/services/sync/siteFiles', () => ({ isElsewhere: () => mockWorld.elsewhere }));

const TRIP = 'voyage';
let root: Root;

function Probe() {
  const missing = useMissingFile(TRIP, 'media/a.jpg');
  const reach = useFilesReach(TRIP);
  return createElement(Text, { testID: 'seen', accessibilityLabel: `${missing} ${reach}` });
}
const seen = () => {
  const [missing, reach] = String(root.container.queryAll((node) => node.props.testID === 'seen')[0]?.props.accessibilityLabel).split(' ');
  return { missing, reach };
};
const show = (world: Partial<typeof mockWorld> = {}) =>
  act(async () => {
    Object.assign(mockWorld, { here: false, offline: false, elsewhere: false }, world);
    root.render(createElement(Probe, { key: JSON.stringify(world) }));
  });

beforeEach(() => {
  root = createRoot();
  syncState.set({ accountUserId: 'moi', onlineTripIds: [TRIP], tripKeys: { [TRIP]: 'cle' } });
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

it('dit s’il est ici, s’il arrive, s’il attend le réseau, ou s’il est resté ailleurs', async () => {
  await show();
  expect(seen().missing).toBe('arriving');
  await show({ offline: true });
  expect(seen().missing).toBe('offline');
  await show({ elsewhere: true });
  expect(seen().missing).toBe('elsewhere');
  await show({ here: true, offline: true });
  expect(seen().missing).toBe('opening');
});

it('ne promet pas un fichier que personne ne peut envoyer', async () => {
  syncState.set({ onlineTripIds: [] });
  await show();
  expect(seen()).toEqual({ missing: 'lost', reach: 'notOnline' });
  syncState.set({ onlineTripIds: [TRIP], accountUserId: null });
  await show({ elsewhere: true });
  expect(seen().missing).toBe('lost');
});

it('un voyage d’avant le chiffrement : le téléphone envoie ses fichiers, le site les garde', async () => {
  await show();
  expect(seen().reach).toBe('gang');
  syncState.set({ tripKeys: {} });
  await show({ offline: true });
  expect(seen().reach).toBe('gang');
  jest.replaceProperty(Platform, 'OS', 'web');
  await show({ here: true });
  expect(seen().reach).toBe('stays');
});

it('nomme la personne chez qui le fichier est resté', () => {
  expect(missingFileText('elsewhere', 'Alice')).toBe('Encore sur l’appareil d’Alice.');
  expect(missingFileText('elsewhere', 'Karim')).toBe('Encore sur l’appareil de Karim.');
  expect(missingFileText('elsewhere')).toBe('Encore sur l’appareil où vous l’avez ajouté.');
  expect(missingFileText('lost', 'Karim')).toBe('Fichier introuvable sur cet appareil.');
});
