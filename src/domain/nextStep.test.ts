import { neverOrganized, nextTripStep, type NextStepInput } from './nextStep';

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

  it('après : l’argent dû passe avant les souvenirs, qui reviennent une fois la carte rangée', () => {
    expect(step({ owing: true, photoCount: 3 })).toBe('settle');
    expect(step({ owing: true, photoCount: 3, dismissed: ['settle'] })).toBe('book');
    expect(step({ owing: true, status: 'ongoing', expenseCount: 2 })).toBeNull();
  });

  it('après, pour l’invité sans photo : « À votre tour ? » ; avec des photos, son livre d’abord', () => {
    expect(step({ guest: true })).toBe('own');
    expect(step({ guest: true, photoCount: 2 })).toBe('book');
    expect(step({ guest: true, status: 'upcoming' })).toBeNull();
    expect(step({ guest: true, status: 'ongoing', expenseCount: 1 })).toBeNull();
  });

  it('une suggestion fermée ne revient pas, et aucune autre ne la remplace', () => {
    expect(step({ dismissed: ['memories'] })).toBeNull();
    expect(step({ dismissed: ['memories'], photoCount: 4 })).toBeNull();
    expect(step({ dismissed: ['book'] })).toBeNull();
    expect(step({ dismissed: ['own'], guest: true, photoCount: 1 })).toBeNull();
    expect(step({ status: 'ongoing', dismissed: ['expense'] })).toBeNull();
  });
});

describe('neverOrganized', () => {
  const example = 'Week-end à Rome';

  it('vrai pour un invité, même s’il a ouvert l’exemple', () => {
    expect(neverOrganized([], 'moi', example)).toBe(true);
    expect(neverOrganized([{ name: 'Annecy', createdBy: 'ami' }, { name: example, createdBy: 'moi' }], 'moi', example)).toBe(true);
  });

  it('faux dès qu’on a créé un voyage', () => {
    expect(neverOrganized([{ name: 'Annecy', createdBy: 'moi' }], 'moi', example)).toBe(false);
  });
});
