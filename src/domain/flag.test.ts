import { flagOf } from './flag';

it('donne le drapeau d’un code pays, rien pour autre chose', () => {
  expect(flagOf('FR')).toBe('🇫🇷');
  expect(flagOf('fr')).toBeUndefined();
  expect(flagOf('FR-75')).toBeUndefined();
});
