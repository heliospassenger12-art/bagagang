import { nextTripStep, type NextStepInput } from './nextStep';

const base: NextStepInput = { status: 'upcoming', memberCount: 1, wishCount: 0, plannedCount: 0, expenseCount: 0, dismissed: [] };

describe('nextTripStep', () => {
  it('avant le voyage : inviter, puis une envie, puis organiser', () => {
    expect(nextTripStep(base)).toBe('invite');
    expect(nextTripStep({ ...base, memberCount: 3 })).toBe('wish');
    expect(nextTripStep({ ...base, memberCount: 3, wishCount: 2 })).toBe('organize');
    expect(nextTripStep({ ...base, memberCount: 3, wishCount: 2, plannedCount: 1 })).toBeNull();
  });

  it('une suggestion fermée laisse la place à la suivante, sans revenir', () => {
    expect(nextTripStep({ ...base, dismissed: ['invite'] })).toBe('wish');
    expect(nextTripStep({ ...base, dismissed: ['invite', 'wish'] })).toBeNull();
  });

  it('pendant le voyage : la première dépense, puis plus rien', () => {
    expect(nextTripStep({ ...base, status: 'ongoing' })).toBe('expense');
    expect(nextTripStep({ ...base, status: 'ongoing', expenseCount: 1 })).toBeNull();
  });

  it('après le voyage : les souvenirs', () => {
    expect(nextTripStep({ ...base, status: 'past' })).toBe('memories');
    expect(nextTripStep({ ...base, status: 'past', dismissed: ['memories'] })).toBeNull();
  });
});
