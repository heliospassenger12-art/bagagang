/** La fin d'un lien d'invitation est lue une seule fois, au chargement de la page, puis effacée de l'adresse. */
jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const KEY = `${'A'.repeat(42)}Q`;
const page = globalThis as unknown as { location?: unknown; history?: unknown };

/** La page ouverte à cette adresse : le fichier se relit comme à un vrai chargement. */
function openAt(pathname: string, hash: string) {
  const replaceState = jest.fn();
  page.location = { pathname, hash, search: '' };
  page.history = { state: null, replaceState };
  let read!: typeof import('./inviteKey');
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- relu à chaque essai
    read = require('./inviteKey');
  });
  return { ...read, address: () => replaceState.mock.calls[0]?.[2] as string | undefined };
}

afterEach(() => {
  delete page.location;
  delete page.history;
});

it('entière : la clé sert pour CE code seulement, et quitte l’adresse', () => {
  const read = openAt('/bagagang/rejoindre/ABCD2345', `#k=${KEY}`);
  expect(read.capturedInviteKey('ABCD2345')).toBe(KEY);
  expect(read.capturedInviteKey('ZZZZ2345')).toBeNull();
  expect(read.capturedCutInvite('ABCD2345')).toBe(false);
  expect(read.address()).toBe('/bagagang/rejoindre/ABCD2345');
  read.forgetCapturedKey();
  expect(read.capturedInviteKey('ABCD2345')).toBeNull();
});

it('coupée : on le sait, et le morceau de clé quitte l’adresse aussi', () => {
  const read = openAt('/bagagang/rejoindre/ABCD2345', `#k=${KEY.slice(0, 30)}`);
  expect(read.capturedInviteKey('ABCD2345')).toBeNull();
  expect(read.capturedCutInvite('ABCD2345')).toBe(true);
  expect(read.address()).toBe('/bagagang/rejoindre/ABCD2345');
});

it('une autre page, avec son propre « # » : on n’y touche pas', () => {
  const read = openAt('/bagagang/trip/lyon', '#haut');
  expect(read.capturedCutInvite('ABCD2345')).toBe(false);
  expect(read.address()).toBeUndefined();
});
