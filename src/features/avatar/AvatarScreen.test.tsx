/**
 * « Mon avatar », de bout en bout : choisir, revenir en arrière, enregistrer, partir sans perdre ses choix, retirer.
 * La scène animée (Reanimated, absent de Jest) est remplacée par rien ; tout le reste est le vrai écran.
 */
import { router, usePreventRemove } from 'expo-router';
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { readAvatar, STARTERS, writeAvatar } from '@/domain/avatar';
import { createDeviceUser, setUserAvatar } from '@/services/users';

import { AvatarScreen } from './AvatarScreen';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  useIsFocused: () => true,
  usePreventRemove: jest.fn(),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/services/haptics', () => ({ haptics: { light: jest.fn(), selection: jest.fn(), success: jest.fn() } }));
jest.mock('./AvatarStage', () => ({ AvatarStage: () => null }));

const mockConfirm = jest.fn(async () => true);
const mockToast = jest.fn();
type MockUiProps = { children?: ReactNode; visible?: boolean; actions?: { key: string; onPress: () => void }[]; icon?: string } & Record<string, unknown>;
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  const button = (props: MockUiProps) => h(View, props, props.children);
  const nothing = () => null;
  return {
    ...jest.requireActual('@/ui/avatarColors'),
    ...jest.requireActual('@/ui/avatarPictures'),
    brand: jest.requireActual('@/ui/brand').brand,
    a11yState: () => ({}),
    confirm: () => mockConfirm(),
    useToast: () => ({ show: mockToast }),
    useTheme: () => ({ colors: {}, spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } }),
    useSafeInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    useBarColor: () => undefined,
    Text: ({ children }: MockUiProps) => h(Text, null, children),
    PressableScale: button,
    GlassButton: button,
    SegmentedControl: button,
    ActionSheet: ({ visible, actions = [] }: MockUiProps) => (visible ? actions.map(({ key, onPress }) => h(View, { key, testID: `menu-${key}`, onPress })) : null),
    AvatarPicture: nothing,
    Icon: nothing,
    InfoButton: nothing,
  };
});

let root: Root;
let me: string;
beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  session.reset();
  me = (await createDeviceUser('Camille')).id;
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

const byId = (id: string) => root.container.queryAll((node) => node.props.testID === id);
const show = () => act(async () => root.render(createElement(AvatarScreen)));
async function press(id: string) {
  const target = byId(id).find((node) => typeof node.props.onPress === 'function');
  if (!target) throw new Error(`bouton ${id} introuvable`);
  await act(async () => target.props.onPress());
  // La sortie se fait au tour suivant.
  await act(async () => jest.runOnlyPendingTimers());
}
const saved = () => readAvatar(db.get('users', me)?.avatar);
/** Ce que l'écran a demandé en dernier : retenir la sortie, ou non. */
const held = () => (usePreventRemove as jest.Mock).mock.lastCall as [boolean, (event: { repeat: () => void }) => void];

describe('AvatarScreen', () => {
  it('un modèle, un réglage, puis Enregistrer : l’avatar est gardé et on revient', async () => {
    await show();
    await press('avatar-starter-5');
    await press('avatar-section-face');
    await press('avatar-tab-mouth');
    await press('avatar-mouth-tongue');
    await press('avatar-save');
    expect(saved()).toEqual({ ...STARTERS[4], mouth: 'tongue' });
    expect(mockToast).toHaveBeenCalledWith('Avatar enregistré', { tone: 'success' });
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(held()[0]).toBe(false);
  });

  it('rien n’est enregistré sans le demander, et partir avec des choix demande confirmation', async () => {
    await show();
    expect(held()[0]).toBe(false);
    await press('avatar-starter-2');
    await press('avatar-starter-9');
    expect(held()[0]).toBe(true);
    const repeat = jest.fn();
    mockConfirm.mockResolvedValueOnce(false);
    await act(async () => held()[1]({ repeat }));
    expect(repeat).not.toHaveBeenCalled();
    await act(async () => held()[1]({ repeat }));
    expect(repeat).toHaveBeenCalledTimes(1);
    expect(db.get('users', me)?.avatar).toBeUndefined();
  });

  it('revenir en arrière, puis tout annuler', async () => {
    await setUserAvatar(me, writeAvatar(STARTERS[2]!), me);
    await show();
    await press('avatar-section-start');
    await press('avatar-starter-7');
    await press('avatar-starter-1');
    await press('avatar-undo');
    await press('avatar-more');
    await press('menu-again');
    // Revenu à l'avatar du début : plus rien à perdre.
    expect(held()[0]).toBe(false);
    await press('avatar-save');
    expect(saved()).toEqual(STARTERS[2]);
    expect(mockToast).not.toHaveBeenCalled();
  });

  it('retirer son avatar : les initiales reviennent, après confirmation', async () => {
    await setUserAvatar(me, writeAvatar(STARTERS[0]!), me);
    await show();
    await press('avatar-more');
    mockConfirm.mockResolvedValueOnce(false);
    await press('menu-remove');
    expect(saved()).toEqual(STARTERS[0]);
    await press('menu-remove');
    expect(db.get('users', me)?.avatar).toBeNull();
    expect(mockToast).toHaveBeenCalledWith('Avatar retiré', { tone: 'success' });
  });

  it('enlève d’un toucher ce que porte le personnage (casque, lunettes…)', async () => {
    await setUserAvatar(me, writeAvatar({ ...STARTERS[0]!, neck: 'headphones', glasses: 'round' }), me);
    await show();
    await press('avatar-section-start');
    expect(byId('avatar-off-glasses').length).toBeGreaterThan(0);
    await press('avatar-off-neck');
    expect(byId('avatar-off-neck')).toHaveLength(0);
    await press('avatar-save');
    expect(saved()).toEqual({ ...STARTERS[0], neck: 'none', glasses: 'round' });
  });
});
