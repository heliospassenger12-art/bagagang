import { shifted } from './shiftProgram';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./planning', () => ({ updatePlanEvent: jest.fn() }));
jest.mock('./stepVoices', () => ({ carriesVoices: () => true, movePlanEvent: jest.fn() }));

describe('décaler le programme', () => {
  it('garde l’heure du lieu, même au passage à l’heure d’été', () => {
    // 20 mars 10:00 à Rome (UTC+1) → 30 mars 10:00 (UTC+2).
    expect(shifted('2027-03-20T09:00:00.000Z', 'Europe/Rome', 10)).toBe('2027-03-30T08:00:00.000Z');
    expect(shifted('2027-03-30T08:00:00.000Z', 'Europe/Rome', -10)).toBe('2027-03-20T09:00:00.000Z');
  });
});
