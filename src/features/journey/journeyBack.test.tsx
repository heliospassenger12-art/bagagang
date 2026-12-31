/** Le geste « retour » du téléphone : il descend du véhicule, puis quitte l'exemple, sans jamais quitter la page d'un coup. */
import { act, createElement, type ReactNode, type Ref } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { JourneyScreen } from './JourneyScreen';

/** Ce que ferme le geste « retour », dans l'ordre d'ouverture : c'est le dernier ouvert qui se ferme. */
const mockOpen: (() => void)[] = [];
function mockPart(testID: string) {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return (props: { children?: ReactNode }) => h(View, { ...props, testID });
}
const mockLeave = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}) }));
jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { View: mockPart('anime') }, FadeInDown: { duration: () => undefined, springify: () => undefined } }));
jest.mock('@/data/hooks', () => {
  const me = { id: 'moi', name: 'Léa', color: '#F2603F' };
  const ctx = { tripId: 't', trip: { id: 't' }, me, members: [me], usersById: { moi: me } };
  return { useTripContext: () => ctx };
});
jest.mock('@/features/live/useLiveTransit', () => ({ useNow: () => Date.UTC(2027, 0, 16, 18), useWatching: () => ({ watching: true, looking: true }) }));
jest.mock('@/features/planning/planDisplay', () => ({ goBackOr: () => mockLeave() }));
jest.mock('@/features/trip', () => ({ TripUnavailable: () => null }));
jest.mock('@/features/earth/EarthMap', () => {
  const { createElement: h, useImperativeHandle } = jest.requireActual('react');
  const EarthMap = ({ ref }: { ref: Ref<unknown> }) => {
    useImperativeHandle(ref, () => ({ zoomBy: jest.fn(), ride: jest.fn(), fit: jest.fn() }));
    return h('carte');
  };
  return { EarthMap };
});
jest.mock('@/features/earth/MapBoundary', () => ({ MapBoundary: mockPart('cadre') }));
jest.mock('@/features/earth/MapButtons', () => ({ MapButtons: () => null }));
jest.mock('./AboardView', () => ({ AboardView: mockPart('a-bord') }));
jest.mock('./MyRides', () => ({ MyRides: () => null }));
jest.mock('./MyRideActions', () => ({ MyRideActions: () => null }));
jest.mock('./RideCard', () => ({ RideCard: () => null }));
jest.mock('./RideList', () => ({ RideList: () => null }));
jest.mock('./SkyScene', () => ({ SkyScene: () => null }));
jest.mock('./useJourneys', () => ({
  ...jest.requireActual('./useJourneys'),
  useJourneys: () => ({ journeys: [], rides: [], now: Date.UTC(2027, 0, 16, 18) }),
  useSkies: () => new Map(),
}));
jest.mock('@/services/haptics', () => ({ haptics: { light: jest.fn(), selection: jest.fn(), success: jest.fn() } }));
jest.mock('@/services/journeyWays', () => ({ journeyWay: () => new Promise(() => undefined) }));
jest.mock('@/ui', () => {
  const { createElement: h, useEffect, useRef } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const { lightTheme } = jest.requireActual('@/ui/theme');
  const Box = (props: { children?: ReactNode }) => h(View, props);
  return {
    Button: Box, IconButton: Box, InfoButton: Box, Screen: Box, ScreenHeader: Box, SectionHeader: Box, Sheet: Box, Text: Box,
    elevation: () => ({}),
    useSafeInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    useTheme: () => lightTheme,
    useToast: () => ({ show: jest.fn() }),
    useBackCloses: (open: boolean, close: () => void) => {
      const latest = useRef(close);
      useEffect(() => void (latest.current = close));
      useEffect(() => {
        if (!open) return undefined;
        const entry = () => latest.current();
        mockOpen.push(entry);
        return () => void mockOpen.splice(mockOpen.indexOf(entry), 1);
      }, [open]);
    },
  };
});

let root: Root;
beforeEach(async () => {
  mockOpen.length = 0;
  mockLeave.mockClear();
  root = createRoot();
  await act(async () => root.render(createElement(JourneyScreen)));
});
afterEach(async () => {
  await act(async () => root.unmount());
});

const find = (testID: string) => root.container.queryAll((node) => node.props.testID === testID)[0];
const press = (testID: string) => act(async () => find(testID).props.onPress());
const back = () => act(async () => mockOpen[mockOpen.length - 1]());

it('descend du véhicule, puis quitte l’exemple ; la page reste, et plus rien ne retient le retour suivant', async () => {
  expect(mockOpen).toHaveLength(0);
  await press('journey-example');
  await press('journey-aboard');
  expect(find('a-bord')).toBeDefined();
  await back();
  expect(find('a-bord')).toBeUndefined();
  expect(find('journey-aboard')).toBeDefined();
  await back();
  expect(find('journey-example')).toBeDefined();
  expect(mockOpen).toHaveLength(0);
  expect(mockLeave).not.toHaveBeenCalled();
});
