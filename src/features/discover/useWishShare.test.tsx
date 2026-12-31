/** À plusieurs, la première envie d'un voyage demande « Juste moi » ou « Tout le gang », une seule fois ; ensuite chaque cœur dit qui la voit. */
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { db } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import { interestsOf } from '@/domain/interests';
import { GROUP, PRIVATE, type ShareSettings } from '@/domain/permissions';
import { makeTrip } from '@/domain/testing';
import { setMyBudget, setMyInterestsShare, setMyThemes } from '@/services/discover';

import { useWishShare } from './useWishShare';

const mockShow = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/features/common/SaveFor', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { ForWhomSheet: (props: object) => h(View, { ...props, testID: 'for-whom' }), useTogether: () => mockTogether.value };
});
jest.mock('@/ui', () => ({ useToast: () => ({ show: mockShow }) }));
const mockTogether = { value: true };

const trip = makeTrip({ id: 'lyon', memberIds: ['moi', 'lea'] });
const ctx = { tripId: 'lyon', trip, me: { id: 'moi' } } as unknown as TripContext;
let root: Root;
let keep: ReturnType<typeof useWishShare>;
const Probe = () => {
  const share = useWishShare(ctx);
  useEffect(() => void (keep = share));
  return share.sheet;
};
interface SheetProps {
  visible: boolean;
  onClose: () => void;
  onAnswer: (share: ShareSettings) => void;
}
const sheet = () => root.container.queryAll((node) => node.props.testID === 'for-whom')[0]!.props as unknown as SheetProps;
const said = () => mockShow.mock.calls.map(([message]) => message as string);
const mine = () => interestsOf(db.list('tripInterests'), 'lyon', 'moi');
const mount = () => act(async () => root.render(createElement(Probe)));

beforeEach(async () => {
  await db.reset();
  db.insert('trips', trip);
  session.set({ dismissedStepsByTrip: {} });
  mockShow.mockClear();
  mockTogether.value = true;
  await setMyThemes('lyon', ['art'], 'moi');
  root = createRoot();
  await mount();
});
afterEach(async () => act(async () => root.unmount()));

it('première envie : la question, à la place du message ; la deuxième dit qu’elle reste privée', async () => {
  await act(async () => keep.wished());
  expect(sheet().visible).toBe(true);
  expect(said()).toEqual([]);
  await act(async () => {
    sheet().onAnswer(PRIVATE);
    sheet().onClose();
  });
  expect(mine()?.visibility).toBe('private');
  await act(async () => keep.wished());
  expect(sheet().visible).toBe(false);
  expect(said()).toEqual(['Vos goûts et vos envies restent privés.', 'Dans vos envies, rien que pour vous']);
});

it('« Tout le gang » partage, et dit que le budget, lui, reste privé', async () => {
  await act(async () => setMyBudget('lyon', { minMinor: null, maxMinor: 30000 }, 'moi'));
  await act(async () => keep.wished());
  await act(async () => sheet().onAnswer(GROUP));
  expect(mine()).toMatchObject({ visibility: 'group' });
  expect(mine()?.budget ?? null).toBeNull();
  await act(async () => keep.wished());
  expect(said()).toEqual(['Le gang voit vos goûts et vos envies, pas votre budget.', 'Dans vos envies, partagées avec le gang']);
});

it('fermer sans répondre : rien n’est partagé, et la question ne revient pas', async () => {
  await act(async () => keep.wished());
  await act(async () => sheet().onClose());
  await act(async () => keep.wished(null));
  expect(sheet().visible).toBe(false);
  expect(mine()?.visibility).toBe('private');
  expect(said()).toEqual([]);
});

it('seul, déjà partagé, ou choix déjà fait dans « Mes goûts » : jamais de question', async () => {
  mockTogether.value = false;
  await mount();
  await act(async () => keep.wished());
  expect(said()).toEqual(['Dans vos envies']);
  mockTogether.value = true;
  await act(async () => setMyInterestsShare('lyon', GROUP, 'moi'));
  await mount();
  await act(async () => keep.wished('3 envies ajoutées'));
  await act(async () => keep.share(false));
  await act(async () => keep.wished(null));
  expect(sheet().visible).toBe(false);
  expect(mine()?.visibility).toBe('private');
  expect(said()).toEqual(['Dans vos envies', '3 envies ajoutées', 'Vos goûts et vos envies restent privés.']);
});
