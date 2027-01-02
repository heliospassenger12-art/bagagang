/**
 * « Mes papiers » à l'écran : Face ID avant de montrer, avertissement sur un téléphone sans code, et un papier qui n'a pas
 * pu être chiffré le DIT. Téléphone, aperçu et composants animés sont remplacés par des faux.
 */
import { act, createElement, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { session } from '@/data/session';
import { pickTicketImage } from '@/services/documents';
import { addPaper } from '@/services/papers';
import { previewPaper } from '@/services/paperVault';
import { confirm } from '@/ui';

import { PapersCard } from './PapersCard';

const mockLock = { available: true, answer: 'ok' as 'ok' | 'cancelled' | 'failed', asked: 0 };
const mockToasts: string[] = [];

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('@/services/deviceLock', () => ({
  deviceLockAvailable: async () => mockLock.available,
  unlockWithDevice: async () => {
    mockLock.asked += 1;
    return mockLock.answer;
  },
}));
jest.mock('@/services/documents', () => ({ pickTicketImage: jest.fn(), pickTicketDocument: jest.fn() }));
jest.mock('@/services/files', () => ({ deleteFile: jest.fn(), uriFor: (path: string) => `file:///${path}` }));
jest.mock('@/services/haptics', () => ({ haptics: { success: jest.fn(), warning: jest.fn() } }));
jest.mock('@/services/papers', () => ({ addPaper: jest.fn(), removePaper: jest.fn(async () => undefined) }));
jest.mock('@/services/paperVault', () => ({
  clearOpenedPapers: jest.fn(),
  isSealedPaper: (path: string) => path.endsWith('.bgc'),
  isExposedPaper: (path: string) => !path.endsWith('.bgc'),
  paperImageUri: jest.fn(async () => null),
  previewPaper: jest.fn(async () => true),
}));
jest.mock('./AlertDot', () => ({ AlertDot: () => null }));

type MockUi = { children?: ReactNode; testID?: string; title?: string; onPress?: () => void; actions?: { key: string; onPress: () => void }[]; name?: string };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  const box = ({ children, testID, onPress }: MockUi) => h(View, { testID, onPress }, children);
  return {
    useTheme: () => ({ spacing: {}, radius: {}, colors: {} }),
    useToast: () => ({ show: (text: string) => mockToasts.push(text) }),
    confirm: jest.fn(async () => true),
    Card: box,
    PressableScale: box,
    Sheet: () => null,
    IconTile: () => null,
    Icon: ({ name }: MockUi) => h(RNText, null, `[${name}]`),
    IconButton: ({ testID, onPress }: MockUi) => h(View, { testID, onPress }),
    Text: ({ children, testID }: MockUi) => h(RNText, { testID }, children),
    Button: ({ title, onPress, testID }: MockUi) => h(View, { onPress, testID }, h(RNText, null, title)),
    ActionSheet: ({ actions }: MockUi) => h(View, null, ...(actions ?? []).map((action) => h(View, { key: action.key, testID: `action-${action.key}`, onPress: action.onPress }))),
  };
});

const ask = confirm as jest.Mock;
const preview = previewPaper as jest.Mock;
const ME = 'me';
let root: Root;
let appState: (state: string) => void = () => {};

const paper = (file: string) => ({ id: 'p1', kind: 'passport' as const, name: null, file, fileKind: 'image' as const, addedAt: 'x' });
const found = (id: string): TestInstance | undefined => root.container.queryAll((node) => node.props.testID === id)[0];
function text(): string {
  const parts: string[] = [];
  const walk = (node: TestInstance | string) => void (typeof node === 'string' ? parts.push(node) : node.children.forEach(walk));
  walk(root.container);
  return parts.join(' ');
}
async function press(id: string) {
  const target = root.container.queryAll((node) => node.props.testID === id && typeof node.props.onPress === 'function')[0];
  if (!target) throw new Error(`bouton ${id} introuvable`);
  await act(async () => void (await target.props.onPress()));
}
async function show() {
  await act(async () => root.render(createElement(PapersCard, { rule: null, userId: ME })));
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockToasts.length = 0;
  Object.assign(mockLock, { available: true, answer: 'ok', asked: 0 });
  ask.mockResolvedValue(true);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    appState = listener as never;
    return { remove: jest.fn() } as never;
  });
  session.reset();
  session.set({ papersByUser: { [ME]: [paper('papers/a.jpg.bgc')] } });
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

