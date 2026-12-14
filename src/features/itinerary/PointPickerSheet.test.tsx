/**
 * « Placer sur la carte » hors ligne : la carte s'ouvre quand même, mais une note prévient que le
 * fond peut manquer et propose la position GPS et la saisie de coordonnées (qui marchent sans réseau).
 * La vraie carte (react-native-maps) est remplacée par un cadre vide ; la feuille affiche son contenu.
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { PointPickerSheet, type PointPickerSheetProps } from './PointPickerSheet';

let mockHasMap = true;
jest.mock('./PointPickerMap', () => ({
  get POINT_PICKER_MAP() {
    return mockHasMap;
  },
  PointPickerMap: () => null,
}));
// Composants d'interface réduits au strict nécessaire (les vrais animent avec Reanimated, absent ici).
type MockUiProps = { children?: ReactNode; footer?: ReactNode; testID?: string; title?: string; onPress?: () => void };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  return {
    useTheme: () => ({ spacing: { xs: 4, sm: 8, md: 12, lg: 16 }, radius: { md: 10 }, colors: {} }),
    tonePalette: () => ({ soft: 'soft', fg: 'fg' }),
    Icon: () => null,
    Text: ({ children, testID }: MockUiProps) => h(RNText, { testID }, children),
    Button: ({ title, onPress, testID }: MockUiProps) =>
      h(View, { onPress, testID, accessibilityRole: 'button', accessibilityLabel: title }, h(RNText, null, title)),
    Sheet: ({ children, footer, testID }: MockUiProps) => h(View, { testID }, children, footer),
  };
});

let root: Root;
beforeEach(() => {
  mockHasMap = true;
  root = createRoot();
});
afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
});

function props(overrides: Partial<PointPickerSheetProps> = {}): PointPickerSheetProps {
  return {
    visible: true,
    onClose: jest.fn(),
    title: 'Placer sur la carte',
    initial: null,
    around: null,
    onConfirm: jest.fn(),
    onTypeInstead: jest.fn(),
    ...overrides,
  };
}

async function show(value: PointPickerSheetProps) {
  await act(async () => {
    root.render(createElement(PointPickerSheet, value));
  });
}

function byTestId(id: string): TestInstance[] {
  return root.container.queryAll((node) => node.props.testID === id);
}

function allText(): string {
  const parts: string[] = [];
  const walk = (node: TestInstance | string) => {
    if (typeof node === 'string') parts.push(node);
    else node.children.forEach(walk);
  };
  walk(root.container);
  return parts.join(' ');
}

/** Appuie sur l'élément touchable portant ce testID. */
async function press(id: string) {
  const target = byTestId(id).find((node) => typeof node.props.onPress === 'function');
  if (!target) throw new Error(`bouton ${id} introuvable`);
  await act(async () => {
    target.props.onPress();
  });
}

describe('PointPickerSheet hors ligne', () => {
  it('avec du réseau : pas de note, la carte seule', async () => {
    await show(props({ onUseMyPosition: jest.fn() }));
    expect(byTestId('point-picker-offline-note')).toHaveLength(0);
    expect(byTestId('point-picker-confirm').length).toBeGreaterThan(0);
  });

  it('sans réseau : note visible, « Ma position » et « Saisir des coordonnées » restent accessibles', async () => {
    const onUseMyPosition = jest.fn();
    const onTypeInstead = jest.fn();
    await show(props({ offline: true, onUseMyPosition, onTypeInstead }));
    expect(byTestId('point-picker-offline-note').length).toBeGreaterThan(0);
    expect(allText()).toContain('Sans réseau, le fond de carte peut manquer');
    // La carte reste là (des rues déjà vues peuvent s'afficher) : on peut toujours valider un point.
    expect(byTestId('point-picker-confirm').length).toBeGreaterThan(0);

    await press('point-picker-offline-position');
    expect(onUseMyPosition).toHaveBeenCalledTimes(1);
    await press('point-picker-offline-type');
    expect(onTypeInstead).toHaveBeenCalledTimes(1);
  });

  it('dans un navigateur (pas de carte) : comportement inchangé, saisie de coordonnées, sans note hors ligne', async () => {
    mockHasMap = false;
    const onTypeInstead = jest.fn();
    await show(props({ offline: true, onTypeInstead, onUseMyPosition: jest.fn() }));
    expect(byTestId('point-picker-offline-note')).toHaveLength(0);
    expect(byTestId('point-picker-confirm')).toHaveLength(0);
    await press('point-picker-type-instead');
    expect(onTypeInstead).toHaveBeenCalledTimes(1);
  });
});
