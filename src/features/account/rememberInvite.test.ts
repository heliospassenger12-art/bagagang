/** Un lien d'invitation, de l'adresse ouverte jusqu'à la connexion : gardé s'il est entier, dit tout de suite s'il est abîmé. */
import { syncState } from '@/data/syncState';
import { writeInviteCard } from '@/domain/inviteCard';

import { isBrokenInvite, joinHref, rememberInvite } from './rememberInvite';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = `${'A'.repeat(42)}Q`;
const CODE = 'ABCD2345';
const CARD = writeInviteCard('Camille', { name: 'Lyon', destination: 'Lyon, France', startDate: '2027-01-15', endDate: '2027-01-17' });
const WHOLE = `https://exemple.fr/rejoindre/${CODE}#i=${CARD}&k=${KEY}`;

beforeEach(() => syncState.set({ pendingInviteCode: null, pendingInviteKey: null, pendingInviteCard: null }));

it('entier : le code, la clé et l’annonce sont gardés', () => {
  expect(rememberInvite(WHOLE)).toBe(true);
  expect(syncState.get()).toMatchObject({ pendingInviteCode: CODE, pendingInviteKey: KEY, pendingInviteCard: { from: 'Camille' } });
  expect(joinHref(CODE)).toEqual({ pathname: '/join', params: { code: CODE } });
});

it('coupé dans la clé, dans l’annonce ou dans le code : rien n’est gardé, et on le sait', () => {
  for (const link of [WHOLE.slice(0, -1), WHOLE.slice(0, -44), WHOLE.slice(0, WHOLE.indexOf('&k=')), WHOLE.slice(0, WHOLE.indexOf('#') + 9), 'https://exemple.fr/rejoindre/ABCD23']) {
    expect(isBrokenInvite(link)).toBe(true);
    expect(rememberInvite(link)).toBe(false);
  }
  expect(syncState.get().pendingInviteCode).toBeNull();
  expect(joinHref(null)).toEqual({ pathname: '/join', params: { broken: '1' } });
});

it('déjà reçu entier : une copie coupée ne fait rien perdre', () => {
  rememberInvite(WHOLE);
  expect(rememberInvite(WHOLE.slice(0, -3))).toBe(true);
  expect(syncState.get()).toMatchObject({ pendingInviteKey: KEY, pendingInviteCard: { from: 'Camille' } });
});

it('un code seul, ou un lien sans fin : un voyage en clair, on le garde', () => {
  expect(rememberInvite('abcd-2345')).toBe(true);
  expect(rememberInvite(`https://exemple.fr/rejoindre/${CODE}`)).toBe(true);
  expect(syncState.get()).toMatchObject({ pendingInviteCode: CODE, pendingInviteKey: null, pendingInviteCard: null });
});
