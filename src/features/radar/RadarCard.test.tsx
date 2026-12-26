/** La fiche du radar : au repos, un train touché, à bord. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import type { Radar, RadarChoice } from './radar';
import { RadarCard } from './RadarCard';

// Composants d'interface réduits au strict nécessaire (les vrais animent avec Reanimated, absent ici).
type MockUiProps = { children?: ReactNode; testID?: string; title?: string; accessibilityLabel?: string; onPress?: () => void };
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText, View } = jest.requireActual('react-native');
  const touch = ({ children, title, accessibilityLabel = title, onPress, testID }: MockUiProps) =>
    h(View, { onPress, testID, accessibilityRole: 'button', accessibilityLabel }, title ? h(RNText, null, title) : children);
  return {
    useTheme: () => ({ spacing: { xs: 4, sm: 8, md: 12, lg: 16 }, radius: { lg: 16 }, colors: {} }),
    Icon: () => null,
    InfoButton: () => null,
    Text: ({ children, testID }: MockUiProps) => h(RNText, { testID }, children),
    Button: touch,
    IconButton: touch,
    PressableScale: touch,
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

const train: RadarChoice = {
  id: '6964-20261226',
  kind: 'train',
  track: [
    [2.37, 48.84, 0, 0],
    [4.86, 45.76, 0, 7_200_000],
  ],
  sky: null,
  facts: {
    title: 'TGV INOUI 6964',
    status: 'Prochain arrêt : Lyon Part Dieu, 12:04',
    line: { from: { name: 'Paris Gare de Lyon', time: '10:00' }, to: { name: 'Lyon Part Dieu', time: '12:04' }, share: 0.4, late: '+10 min' },
    spoken: 'TGV INOUI 6964, lu en entier',
    facts: [],
    note: 'Position calculée d’après les horaires de la SNCF',
  },
};
/** Un avion dont on ne connaît pas le trajet. */
const plane: RadarChoice = {
  id: '4d00dc',
  kind: 'plane',
  track: train.track,
  sky: null,
  facts: { title: 'Luxair · LGL3783', status: 'En montée à 2 370 m, 510 km/h', line: null, spoken: 'Luxair, lu en entier', facts: [{ icon: 'airplane-outline', label: 'Embraer E195-E2' }], note: 'Position vraie' },
};
const rest: Radar = {
  travellers: [],
  headline: '191 trains · touchez-en un',
  caption: null,
  legend: [
    { label: 'TGV', color: 'a' },
    { label: 'Régionaux', color: 'b', closer: true },
  ],
  infoTitle: 'Les trains en direct',
  info: [],
  chosen: null,
  choose: jest.fn(),
  now: 0,
};

const calls = { onCloser: jest.fn(), onBoard: jest.fn(), onLeave: jest.fn(), onLayout: jest.fn() };
async function show(radar: Partial<Radar>, aboard = false) {
  jest.clearAllMocks();
  await act(async () => {
    root.render(createElement(RadarCard, { radar: { ...rest, ...radar }, icon: 'train', color: 'a', aboard, sky: aboard ? { icon: 'rainy-outline', label: 'journey.sky.rain' } : null, ...calls }));
  });
}
const byTestId = (id: string) => root.container.queryAll((node) => node.props.testID === id);
function allText(): string {
  const walk = (node: TestInstance | string): string => (typeof node === 'string' ? node : node.children.map(walk).join(' '));
  return walk(root.container);
}
async function press(id: string) {
  const target = byTestId(id).find((node) => typeof node.props.onPress === 'function');
  if (!target) throw new Error(`bouton ${id} introuvable`);
  await act(async () => {
    target.props.onPress();
  });
}

describe('la fiche du radar', () => {
  it('au repos : combien de trains, leurs couleurs, et ceux qui attendent qu’on s’approche', async () => {
    await show({});
    expect(allText()).toContain('191 trains');
    expect(allText()).toContain('TGV');
    await press('radar-closer');
    expect(calls.onCloser).toHaveBeenCalledTimes(1);
    expect(byTestId('radar-board')).toHaveLength(0);
  });

  it('un train touché : d’où, vers où, le retard, et d’où vient sa position', async () => {
    await show({ chosen: train });
    for (const words of ['TGV INOUI 6964', 'Paris Gare de Lyon', 'Lyon Part Dieu', '+10 min', 'Position calculée']) expect(allText()).toContain(words);
    await press('radar-board');
    expect(calls.onBoard).toHaveBeenCalledTimes(1);
    await press('radar-close');
    expect(rest.choose).toHaveBeenCalledWith(null);
  });

  it('un avion au trajet inconnu : on le dit sans rien inventer, et l’on peut monter à bord', async () => {
    await show({ chosen: plane });
    for (const words of ['Luxair · LGL3783', 'En montée', 'Embraer E195-E2', 'Position vraie']) expect(allText()).toContain(words);
    expect(allText()).not.toContain('Paris');
    expect(root.container.queryAll((node) => node.props.accessibilityLabel === 'Luxair, lu en entier')).not.toHaveLength(0);
    expect(byTestId('radar-board')).not.toHaveLength(0);
  });

  it('un train que l’on ne sait pas placer : pas de « Monter à bord »', async () => {
    await show({ chosen: { ...train, track: null } });
    expect(byTestId('radar-board')).toHaveLength(0);
  });

  it('à bord : on ne peut que descendre, et l’on voit le temps qu’il fait dehors', async () => {
    await show({ chosen: train }, true);
    expect(byTestId('radar-close')).toHaveLength(0);
    expect(allText()).toContain('Pluie');
    await press('radar-leave');
    expect(calls.onLeave).toHaveBeenCalledTimes(1);
  });
});