describe('téléphone avec un code', () => {
  it('demande Face ID avant de montrer, et plus rien ensuite jusqu’à la sortie de l’app', async () => {
    await show();
    expect(found('papers-no-lock')).toBeUndefined();
    await press('paper-passport-view');
    await press('paper-passport-view');
    expect(mockLock.asked).toBe(1);
    expect(preview).toHaveBeenCalledTimes(2);
    expect(ask).not.toHaveBeenCalled();

    await act(async () => appState('background'));
    expect(text()).toContain('[lock-closed]');
    await press('paper-passport-view');
    expect(mockLock.asked).toBe(2);
  });

  it('non reconnu ou annulé : rien ne s’ouvre', async () => {
    await show();
    for (const answer of ['failed', 'cancelled'] as const) {
      mockLock.answer = answer;
      await press('paper-passport-view');
    }
    expect(preview).not.toHaveBeenCalled();
    expect(mockToasts).toEqual(['Non reconnu. Réessayez.']);
  });
});

describe('téléphone sans code', () => {
  beforeEach(() => {
    mockLock.available = false;
  });

  it('le dit, garde les papiers fermés, et prévient avant d’ouvrir', async () => {
    await show();
    expect(text()).toContain('Ce téléphone n’a pas de code');
    expect(text()).toContain('[lock-closed]');
    ask.mockResolvedValueOnce(false);
    await press('paper-passport-view');
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Téléphone sans code', confirmLabel: 'Ouvrir quand même' }));
    expect(preview).not.toHaveBeenCalled();

    await press('paper-passport-view');
    expect(preview).toHaveBeenCalledTimes(1);
    // Averti une fois : pas à chaque papier, mais de nouveau après avoir quitté l'app.
    await press('paper-passport-view');
    expect(ask).toHaveBeenCalledTimes(2);
    await act(async () => appState('background'));
    await press('paper-passport-view');
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it('un code ajouté entre-temps : l’avertissement disparaît, Face ID revient', async () => {
    await show();
    mockLock.available = true;
    await act(async () => appState('active'));
    expect(found('papers-no-lock')).toBeUndefined();
    await press('paper-passport-view');
    expect(mockLock.asked).toBe(1);
    expect(ask).not.toHaveBeenCalled();
  });

  it('retirer un papier ne demande que la confirmation habituelle', async () => {
    await show();
    await press('paper-passport-remove');
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ destructive: true }));
  });
});

describe('papier qui n’a pas pu être chiffré', () => {
  it('le dit sur sa ligne', async () => {
    await show();
    expect(found('paper-passport-plain')).toBeUndefined();
    await act(async () => session.set({ papersByUser: { [ME]: [paper('papers/a.jpg')] } }));
    expect(found('paper-passport-plain')).toBeDefined();
  });

  it.each([
    ['papers/b.jpg', 'Papier ajouté, mais ce téléphone n’a pas pu le chiffrer.'],
    ['papers/b.jpg.bgc', 'Papier ajouté'],
  ])('à l’ajout (%s) : « %s »', async (file, message) => {
    session.set({ papersByUser: { [ME]: [] } });
    (pickTicketImage as jest.Mock).mockResolvedValue({ status: 'ok', document: { file: 'papers/b.jpg', fileKind: 'image' } });
    (addPaper as jest.Mock).mockResolvedValue(paper(file));
    await show();
    const add = root.container.queryAll((node) => /^paper-.*-add$/.test(String(node.props.testID)))[0];
    await act(async () => add.props.onPress());
    await press('action-camera');
    expect(mockToasts).toEqual([message]);
  });
});

it('dans un navigateur : rien n’est demandé', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'web');
  mockLock.available = false;
  await show();
  expect(found('papers-no-lock')).toBeUndefined();
  await press('paper-passport-view');
  expect(ask).not.toHaveBeenCalled();
  expect(preview).toHaveBeenCalledTimes(1);
  platform.restore();
});
