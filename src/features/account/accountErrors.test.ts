import { authError } from '@/services/account';

import { loginErrorMessage } from './accountErrors';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

it('une panne de notre côté n’accuse jamais l’adresse ni le code', () => {
  const down = authError({ status: 500, message: 'Error sending confirmation email' });
  expect(loginErrorMessage(down, 'email')).toContain('pas de votre adresse');
  expect(loginErrorMessage(down, 'code')).not.toContain('incorrect');
});

it('adresse refusée, code faux, trop d’essais : chacun son message', () => {
  expect(loginErrorMessage(authError({ status: 400, message: 'invalid' }), 'email')).toBe('Vérifiez l’adresse e-mail.');
  expect(loginErrorMessage(authError({ status: 403, message: 'expired' }), 'code')).toBe('Code incorrect ou expiré.');
  expect(loginErrorMessage(authError({ status: 429 }), 'email')).toContain('Trop d’essais');
});
