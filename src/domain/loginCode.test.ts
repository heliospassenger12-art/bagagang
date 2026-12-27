import { LOGIN_CODE_TTL_MS, loginCodeTimeLeft } from './loginCode';

const at = '2027-01-10T10:00:00.000Z';
const asked = Date.parse(at);

it('le code est attendu dix minutes, pas plus', () => {
  expect(loginCodeTimeLeft({ at }, asked)).toBe(LOGIN_CODE_TTL_MS);
  expect(loginCodeTimeLeft({ at }, asked + 9 * 60_000)).toBe(60_000);
  expect(loginCodeTimeLeft({ at }, asked + LOGIN_CODE_TTL_MS)).toBe(0);
});

it('rien demandé, heure illisible ou à venir : rien n’est attendu', () => {
  expect(loginCodeTimeLeft(null, asked)).toBe(0);
  expect(loginCodeTimeLeft({ at: 'hier' }, asked)).toBe(0);
  expect(loginCodeTimeLeft({ at }, asked - 1)).toBe(0);
});
