import { nextTripStep, type NextStepInput } from './nextStep';

const step = (input: Partial<NextStepInput>) => nextTripStep({ status: 'past', expenseCount: 0, photoCount: 0, dismissed: [], ...input });

describe('nextTripStep', () => {
  it('avant le voyage : rien, le fil guide', () => {
    expect(step({ status: 'upcoming' })).toBeNull();
  });

  it('pendant : une dépense, tant qu’il n’y en a pas', () => {
    expect(step({ status: 'ongoing', photoCount: 3 })).toBe('expense');
    expect(step({ status: 'ongoing', expenseCount: 1 })).toBeNull();
  });

  it('après : le livre dès qu’il y a une photo, sinon les photos à ajouter', () => {
    expect(step({ photoCount: 1 })).toBe('book');
    expect(step({})).toBe('memories');
  });

  it('une suggestion fermée ne revient pas, et aucune autre ne la remplace', () => {
    expect(step({ dismissed: ['memories'] })).toBeNull();
    expect(step({ dismissed: ['memories'], photoCount: 4 })).toBeNull();
    expect(step({ dismissed: ['book'] })).toBeNull();
    expect(step({ status: 'ongoing', dismissed: ['expense'] })).toBeNull();
  });
});
