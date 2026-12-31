/** La fiche d'un film ne promet rien : « Bientôt » pour l'enregistrer, et une vidéo absente dit où elle est, sans bouton. */
import { act, createElement, type ReactElement, type ReactNode } from 'react';
import { Platform, Text } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { DEFAULT_MONTAGE_EDIT } from '@/domain/montageEdit';
import type { Montage, Visibility } from '@/domain/types';

import { MontageFilmCard } from './MontageFilmCard';
import { MontageResultCard } from './MontageResultCard';
import { useMontageShareHint } from './useMontageShareHint';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('./MontageResultPlayer', () => ({ MontageResultPlayer: () => null }));
const mockWorld = { here: false, reach: 'gang', missing: 'elsewhere' };
jest.mock('@/services/files', () => ({ uriFor: (path: string | null) => (path && mockWorld.here ? `file:///${path}` : null) }));
jest.mock('@/features/common/useLocalFileUri', () => ({ useFilesArrival: () => 0 }));
jest.mock('@/features/common/useSharedFiles', () => ({
  ...jest.requireActual('@/features/common/useSharedFiles'),
  useFilesReach: () => mockWorld.reach,
  useMissingFile: () => mockWorld.missing,
}));
type MockUiProps = { children?: ReactNode; testID?: string; title?: string; onPress?: () => void };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  const nothing = () => null;
  const box = ({ children, testID }: MockUiProps) => h(View, { testID }, children);
  return {
    useTheme: () => ({ spacing: {}, radius: {}, colors: {} }),
    darkColors: {},
    a11yState: () => ({}),
    Card: box, PressableScale: box,
    Button: ({ title, onPress, testID }: MockUiProps) => h(View, { onPress, testID }, h(RNText, null, title)),
    Text: ({ children, testID }: MockUiProps) => h(RNText, { testID }, children),
    SoonBadge: () => h(RNText, null, 'Bientôt'),
    Chip: nothing, Divider: nothing, Icon: nothing,
  };
});

const AT = '2027-05-12T10:00:00.000Z';
const montage: Montage = {
  id: 'film', createdAt: AT, updatedAt: AT, tripId: 'trip-1', title: 'Rome', mediaIds: ['a'], format: '9:16', intro: '', status: 'done',
  exportedAt: AT, exportAlbumName: null, resultFile: 'montages/film.mp4', resultThumbnailFile: null, resultDurationMs: 30_000,
  edit: DEFAULT_MONTAGE_EDIT, ownerId: 'lea', visibility: 'group', sharedWith: [],
};
let root: Root;
const find = (id: string): TestInstance | undefined => root.container.queryAll((node) => node.props.testID === id)[0];
const text = (node: TestInstance | string | undefined): string => (!node ? '' : typeof node === 'string' ? node : node.children.map(text).join(' '));
const show = (node: ReactElement, world: Partial<typeof mockWorld> = {}) =>
  act(async () => {
    Object.assign(mockWorld, { here: false, reach: 'gang', missing: 'elsewhere' }, world);
    root.render(node);
  });

beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

it('enregistrer le film est annoncé « Bientôt » à son auteur, avec le chemin qui marche déjà', async () => {
  const film = (isOwner: boolean, empty = false) =>
    createElement(MontageFilmCard, { cover: undefined, edit: DEFAULT_MONTAGE_EDIT, durationMs: 30_000, empty, isOwner, onPlay: jest.fn(), onStudio: jest.fn() });
  await show(film(true));
  expect(text(find('montage-save-soon'))).toMatch(/Bientôt.*CapCut/);
  await show(film(false));
  expect(find('montage-save-soon')).toBeUndefined();
  await show(film(true, true));
  expect(find('montage-save-soon')).toBeUndefined();
});

it('une vidéo restée chez son auteur : on dit où, sans bouton qui échouerait', async () => {
  const card = (ownerName?: string) => createElement(MontageResultCard, { montage, ownerName, busy: false, onShare: jest.fn(), onSave: jest.fn() });
  await show(card('Léa'));
  expect(text(find('montage-result-missing'))).toBe('Encore sur l’appareil de Léa.');
  expect(find('montage-share-video')).toBeUndefined();
  expect(find('montage-save-video')).toBeUndefined();

  await show(card('Léa'), { here: true });
  expect(find('montage-share-video')).toBeDefined();
  expect(find('montage-save-video')).toBeDefined();
  expect(find('montage-result-stays')).toBeUndefined();

  // Sur le site : la feuille de partage enregistre, et l'auteur sait que sa vidéo n'est pas envoyée au gang.
  jest.replaceProperty(Platform, 'OS', 'web');
  await show(card(), { here: true });
  expect(find('montage-save-video')).toBeUndefined();
  expect(text(find('montage-keep-hint'))).toContain('Enregistrer la vidéo');
  expect(text(find('montage-result-stays'))).toContain('reste sur cet appareil');
  await show(card('Léa'), { here: true });
  expect(find('montage-result-stays')).toBeUndefined();
});

it('la phrase du partage ne promet la vidéo que si elle peut partir', async () => {
  const Hint = ({ visibility }: { visibility: Visibility }) => createElement(Text, { testID: 'hint' }, useMontageShareHint('trip-1', visibility));
  const hint = async (visibility: Visibility, world?: Partial<typeof mockWorld>) => {
    await show(createElement(Hint, { visibility, key: `${visibility}${JSON.stringify(world)}` }), world);
    return text(find('hint'));
  };
  expect(await hint('private')).toContain('Personne d’autre');
  expect(await hint('group')).toContain('vidéo');
  expect(await hint('group', { reach: 'notOnline' })).toContain('quand vous l’aurez invité');
  jest.replaceProperty(Platform, 'OS', 'web');
  expect(await hint('group')).toBe('Le groupe verra le film.');
  expect(await hint('custom')).toBe('Ces personnes verront le film.');
});
