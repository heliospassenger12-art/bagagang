import { nextTripStep } from './nextStep';

describe('nextTripStep', () => {
  it('avant le voyage : rien, le fil guide', () => {
    expect(nextTripStep({ status: 'upcoming', expenseCount: 0, dismissed: [] })).toBeNull();
  });

  it('pendant : une dépense, tant qu’il n’y en a pas', () => {
    expect(nextTripStep({ status: 'ongoing', expenseCount: 0, dismissed: [] })).toBe('expense');
    expect(nextTripStep({ status: 'ongoing', expenseCount: 1, dismissed: [] })).toBeNull();
  });

  it('après : les souvenirs', () => {
    expect(nextTripStep({ status: 'past', expenseCount: 0, dismissed: [] })).toBe('memories');
  });

  it('une suggestion fermée ne revient pas', () => {
    expect(nextTripStep({ status: 'past', expenseCount: 0, dismissed: ['memories'] })).toBeNull();
  });
});
