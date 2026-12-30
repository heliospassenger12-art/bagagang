import { computeBalances, simplifyDebts } from './balances';
import { accountGuests, citedPeople, givePerson, guestAsUser, guestsCitedBy } from './expensePeople';
import { makeExpense, makeTrip } from './testing';
import { AVATAR_COLORS } from './users';

const PAUL = { id: 'guest-paul', name: 'Paul' };
const NINA = { id: 'guest-nina', name: 'Nina' };
const trip = makeTrip({ memberIds: ['me', 'lea'], plannedGuests: [PAUL, NINA] });
const NAMES = ['Moi', 'Léa'];

describe('amis sans l’app dans les comptes', () => {
  it('un ami sans l’app peut avoir payé et avoir une part : les comptes tombent juste', () => {
    const expenses = [
      makeExpense(PAUL.id, 6000, { me: 2000, lea: 2000, [PAUL.id]: 2000 }),
      makeExpense('me', 3000, { me: 1000, lea: 1000, [PAUL.id]: 1000 }),
    ];
    const balances = computeBalances(expenses, trip.memberIds, 'EUR');
    expect(balances).toEqual({ me: 0, lea: -3000, [PAUL.id]: 3000 });
    expect(simplifyDebts(balances)).toEqual([{ from: 'lea', to: PAUL.id, amountMinor: 3000 }]);
  });

  it('propose les personnes prévues du voyage', () => {
    expect(accountGuests(trip, [], NAMES)).toEqual({ choices: [PAUL, NINA], known: [PAUL, NINA] });
    expect(accountGuests(makeTrip(), [], NAMES)).toEqual({ choices: [], known: [] });
  });

  it('ne compte pas deux fois quelqu’un qui a rejoint sans dire « C’est moi », sauf si une dépense le cite', () => {
    const names = [...NAMES, ' paul '];
    expect(accountGuests(trip, [], names).choices).toEqual([NINA]);
    const cited = [makeExpense('me', 1000, { [PAUL.id]: 1000 })];
    expect(accountGuests(trip, cited, names).choices).toEqual([PAUL, NINA]);
  });

  it('garde le prénom de quelqu’un qui a quitté la liste, tant qu’une dépense le cite', () => {
    const alone = makeTrip({ memberIds: ['me', 'lea'] });
    const old = makeExpense('me', 1000, { me: 500, [PAUL.id]: 500 }, { guests: [PAUL] });
    expect(accountGuests(alone, [old], NAMES)).toEqual({ choices: [], known: [PAUL] });
    // Il a rejoint le voyage et ses parts sont passées à son compte : plus personne ne le cite.
    const given = makeExpense('me', 1000, { me: 500, paul: 500 }, { guests: [PAUL] });
    expect(accountGuests(alone, [given], NAMES).known).toEqual([]);
  });

  it('une dépense perso ne cite personne', () => {
    const secret = makeExpense('me', 1000, { [PAUL.id]: 1000 }, { visibility: 'private' });
    expect(citedPeople([secret]).size).toBe(0);
  });

  it('retient les seuls prénoms cités par la dépense', () => {
    const expense = makeExpense(PAUL.id, 1000, { me: 1000 });
    expect(guestsCitedBy(expense, [PAUL, NINA])).toEqual([PAUL]);
    expect(guestsCitedBy(makeExpense('me', 1000, { me: 1000 }), [PAUL, NINA])).toEqual([]);
  });

  it('a un avatar de couleur stable, quel que soit l’ordre de la liste', () => {
    const user = guestAsUser(PAUL);
    expect(user).toMatchObject({ id: PAUL.id, name: 'Paul', isSimulated: false });
    expect(AVATAR_COLORS).toContain(user.color);
    expect(guestAsUser({ ...PAUL }).color).toBe(user.color);
  });
});

describe('givePerson : la personne sans l’app a rejoint le voyage', () => {
  it('ses paiements et ses parts passent à son compte, au centime près', () => {
    const expense = makeExpense(PAUL.id, 1000, { me: 333, lea: 333, [PAUL.id]: 334 }, { splitMode: 'equal', guests: [PAUL] });
    const given = givePerson(expense, PAUL.id, 'paul');
    expect(given).toEqual({
      paidBy: 'paul',
      splitMode: 'equal',
      shares: [
        { userId: 'me', amountMinor: 333, weight: 1 },
        { userId: 'lea', amountMinor: 333, weight: 1 },
        { userId: 'paul', amountMinor: 334, weight: 1 },
      ],
      guests: [],
    });
    const before = computeBalances([expense], ['me', 'lea'], 'EUR');
    const after = computeBalances([{ ...expense, ...given }], ['me', 'lea', 'paul'], 'EUR');
    expect(after.paul).toBe(before[PAUL.id]);
    expect(after.me).toBe(before.me);
  });

  it('réunit les deux parts d’une même personne', () => {
    const equal = makeExpense('me', 900, { me: 300, paul: 300, [PAUL.id]: 300 }, { splitMode: 'equal' });
    const given = givePerson(equal, PAUL.id, 'paul');
    expect(given?.shares).toEqual([
      { userId: 'me', amountMinor: 300, weight: 1 },
      { userId: 'paul', amountMinor: 600, weight: 2 },
    ]);
    // Rouverte « à parts égales », la dépense redonnerait moitié-moitié : elle passe en montants.
    expect(given?.splitMode).toBe('amounts');
    expect(givePerson({ ...equal, splitMode: 'shares' }, PAUL.id, 'paul')?.splitMode).toBe('shares');
  });

  it('ne touche pas une dépense qui ne cite pas la personne', () => {
    expect(givePerson(makeExpense('me', 900, { me: 900 }), PAUL.id, 'paul')).toBeNull();
    expect(givePerson(makeExpense('me', 900, { me: 900 }), 'me', 'me')).toBeNull();
  });
});
