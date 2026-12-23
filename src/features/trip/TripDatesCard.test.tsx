/** Le calendrier du voyage : deux touchers sans le fermer, le même composant sur iPhone, Android et le site. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import { TripDatesCard, type TripDatesCardProps } from './TripDatesCard';

jest.mock('@/services/haptics', () => ({ haptics: { selection: jest.fn() } }));
// Composants d'interface réduits au strict nécessaire (les vrais animent avec Reanimated, absent ici).
type MockUiProps = { children?: ReactNode; footer?: ReactNode; testID?: string; onPress?: () => void; visible?: boolean };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  return {
    useTheme: () => ({ spacing: { sm: 8, md: 12 }, radius: { md: 10 }, colors: {} }),
    a11yState: () => ({}),
    Card: ({ children }: MockUiProps) => h(View, null, children),
    Text: ({ children }: MockUiProps) => h(RNText, null, children),
    Button: ({ onPress, testID }: MockUiProps) => h(View, { onPress, testID }),
    IconButton: ({ onPress, testID }: MockUiProps) => h(View, { onPress, testID }),
    Sheet: ({ visible, children, footer, testID }: MockUiProps) => (visible ? h(View, { testID }, children, footer) : null),
  };
});

let root: Root;
const onChange = jest.fn();
beforeEach(() => {
  jest.useFakeTimers();
  onChange.mockClear();
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

async function show(props: Partial<TripDatesCardProps> = {}) {
  await act(async () => root.render(createElement(TripDatesCard, { startDate: '2027-05-03', endDate: '2027-05-07', onChange, ...props })));
}
const find = (testID: string): TestInstance | undefined => root.container.queryAll((node) => node.props.testID === testID)[0];
async function press(testID: string) {
  const node = find(testID);
  if (!node) throw new Error(`introuvable : ${testID}`);
  await act(async () => (node.props.onPress ?? node.props.onClick)({ stopPropagation: () => undefined, preventDefault: () => undefined, nativeEvent: {} }));
}

describe('TripDatesCard', () => {
  it('reste ouvert après le départ, se ferme après le retour', async () => {
    await show();
    await press('trip-start');
    await press('day-2027-05-10');
    expect(find('trip-dates')).toBeDefined();
    expect(onChange).not.toHaveBeenCalled();
    await press('day-2027-05-14');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ start: '2027-05-10', end: '2027-05-14', chosen: true });
    await act(async () => jest.advanceTimersByTime(1000));
    expect(find('trip-dates')).toBeUndefined();
  });

  it('« Valider » après un seul toucher : retour le lendemain', async () => {
    await show({ endChosen: false });
    await press('trip-start');
    await press('day-2027-05-10');
    await press('trip-dates-done');
    expect(onChange).toHaveBeenCalledWith({ start: '2027-05-10', end: '2027-05-11', chosen: false });
    expect(find('trip-dates')).toBeUndefined();
  });

  it('« Retour » corrige la fin seule', async () => {
    await show();
    await press('trip-end');
    await press('day-2027-05-20');
    expect(onChange).toHaveBeenCalledWith({ start: '2027-05-03', end: '2027-05-20', chosen: true });
  });
});
