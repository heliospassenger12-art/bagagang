/**
 * Remboursements PayPal / Wero : qui règle son PayPal, qui peut préparer un paiement, et ce qui
 * est mis dans le lien. BagaGang ne fait qu'ouvrir PayPal : aucun argent ne passe par l'app.
 */
import { Linking } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { ServiceError } from './errors';
import { openPaypalPayment, paymentChoices, visiblePaypalMeOf } from './payments';
import { setUserPaypalMe, setUserPhone } from './users';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteAllFiles: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({ cancelAllReminders: jest.fn(async () => undefined) }));

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

let openURL: jest.SpyInstance;

beforeEach(() => {
  jest.restoreAllMocks();
  jest.resetAllMocks();
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true });
  for (const [id, simulated] of [['me', false], ['lea', true], ['ami', false], ['intrus', false]] as const) {
    db.insert('users', user(id, simulated));
  }
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: ['me', 'lea', 'ami'], baseCurrency: 'EUR' }));
  db.insert('trips', makeTrip({ id: 'trip-usd', memberIds: ['me', 'lea'], baseCurrency: 'USD' }));
  db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['intrus'], createdBy: 'intrus' }));
});

describe('setUserPaypalMe', () => {
  it('chacun règle le sien ; le lien collé est réduit à l’identifiant', async () => {
    expect((await setUserPaypalMe('me', 'https://www.paypal.me/Camille42/10', 'me')).paypalMe).toBe('Camille42');
    expect((await setUserPaypalMe('me', '  ', 'me')).paypalMe).toBeNull();
  });

  it('refuse un identifiant invalide sans rien changer', async () => {
    await setUserPaypalMe('me', 'camille', 'me');
    await expectError(setUserPaypalMe('me', 'camille durand', 'me'), 'invalid');
    expect(db.get('users', 'me')?.paypalMe).toBe('camille');
  });

  it('un compagnon renseigne celui d’un voyageur simulé, jamais celui d’une vraie personne', async () => {
    expect((await setUserPaypalMe('lea', 'lea', 'me')).paypalMe).toBe('lea');
    await expectError(setUserPaypalMe('ami', 'ami', 'me'), 'forbidden');
    await expectError(setUserPaypalMe('lea', 'pirate', 'intrus'), 'forbidden');
    expect(db.get('users', 'lea')?.paypalMe).toBe('lea');
  });
});

describe('visiblePaypalMeOf', () => {
  it('seuls les compagnons de voyage voient l’identifiant', async () => {
    await setUserPaypalMe('lea', 'lea', 'me');
    expect(visiblePaypalMeOf('lea', 'me')).toBe('lea');
    expect(visiblePaypalMeOf('lea', 'intrus')).toBeNull();
    expect(visiblePaypalMeOf('lea', null)).toBeNull();
  });
});

describe('paymentChoices et openPaypalPayment', () => {
  const transfer = { from: 'me', to: 'lea', amountMinor: 1250 };

  it('ouvre PayPal sur Léa avec 12,50 € — sans aucune donnée du payeur dans le lien', async () => {
    await setUserPaypalMe('lea', 'lea', 'me');
    expect(await openPaypalPayment('trip-1', transfer, 'me')).toBe('opened');
    expect(openURL).toHaveBeenCalledWith('https://paypal.me/lea/12.50EUR');
  });

  it('propose Wero en euros quand le numéro est connu, avec le montant à coller', async () => {
    await setUserPhone('lea', '06 11 22 33 44', 'me');
    expect(paymentChoices('trip-1', transfer, 'me')).toEqual({
      paypalUrl: null,
      wero: { phone: '+33611223344', amount: '12,50' },
      weroCurrency: true,
    });
  });

  it('pas de Wero hors euros', async () => {
    await setUserPhone('lea', '06 11 22 33 44', 'me');
    expect(paymentChoices('trip-usd', transfer, 'me').wero).toBeNull();
  });

  it('sans PayPal indiqué : `invalid`, et rien n’est ouvert', async () => {
    await expectError(openPaypalPayment('trip-1', transfer, 'me'), 'invalid');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('seul celui qui doit l’argent prépare le paiement', async () => {
    await setUserPaypalMe('lea', 'lea', 'me');
    await expectError(openPaypalPayment('trip-1', transfer, 'ami'), 'forbidden');
    await expectError(openPaypalPayment('trip-1', transfer, 'intrus'), 'forbidden');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('refuse un destinataire hors du voyage ou un montant douteux', () => {
    expect(() => paymentChoices('trip-1', { from: 'me', to: 'intrus', amountMinor: 100 }, 'me')).toThrow(ServiceError);
    expect(() => paymentChoices('trip-1', { from: 'me', to: 'lea', amountMinor: 0 }, 'me')).toThrow(ServiceError);
    expect(() => paymentChoices('trip-1', { from: 'me', to: 'me', amountMinor: 100 }, 'me')).toThrow(ServiceError);
  });

  it('PayPal injoignable : `unavailable`, sans planter', async () => {
    await setUserPaypalMe('lea', 'lea', 'me');
    openURL.mockRejectedValueOnce(new Error('no app'));
    expect(await openPaypalPayment('trip-1', transfer, 'me')).toBe('unavailable');
  });
});
