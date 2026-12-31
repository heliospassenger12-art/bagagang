/** Barre de sélection : « Déplacer » n'est proposé que si toutes les photos choisies sont à moi. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { SelectionBar, type SelectionBarProps } from './SelectionBar';

jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  return {
    useTheme: () => ({ colors: {} }),
    Icon: () => null,
    PressableScale: (props: { children?: ReactNode }) => h(View, props),
    Text: ({ children }: { children?: ReactNode }) => h(RNText, null, children),
  };
});

const nothing = () => undefined;
const props: SelectionBarProps = {
  count: 2, canDelete: false, canMove: true, saving: false,
  onShare: nothing, onMontage: nothing, onMove: nothing, onCopy: nothing, onSave: nothing, onDelete: nothing,
};
let root: Root;
const show = (over: Partial<SelectionBarProps>) => act(async () => root.render(createElement(SelectionBar, { ...props, ...over })));
const shown = () =>
  root.container.queryAll((node) => String(node.props.testID ?? '').startsWith('album-selection-')).map((node) => String(node.props.testID).replace('album-selection-', ''));

beforeEach(() => {
  root = createRoot();
});
afterEach(() => act(async () => root.unmount()));

it('retire « Déplacer » dès qu’une photo choisie est à quelqu’un d’autre', async () => {
  await show({});
  expect(shown()).toContain('move');
  await show({ canMove: false });
  expect(shown()).toEqual(['share', 'montage', 'copy', 'save', 'delete']);
});
