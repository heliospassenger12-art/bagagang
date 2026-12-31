/** Mon budget est à moi : le gang ne le voit que si je le montre, et on ne me le propose que si cela a un sens. */
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { db } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { GROUP } from '@/domain/permissions';
import { makeTrip } from '@/domain/testing';
import { setMyBudget, setMyInterestsShare, setMyThemes, shareMyBudget } from '@/services/discover';

import { useTripBudget, type TripBudgetView } from './useTripBudget';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const trip = makeTrip({ id: 'lyon', memberIds: ['moi', 'lea'] });
let root: Root;
const seen: Record<string, TripBudgetView> = {};
const Probe = ({ id }: { id: string }) => {
  const view = useTripBudget({ tripId: 'lyon', trip, me: { id } } as unknown as TripContext);
  useEffect(() => void (seen[id] = view));
  return null;
};
const show = () => act(async () => root.render(createElement('view', null, createElement(Probe, { id: 'moi' }), createElement(Probe, { id: 'lea' }))));

beforeEach(async () => {
  await db.reset();
  db.insert('trips', trip);
  root = createRoot();
});
afterEach(async () => act(async () => root.unmount()));

it('réglé, puis envies partagées : je le vois, Léa non ; « Montrer au gang » se propose alors seulement', async () => {
  await setMyThemes('lyon', ['art'], 'moi');
  await setMyBudget('lyon', { minMinor: 10000, maxMinor: 30000 }, 'moi');
  await show();
  expect(seen.moi).toMatchObject({ mine: { minMinor: 10000, maxMinor: 30000 }, shown: false, canShow: false });
  await act(async () => void (await setMyInterestsShare('lyon', GROUP, 'moi')));
  expect(seen.moi).toMatchObject({ mine: { maxMinor: 30000 }, shown: false, canShow: true });
  expect(seen.lea).toMatchObject({ mine: null, team: null, group: { contributors: [] } });
});

it('montré, puis repris : Léa le voit, puis ne le voit plus ; il reste réglé chez moi', async () => {
  await setMyThemes('lyon', ['art'], 'moi');
  await setMyBudget('lyon', { minMinor: null, maxMinor: 30000 }, 'moi');
  await setMyInterestsShare('lyon', GROUP, 'moi');
  await show();
  await act(async () => shareMyBudget('lyon', true, 'moi'));
  expect(seen.moi.shown).toBe(true);
  expect(seen.lea).toMatchObject({ shown: false, group: { contributors: ['moi'], commonMaxMinor: 30000 } });
  await act(async () => shareMyBudget('lyon', false, 'moi'));
  expect(seen.moi).toMatchObject({ shown: false, canShow: true, mine: { maxMinor: 30000 } });
  expect(seen.lea.group.contributors).toEqual([]);
});
