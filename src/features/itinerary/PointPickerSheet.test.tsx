/**
 * « Placer sur la carte » hors ligne : la carte s'ouvre quand même, mais une note prévient que le
 * fond peut manquer et propose la position GPS et la saisie de coordonnées (qui marchent sans réseau).
 * La vraie carte (react-native-maps) est remplacée par un cadre vide ; la feuille affiche son contenu.
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import type { PointPickerMapProps } from './mapTypes';
import { PointPickerSheet, type PointPickerSheetProps } from './PointPickerSheet';

let mockHasMap = true;
/** Ce que la feuille donne à la carte : l'épingle, la zone, et ce qui se passe quand on la touche. */
const mockMap = jest.fn();
jest.mock('./PointPickerMap', () => ({
  get POINT_PICKER_MAP() {
    return mockHasMap;
  },
  MAP_FIRST: false,
  PointPickerMap: (map: unknown) => {
    mockMap(map);
    return null;
  },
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
  mockMap.mockClear();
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

const map = (): PointPickerMapProps => mockMap.mock.lastCall![0] as PointPickerMapProps;
const touchMap = (latitude: number, longitude: number) => act(async () => map().onChange({ latitude, longitude }));

describe('l’adresse cherchée depuis le site', () => {
  const HOME = { latitude: 45.901, longitude: 6.142 };
  const written = '24 quai Eustache Chappuis, code 4512B, Annecy';
  const sent = '24 quai Eustache Chappuis, Annecy';
  const found = { point: HOME, label: '24 Quai Eustache Chappuis 74000 Annecy', exact: true };
  const address = (answer: NonNullable<PointPickerSheetProps['address']>['answer'], onSearch = jest.fn()) => ({ sent, answer, onSearch });

  it('rien n’est demandé : un bouton, et la phrase qui dit où l’adresse irait', async () => {
    const onSearch = jest.fn();
    await show(props({ placeText: written, address: address(null, onSearch) }));
    expect(allText()).toContain('L’adresse sera envoyée au service d’adresses de l’État, à personne d’autre.');
    expect(allText()).toContain('jamais l’adresse ni le point choisi');
    expect(onSearch).not.toHaveBeenCalled();
    await press('point-picker-search');
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('sans adresse à chercher (téléphone, étranger) : ni bouton ni phrase', async () => {
    await show(props({ placeText: 'Chez Malik' }));
    expect(byTestId('point-picker-search')).toHaveLength(0);
    expect(allText()).not.toContain('service d’adresses');
  });

  it('pendant la recherche, l’écran montre ce qui est parti : jamais le code de la porte', async () => {
    await show(props({ placeText: written, address: address('searching') }));
    expect(allText()).toContain(`Recherche de « ${sent} »`);
    expect(allText()).not.toContain('4512B');
    expect(allText()).toContain('L’adresse est allée au service d’adresses de l’État');
  });

  it('trouvée : l’épingle est posée, la carte y va, un toucher suffit pour valider', async () => {
    const onConfirm = jest.fn();
    await show(props({ placeText: written, address: address(found), onConfirm }));
    expect(map()).toMatchObject({ value: HOME, about: found.label });
    expect(map().initialRegion).toMatchObject(HOME);
    expect(allText()).toContain('Trouvé : 24 Quai Eustache Chappuis 74000 Annecy');
    await press('point-picker-confirm');
    expect(onConfirm).toHaveBeenCalledWith(HOME, 'address');
  });

  it('seulement la rue : on demande de toucher l’endroit exact', async () => {
    const onConfirm = jest.fn();
    await show(props({ placeText: written, address: address({ ...found, exact: false }), onConfirm }));
    expect(allText()).toContain('Touchez l’endroit exact.');
    await touchMap(45.9015, 6.1425);
    await press('point-picker-confirm');
    expect(onConfirm).toHaveBeenCalledWith({ latitude: 45.9015, longitude: 6.1425 }, 'map');
  });

  it('une épingle posée avant la réponse n’est pas déplacée', async () => {
    const onConfirm = jest.fn();
    await show(props({ placeText: written, address: address('searching'), onConfirm }));
    await touchMap(45.9, 6.1);
    await show(props({ placeText: written, address: address(found), onConfirm }));
    expect(map().value).toEqual({ latitude: 45.9, longitude: 6.1 });
    expect(map().about).toBeUndefined();
    await press('point-picker-confirm');
    expect(onConfirm).toHaveBeenCalledWith({ latitude: 45.9, longitude: 6.1 }, 'map');
  });

  it('introuvable, ou service muet : on le dit et la carte reste utilisable', async () => {
    await show(props({ placeText: written, address: address('none') }));
    expect(allText()).toContain(`« ${sent} » reste introuvable.`);
    await show(props({ placeText: written, address: address('down') }));
    expect(allText()).toContain('Le service d’adresses ne répond pas.');
    expect(map().value).toBeNull();
  });
});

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

  it('sans carte du tout : saisie de coordonnées, sans note hors ligne', async () => {
    mockHasMap = false;
    const onTypeInstead = jest.fn();
    await show(props({ offline: true, onTypeInstead, onUseMyPosition: jest.fn() }));
    expect(byTestId('point-picker-offline-note')).toHaveLength(0);
    expect(byTestId('point-picker-confirm')).toHaveLength(0);
    await press('point-picker-type-instead');
    expect(onTypeInstead).toHaveBeenCalledTimes(1);
  });
});
