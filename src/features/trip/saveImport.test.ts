/** « Enregistrer ce logement » pendant un import : sorte, nom, adresse ; un échec est compté et n'arrête pas le reste. */
import { itemFromText, type PendingItem } from './importBookingModel';
import { saveImport } from './saveImport';

const mockImport = jest.fn(async (..._args: unknown[]) => ({ failed: 0, ticketIds: [], eventId: null }));
const mockSave = jest.fn(async (..._args: unknown[]) => undefined);
jest.mock('@/services/bookingImport', () => ({ importBooking: (...args: unknown[]) => mockImport(...args), placeImportedEvent: jest.fn() }));
jest.mock('@/services/savedStays', () => ({ saveStay: (...args: unknown[]) => mockSave(...args) }));

const stay = (extra: Partial<PendingItem> = {}): PendingItem => {
  const item = itemFromText('a', '', '2027-01-10');
  return { ...item, booking: { ...item.booking, kind: 'lodging', name: 'Camping des Pins', provider: '', address: 'Carnac', startDate: '2027-06-12', endDate: '2027-06-19', amountMinor: 40000 }, ...extra };
};
const save = (...items: PendingItem[]) => saveImport('t', { items }, 'EUR', 'me');

beforeEach(() => {
  mockImport.mockClear();
  mockSave.mockReset();
  mockSave.mockResolvedValue(undefined);
});

it('demandé : gardé sans dates ni prix ; sans demande, rien n’est gardé', async () => {
  await save(stay());
  expect(mockSave).not.toHaveBeenCalled();
  await save(stay({ keepStay: true }));
  expect(mockSave.mock.calls).toEqual([['me', { who: 'rental', kind: 'campsite', name: 'Camping des Pins', address: 'Carnac' }, 'me']]);
});

it('corrigé en autre chose qu’un logement : rien à garder', async () => {
  const item = stay({ keepStay: true });
  await save({ ...item, booking: { ...item.booking, kind: 'activity' } });
  expect(mockSave).not.toHaveBeenCalled();
});

it('pas gardé : la réservation est ajoutée quand même, et l’échec est dit', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  mockSave.mockRejectedValue(new Error('plein'));
  expect((await save(stay({ keepStay: true }))).failed).toBe(1);
  expect(mockImport).toHaveBeenCalledTimes(1);
});
