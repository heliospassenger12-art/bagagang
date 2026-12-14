/**
 * Pastilles de couleur de l'éditeur de cartes : VoiceOver lit le nom de la rangée et un nom de
 * couleur (« Couleur du texte : bleu foncé »), jamais un code « #1D3FA6 ».
 * Les composants d'interface sont réduits au strict nécessaire (les vrais animent avec Reanimated).
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { POSTCARD_INKS } from '@/domain/postcardPalette';

import { ColorRow, type ColorRowProps } from './ColorRow';

type MockUiProps = { children?: ReactNode; testID?: string; visible?: boolean };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  return {
    useTheme: () => ({ spacing: { xs: 4 }, colors: { primary: 'primary', border: 'border', surfaceAlt: 'alt', text: 'text', onPrimary: 'on' } }),
    a11yState: (state: Record<string, boolean>) => ({ accessibilityState: state }),
    Icon: () => null,
    Text: ({ children }: MockUiProps) => h(RNText, null, children),
    Sheet: ({ children, testID, visible }: MockUiProps) => (visible ? h(View, { testID }, children) : null),
  };
});

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
});

async function show(overrides: Partial<ColorRowProps> = {}) {
  const props: ColorRowProps = { label: 'Couleur du texte', value: '#2D6CDF', onChange: jest.fn(), testID: 'text-color', ...overrides };
  await act(async () => {
    root.render(createElement(ColorRow, props));
  });
  return props;
}

/** Éléments touchables : la vue rendue par chaque `Pressable` porte le libellé, l'état et `onClick`. */
function buttons(): TestInstance[] {
  return root.container.queryAll((node) => node.props.accessibilityRole === 'button' && typeof node.props.onClick === 'function');
}

/** Toucher « comme VoiceOver » : `Pressable` transforme ce clic en `onPress`. */
async function press(node: TestInstance) {
  await act(async () => {
    node.props.onClick({ nativeEvent: {}, target: node, currentTarget: node, stopPropagation: () => undefined });
  });
}

function labels(): string[] {
  return Array.from(new Set(buttons().map((node) => String(node.props.accessibilityLabel))));
}

function byLabel(label: string): TestInstance {
  const node = buttons().find((candidate) => candidate.props.accessibilityLabel === label);
  if (!node) throw new Error(`pastille « ${label} » introuvable parmi : ${labels().join(' | ')}`);
  return node;
}

describe('ColorRow : libellés lus par VoiceOver', () => {
  it('annonce le nom de la rangée et un nom de couleur, jamais un code hexadécimal', async () => {
    await show();
    const all = labels();
    expect(all).toContain('Couleur du texte : blanc');
    expect(all).toContain('Couleur du texte : noir');
    expect(all).toContain('Couleur du texte : bleu vif');
    expect(all).toContain('Couleur du texte : doré');
    expect(all).toContain('Couleur du texte : turquoise foncé');
    expect(all).toContain('Plus de couleurs');
    expect(all.filter((label) => /#|[0-9A-F]{6}/i.test(label))).toEqual([]);
  });

  it('garde les testID construits avec le code et annonce la pastille choisie', async () => {
    const props = await show();
    const blue = byLabel('Couleur du texte : bleu vif');
    expect(blue.props.testID).toBe('text-color-2D6CDF');
    expect(blue.props.accessibilityState).toEqual({ selected: true });
    const white = byLabel('Couleur du texte : blanc');
    expect(white.props.testID).toBe('text-color-FFFFFF');
    expect(white.props.accessibilityState).toEqual({ selected: false });
    await press(white);
    expect(props.onChange).toHaveBeenCalledWith('#FFFFFF');
  });

  it('nomme les encres avec le nom de leur rangée', async () => {
    await show({ label: 'Encre', value: '#1D3FA6', colors: POSTCARD_INKS, testID: 'ink' });
    expect(byLabel('Encre : bleu foncé').props.accessibilityState).toEqual({ selected: true });
    expect(labels()).toContain('Encre : rouge foncé');
  });

  it('signale une couleur hors palette comme « couleur personnalisée », avec son nom', async () => {
    await show({ value: '#172A8C' });
    const custom = byLabel('Couleur du texte : bleu foncé (couleur personnalisée)');
    expect(custom.props.accessibilityState).toEqual({ selected: true });
  });

  it('nomme aussi les nuances du nuancier, sans code', async () => {
    await show({ value: '#CA2121' });
    await press(byLabel('Plus de couleurs'));
    const all = labels();
    expect(all).toContain('Couleur du texte : rose très clair');
    expect(all).toContain('Couleur du texte : rouge');
    expect(all).toContain('Couleur du texte : vert anis foncé');
    expect(all).toContain('Couleur du texte : gris très foncé');
    // La nuance en cours est annoncée comme choisie dans le nuancier.
    const chosen = buttons().filter((node) => node.props.accessibilityLabel === 'Couleur du texte : rouge vif');
    expect(chosen.some((node) => node.props.accessibilityState?.selected === true)).toBe(true);
    expect(all.filter((label) => /#|[0-9A-F]{6}/i.test(label))).toEqual([]);
  });
});
