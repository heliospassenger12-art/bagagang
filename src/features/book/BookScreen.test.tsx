/**
 * Le livre du voyage : une fois fabriqué, il reste tant que ses pages ne changent pas (une relecture par la synchro n'y
 * touche pas), et quand il n'y a rien à montrer, l'écran dit ce qui manque vraiment.
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeAlbum, makeTrip } from '@/domain/testing';
import type { ID, MediaItem, User } from '@/domain/types';

import { BookScreen } from './BookScreen';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useLocalSearchParams: () => ({ tripId: 'trip-1' }) }));
jest.mock('@/features/trip', () => ({ TripUnavailable: () => null }));
jest.mock('@/features/trip/tripCover', () => ({ tripCover: () => 7 }));
jest.mock('./BookPageView', () => ({ BookPageView: () => null }));
jest.mock('./PrintSheet', () => ({ PrintSheet: () => null }));
jest.mock('@/services/haptics', () => ({ haptics: { success: jest.fn() } }));
jest.mock('@/services/recapImage', () => ({ downloadRecap: () => false }));
jest.mock('@/services/share', () => ({ shareFile: jest.fn(async () => ({ status: 'shared' })) }));
const mockHere = new Set<string>();
jest.mock('@/services/files', () => ({ localUri: async (file: string) => (mockHere.has(file) ? `file:///${file}` : null), uriFor: () => null }));
const mockDropped: string[] = [];
jest.mock('@/services/tripBookPdf', () => ({ makeTripBook: async () => 'file:///livre.pdf', dropTripBook: (uri: string) => mockDropped.push(uri) }));
type MockUiProps = { children?: ReactNode; footer?: ReactNode; testID?: string; title?: string; label?: string; onPress?: () => void; disabled?: boolean; onValueChange?: (on: boolean) => void };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  const nothing = () => null;
  const pressable = ({ children, title, onPress, disabled, testID }: MockUiProps) => h(View, { onPress, disabled, testID }, title ? h(RNText, null, title) : null, children);
  return {
    useTheme: () => ({ spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 }, radius: { md: 10, lg: 14 }, colors: {} }),
    useToast: () => ({ show: jest.fn() }),
    useBrandFont: nothing,
    memoryColors: { all: {} },
    confirm: async () => true,
    Button: pressable,
    PressableScale: pressable,
    SwitchRow: ({ label, onValueChange, testID }: MockUiProps) => h(View, { onPress: () => onValueChange?.(true), testID }, h(RNText, null, label)),
    Text: ({ children, testID }: MockUiProps) => h(RNText, { testID }, children),
    Screen: ({ children, footer, testID }: MockUiProps) => h(View, { testID }, children, footer),
    CheckCircle: nothing, EmptyState: nothing, Icon: nothing, ProgressBar: nothing, StickerTop: nothing, VisibilityBadge: nothing,
  };
});

const AT = '2026-12-16T10:00:00.000Z';
const [ME, BRUNO] = ['me', 'bruno'];
const person = (id: ID, name: string): User => ({ id, createdAt: AT, updatedAt: AT, name, color: '#F2603F', isSimulated: false });
const photo = (id: ID, authorId: ID, albumId = 'album-1'): MediaItem => ({
  id, createdAt: AT, updatedAt: AT, tripId: 'trip-1', albumId, kind: 'photo', file: `media/${id}.jpg`, thumbnailFile: null,
  width: 1600, height: 1200, durationMs: null, sizeBytes: 1000, authorId, takenAt: AT, favoriteBy: [],
});

let root: Root;
const find = (id: string): TestInstance | undefined => root.container.queryAll((node) => node.props.testID === id)[0];
const text = (node: TestInstance | string): string => (typeof node === 'string' ? node : node.children.map(text).join(' '));
const press = (id: string) => act(async () => find(id)!.props.onPress());
/** Ce que fait la synchro : la même ligne, dans une copie neuve. */
const reread = (id: ID) => {
  const { thumbnailFile, ...row } = JSON.parse(JSON.stringify(db.get('media', id))) as MediaItem;
  expect(thumbnailFile).toBeNull();
  return act(async () => db.applyRemote({ table: 'media', op: 'upsert', id, row: Object.fromEntries(Object.entries(row).reverse()) as unknown as MediaItem, at: AT }, { serverWins: true }));
};

beforeEach(async () => {
  db.reset();
  mockHere.clear();
  mockDropped.length = 0;
  db.insert('users', person(ME, 'Alice'));
  db.insert('users', person(BRUNO, 'Bruno'));
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: [ME, BRUNO], createdBy: ME }));
  db.insert('albums', makeAlbum({ id: 'album-1', visibility: 'group' }));
  session.set({ deviceUserId: ME, currentUserId: ME, onboardingDone: true });
  root = createRoot();
});
afterEach(async () => act(async () => root.unmount()));
const open = () => act(async () => root.render(createElement(BookScreen)));

it('le livre fait reste après une synchro sans nouveauté, et s’oublie quand une photo arrive', async () => {
  mockHere.add('media/p1.jpg').add('media/p2.jpg');
  db.insert('media', photo('p1', ME));
  await open();
  await press('book-create');
  expect(find('book-share')).toBeDefined();

  await reread('p1');
  // Même une vraie réécriture (autre date de mise à jour) laisse les pages telles quelles.
  await act(async () => db.applyRemote({ table: 'media', op: 'upsert', id: 'p1', row: { ...db.get('media', 'p1')!, updatedAt: '2027-01-01T00:00:00.000Z' }, at: AT }));
  await act(async () => db.applyRemote({ table: 'trips', op: 'upsert', id: 'trip-1', row: { ...db.get('trips', 'trip-1')!, updatedAt: '2027-01-01T00:00:00.000Z' }, at: AT }));
  expect(find('book-share')).toBeDefined();
  expect(mockDropped).toEqual([]);

  await act(async () => void db.insert('media', photo('p2', ME)));
  expect(find('book-share')).toBeUndefined();
  expect(find('book-create')).toBeDefined();
});

it('rien à montrer : la phrase dit pourquoi', async () => {
  db.insert('media', photo('p1', BRUNO));
  await open();
  // L'album est coché, mais la photo est à Bruno : demander d'en cocher un serait faux.
  expect(text(find('book-why')!)).toContain('ne sont pas de vous');
  expect(find('book-create')?.props.disabled).toBe(true);
  // Accord donné, mais son fichier n'est pas ici.
  await press(`book-others-${BRUNO}`);
  expect(text(find('book-why')!)).toContain('ne sont pas sur cet appareil');
  // Il arrive : le livre se remplit tout seul.
  mockHere.add('media/p1.jpg');
  const { syncState } = jest.requireActual<typeof import('@/data/syncState')>('@/data/syncState');
  await act(async () => syncState.set({ filesVersion: syncState.get().filesVersion + 1 }));
  expect(find('book-why')).toBeUndefined();
  expect(find('book-create')?.props.disabled).toBe(false);
  // Plus aucun album coché : là, on le demande.
  await press('book-album-album-1');
  expect(text(find('book-why')!)).toBe('Cochez au moins un album.');
});
