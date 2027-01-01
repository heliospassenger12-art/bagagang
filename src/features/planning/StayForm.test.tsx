/** « Où dormez-vous ? » : l'import toujours là, « Chercher une location » côté location seulement, un logement gardé revient d'un toucher. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { TripContext } from '@/data/hooks';
import type { SavedStay } from '@/domain/savedStays';

import { StayForm } from './StayForm';

const mockCreate = jest.fn(async (..._args: unknown[]) => ({ id: 'e1' }));
const mockRental = jest.fn();
const mockSave = jest.fn(async (..._args: unknown[]) => undefined);
let mockSaved: SavedStay[] = [];
let mockProgram: object[] = [];
let mockRoad = false;
let mockNeedsAccess = false;

jest.mock('expo-router', () => ({ router: { replace: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/ui/brand', () => jest.requireActual('@/ui/brand'));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  const pass = (props: object) => h(View, props);
  return {
    Card: pass, DateField: pass, Divider: pass, Icon: pass, SwitchRow: pass, TextField: pass, StickerTop: pass,
    Screen: ({ footer, children }: { footer: ReactNode; children: ReactNode }) => h(View, null, children, footer),
    Text: ({ children, testID }: { children?: ReactNode; testID?: string }) => h(Text, { testID }, children),
    memoryColors: { memories: {} },
    confirm: jest.fn(async () => true),
    useTheme: () => ({ spacing: {} }),
    useToast: () => ({ show: jest.fn() }),
  };
});
jest.mock('@/features/common/useDraft', () => ({ savedDraft: () => null, useDraft: () => undefined }));
jest.mock('./StayTiles', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const named = (testID: string) => (props: object) => h(View, { ...props, testID });
  return { StayWhoTiles: named('who'), StayKindTiles: named('kinds'), SavedStays: named('saved') };
});
jest.mock('@/features/partners', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { SearchSites: (props: object) => h(View, { ...props, testID: 'search' }) };
});
jest.mock('@/features/trip', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    ImportCall: (props: object) => h(View, { ...props, testID: 'import' }),
    ImportBookingSheet: (props: object) => h(View, { ...props, testID: 'import-sheet' }),
    saveImport: jest.fn(),
    useNextPrepStep: () => jest.fn(),
    usePrepReturn: () => null,
  };
});
jest.mock('@/features/common/SaveFor', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { SaveFor: (props: object) => h(View, props), useTogether: () => false };
});
jest.mock('@/features/common/useUnsavedGuard', () => ({ leaveUnsaved: jest.fn(), useUnsavedGuard: () => ({ saving: false, setSaving: jest.fn() }) }));
jest.mock('@/services/bookingImport', () => ({ placeImportedEvent: jest.fn() }));
jest.mock('@/services/companions', () => ({ useNeedsAccess: () => mockNeedsAccess }));
jest.mock('@/services/haptics', () => ({ haptics: { success: jest.fn() } }));
jest.mock('@/services/planning', () => ({ createPlanEvent: (...args: unknown[]) => mockCreate(...args) }));
jest.mock('@/services/rentalStays', () => ({ markRentalStay: (...args: unknown[]) => mockRental(...args) }));
jest.mock('@/services/savedStays', () => ({ removeStay: jest.fn(), saveStay: (...args: unknown[]) => mockSave(...args), useSavedStays: () => mockSaved }));
jest.mock('./useMyProgram', () => ({ useMyProgram: () => mockProgram }));
jest.mock('./PlanEventForm', () => ({ morningAfter: (date: Date) => new Date(date.getTime() + 20 * 3600_000) }));
jest.mock('./planDisplay', () => ({ goBackOr: jest.fn(), planEventPath: () => '/x' }));

const ctx = () =>
  ({
    tripId: 't',
    me: { id: 'me' },
    trip: { id: 't', destination: mockRoad ? 'Lyon (2) → Nice (2)' : 'Brest', startDate: '2027-05-10', endDate: '2027-05-14', timezone: 'Europe/Paris', baseCurrency: 'EUR', oneWay: false },
  }) as unknown as TripContext;

let root: Root;
const find = (id: string) => root.container.queryAll((node) => node.props.testID === id)[0]?.props;
const open = () => act(async () => root.render(createElement(StayForm, { ctx: ctx() })));
const save = () => act(async () => find('stay-submit')!.onSave());

beforeEach(() => {
  root = createRoot();
  mockSaved = [];
  mockProgram = [];
  mockRoad = false;
  mockCreate.mockClear();
  mockSave.mockClear();
  mockRental.mockClear();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

it('« Chercher une location » : seulement quand « Location » est choisi ; l’import, lui, est toujours là', async () => {
  await open();
  expect(find('search')).toBeUndefined();
  expect(find('import')).toBeDefined();
  await act(async () => find('who')!.onChange('rental'));
  expect(find('search')).toMatchObject({ step: 'lodging', rental: true });
  expect(find('import')).toBeDefined();
  await act(async () => find('who')!.onChange('own'));
  expect(find('search')).toBeUndefined();
});

it('en location avec une personne à mobilité réduite : quoi demander avant de réserver', async () => {
  mockNeedsAccess = true;
  await open();
  expect(find('stay-access-hint')).toBeUndefined();
  await act(async () => find('who')!.onChange('rental'));
  expect(find('stay-access-hint')).toBeDefined();
  mockNeedsAccess = false;
});

it('le bouton jaune ouvre l’import', async () => {
  await open();
  await act(async () => find('import')!.onPress());
  expect(find('import-sheet')!.visible).toBe(true);
});

it('chez soi : aucune date demandée, aucun rappel ; en location, les rappels conseillés', async () => {
  await open();
  expect(find('stay-start')).toBeUndefined();
  await act(async () => find('stay-address')!.onChangeText('3 rue des Lilas'));
  await save();
  expect(mockCreate.mock.calls[0]![1]).toMatchObject({ type: 'lodging', title: 'Chez moi, chez des proches', location: '3 rue des Lilas', reminders: [] });
  // Chez des proches : jamais marqué, son adresse ne pourra pas partir à l'étranger.
  expect(mockRental).not.toHaveBeenCalled();
  await act(async () => find('who')!.onChange('rental'));
  await save();
  expect(mockRental.mock.calls).toEqual([['e1', 'me']]);
  expect(mockCreate.mock.calls[1]![1]).not.toHaveProperty('reminders');
  expect(mockSave).not.toHaveBeenCalled();
});

it('road trip : arrivée et départ, sans heure chez soi, avec l’heure en location', async () => {
  mockRoad = true;
  await open();
  expect(find('stay-start')).toMatchObject({ mode: 'date' });
  await act(async () => find('who')!.onChange('rental'));
  expect(find('stay-end')).toMatchObject({ mode: 'datetime' });
});

it('« Enregistrer ce logement » : sorte, nom, adresse, jamais les dates ; sans nom ni adresse, le bouton le dit', async () => {
  await open();
  await act(async () => find('stay-keep')!.onValueChange(true));
  await save();
  expect(mockCreate).not.toHaveBeenCalled();
  expect(find('stay-error')!.children).toContain('Donnez une adresse ou un nom');
  await act(async () => find('stay-name')!.onChangeText('Chez mamie'));
  await act(async () => find('stay-address')!.onChangeText('Quimper'));
  await save();
  expect(mockCreate.mock.calls[0]![1]).toMatchObject({ title: 'Chez mamie', location: 'Quimper' });
  expect(mockSave).toHaveBeenCalledWith('me', { who: 'own', kind: 'home', name: 'Chez mamie', address: 'Quimper' }, 'me');
});

it('un logement gardé : un toucher remplit tout, et rien ne propose de le garder deux fois', async () => {
  const gite: SavedStay = { id: 'g', who: 'rental', kind: 'campsite', name: 'Camping des Pins', address: 'Carnac' };
  mockSaved = [gite];
  await open();
  await act(async () => find('saved')!.onPick(gite));
  expect(find('who')!.value).toBe('rental');
  expect(find('kinds')!.value).toBe('campsite');
  expect(find('stay-address')!.value).toBe('Carnac');
  expect(find('saved')!.chosenId).toBe('g');
  expect(find('stay-keep')).toBeUndefined();
  await save();
  expect(mockCreate.mock.calls[0]![1]).toMatchObject({ title: 'Camping des Pins', location: 'Carnac' });
  expect(mockSave).not.toHaveBeenCalled();
});
