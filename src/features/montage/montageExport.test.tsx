/** L'export vers CapCut : la sélection choisie part bien, et sur le site chaque bouton mène quelque part. */
import { act, createElement, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import type { TripContext } from '@/data/hooks';
import { DEFAULT_MONTAGE_EDIT } from '@/domain/montageEdit';
import { makeAlbum, makeTrip } from '@/domain/testing';
import type { ID, MediaItem, Montage, User } from '@/domain/types';
import * as service from '@/services/montage';
import { canUseSheet } from '@/services/photosSheet';

import type { CapCutPickerSheetProps } from './CapCutPickerSheet';
import { MontageGuideCard } from './MontageGuideCard';
import { useMontageActions } from './useMontageActions';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('@/features/planning/planDisplay', () => ({ goBackOr: jest.fn() }));
jest.mock('@/services/haptics', () => ({ haptics: { success: jest.fn(), warning: jest.fn(), light: jest.fn() } }));
jest.mock('@/services/share', () => ({ copyCaption: jest.fn() }));
jest.mock('@/services/photosSheet', () => ({ canUseSheet: jest.fn(() => true), sheetLimits: () => ({ files: 2, bytes: 1 }) }));
jest.mock('@/services/montage', () => ({ sendMontageToPhotos: jest.fn(), savePreparedMedia: jest.fn(), openCapCutStore: jest.fn(async () => true) }));
const mockPicker: { props?: CapCutPickerSheetProps } = {};
jest.mock('./CapCutPickerSheet', () => ({
  CapCutPickerSheet: (props: CapCutPickerSheetProps) => {
    mockPicker.props = props;
    return null;
  },
}));
type MockUiProps = { children?: ReactNode; testID?: string; title?: string; onPress?: () => void; disabled?: boolean };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  const nothing = () => null;
  const text = ({ children, testID }: MockUiProps) => h(RNText, { testID }, children);
  const button = ({ title, onPress, disabled, testID }: MockUiProps) => h(View, { onPress, disabled, testID }, h(RNText, null, title));
  return {
    useTheme: () => ({ spacing: {}, radius: {}, colors: {} }),
    tonePalette: () => ({}),
    useToast: () => ({ show: jest.fn() }),
    Card: ({ children }: MockUiProps) => h(View, null, children),
    Button: button, Text: text, Badge: nothing, Icon: nothing, ProgressBar: nothing,
  };
});

const AT = '2027-05-12T10:00:00.000Z';
const [ME, LEA] = ['me', 'lea'];
const person = (id: ID): User => ({ id, createdAt: AT, updatedAt: AT, name: id, color: '#F2603F', isSimulated: false });
const photo = (id: ID, authorId: ID): MediaItem => ({
  id, createdAt: AT, updatedAt: AT, tripId: 'trip-1', albumId: 'album-1', kind: 'photo', file: `media/${id}.jpg`, thumbnailFile: null,
  width: 1600, height: 1200, durationMs: null, sizeBytes: 1000, authorId, takenAt: AT, favoriteBy: [],
});
const montage: Montage = {
  id: 'film', createdAt: AT, updatedAt: AT, tripId: 'trip-1', title: 'Rome', mediaIds: ['a'], format: '9:16', intro: '', status: 'exported',
  exportedAt: AT, exportAlbumName: null, resultFile: null, resultThumbnailFile: null, resultDurationMs: null, edit: DEFAULT_MONTAGE_EDIT,
  ownerId: ME, visibility: 'group', sharedWith: [],
};
const groups = [{ album: makeAlbum({ id: 'album-1' }), items: [photo('a', ME), photo('b', ME), photo('c', LEA), photo('d', LEA)] }];
const usersById = { [ME]: person(ME), [LEA]: person(LEA) };
const ctx = { tripId: 'trip-1', trip: makeTrip({ id: 'trip-1' }), me: person(ME), members: [], usersById } as unknown as TripContext;

const send = service.sendMontageToPhotos as jest.Mock;
const save = service.savePreparedMedia as jest.Mock;
let root: Root;
function Page() {
  const actions = useMontageActions(ctx, montage);
  return createElement(MontageGuideCard, { montage, groups, meId: ME, usersById, actions });
}
const find = (id: string): TestInstance | undefined => root.container.queryAll((node) => node.props.testID === id)[0];
const text = (node: TestInstance | string | undefined): string => (!node ? '' : typeof node === 'string' ? node : node.children.map(text).join(' '));
const press = (id: string) => act(async () => find(id)!.props.onPress());
const pick = (work: (props: CapCutPickerSheetProps) => void) => act(async () => work(mockPicker.props!));
const open = (os: 'ios' | 'web') => {
  jest.replaceProperty(Platform, 'OS', os);
  return act(async () => root.render(createElement(Page)));
};

beforeEach(() => {
  jest.clearAllMocks();
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

it('sur le téléphone, envoie la sélection choisie et son accord, pas celle du film', async () => {
  send.mockResolvedValue({ status: 'album', albumName: 'BagaGang – Rome', saved: 2, failed: 0, skipped: 0 });
  await open('ios');
  await pick((sheet) => sheet.onChange(['b', 'c']));
  await pick((sheet) => sheet.onConsent(true));
  await pick((sheet) => sheet.onSend());
  expect(send).toHaveBeenCalledWith('film', ME, expect.any(Function), { mediaIds: ['b', 'c'], authorConsent: true });
  expect(find('montage-open-capcut')).toBeDefined();
});

it('l’accord ne vaut que pour les photos cochées à ce moment-là', async () => {
  await open('ios');
  await pick((sheet) => sheet.onChange(['c']));
  await pick((sheet) => sheet.onConsent(true));
  expect(mockPicker.props?.consent).toBe(true);
  await pick((sheet) => sheet.onChange(['c', 'd']));
  expect(mockPicker.props?.consent).toBe(false);
});

it('sur le site : prépare, puis ouvre la feuille au toucher suivant, sans bouton qui ne mène nulle part', async () => {
  const ready = { status: 'ready', files: [{ mediaId: 'a' }, { mediaId: 'b' }], failed: 1, skipped: 0 };
  send.mockResolvedValue(ready);
  await open('web');
  expect(mockPicker.props?.max).toBe(2);
  expect(find('montage-open-capcut')).toBeUndefined();
  expect(find('montage-capcut-store')).toBeDefined();
  expect(text(find('montage-capcut-path'))).toContain('Récents');
  expect(find('montage-open-sheet')).toBeUndefined();

  await pick((sheet) => sheet.onSend());
  expect(text(find('montage-capcut-chosen'))).toBe('2 médias prêts');
  expect(text(find('montage-send-outcome'))).toContain('1 média n’a pas pu être préparé');
  // Feuille refermée sans choix : le bouton reste.
  save.mockResolvedValueOnce(ready);
  await press('montage-open-sheet');
  expect(save).toHaveBeenCalledWith('film', ME, ready);
  save.mockResolvedValueOnce({ status: 'sheet', saved: 2, failed: 0, skipped: 0 });
  await press('montage-open-sheet');
  expect(find('montage-open-sheet')).toBeUndefined();
  expect(text(find('montage-send-outcome'))).toContain('Photos');
});

it('sur un ordinateur, dit qu’il faut un téléphone au lieu d’un bouton inutile', async () => {
  (canUseSheet as jest.Mock).mockReturnValueOnce(false);
  await open('web');
  expect(text(find('montage-send-unavailable'))).toContain('téléphone');
  expect(find('montage-send-photos')).toBeUndefined();
});
