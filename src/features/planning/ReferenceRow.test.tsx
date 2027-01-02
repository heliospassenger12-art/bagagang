/** Un numéro de dossier ne s'affiche que d'un toucher ; un numéro de vol reste visible. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { ReferenceRow } from './ReferenceRow';

type MockUi = { children?: ReactNode; title?: string; onPress?: () => void; testID?: string; accessibilityLabel?: string };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  return {
    useTheme: () => ({ spacing: {} }),
    iconColors: () => ({ fill: 'x' }),
    Icon: () => null,
    Text: ({ children, accessibilityLabel }: MockUi) => h(RNText, { accessibilityLabel }, children),
    Button: ({ title, onPress, testID }: MockUi) => h(View, { onPress, testID }, h(RNText, null, title)),
  };
});

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

const show = (value: string) => act(async () => root.render(createElement(ReferenceRow, { label: 'Référence', value })));
function text(): string {
  const parts: string[] = [];
  const walk = (node: TestInstance | string) => {
    if (typeof node === 'string') return void parts.push(node);
    if (node.props.accessibilityLabel) parts.push(`(${node.props.accessibilityLabel})`);
    node.children.forEach(walk);
  };
  walk(root.container);
  return parts.join(' ');
}
const toggle = () => root.container.queryAll((node) => node.props.testID === 'reference-row-toggle' && typeof node.props.onPress === 'function')[0];

it('numéro de dossier : masqué, montré d’un toucher, puis masqué de nouveau', async () => {
  await show('QX7R2M');
  expect(text()).toBe('Référence (Numéro masqué) •••••• Voir');
  await act(async () => toggle().props.onPress());
  expect(text()).toBe('Référence QX7R2M Masquer');
  await act(async () => toggle().props.onPress());
  expect(text()).not.toContain('QX7R2M');
});

it('numéro de vol : visible, sans bouton', async () => {
  await show('AF 1234');
  expect(text()).toBe('Référence AF 1234');
  expect(toggle()).toBeUndefined();
});
