import type { Expense } from '@/domain/types';

import {
  balanceBarPercent,
  balanceKind,
  currencyPatch,
  draftFromExpense,
  evaluateDraft,
  groupExpensesByDay,
  inputFromExpense,
  minorToInput,
  newDraft,
  parseRateInput,
  rateToInput,
  settlementReceiver,
  spreadRemainder,
  type ExpenseDraft,
} from './expenseModel';

const MEMBERS = ['a', 'b', 'c'];

function draft(changes: Partial<ExpenseDraft> = {}): ExpenseDraft {
  return {
    ...newDraft({ baseCurrency: 'EUR', memberIds: MEMBERS, meId: 'a', today: '2026-12-13' }),
    title: 'Dîner',
    amountText: '30',
    ...changes,
  };
}

function expense(changes: Partial<Expense> = {}): Expense {
  return {
    id: 'e1',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    tripId: 't1',
    kind: 'expense',
    title: 'Dîner',
    amountMinor: 3000,
    currency: 'EUR',
    rateToBase: 1,
    paidBy: 'a',
    splitMode: 'equal',
    shares: MEMBERS.map((userId) => ({ userId, amountMinor: 1000, weight: 1 })),
    category: 'food',
    date: '2026-12-10',
    note: '',
    ownerId: 'a',
    visibility: 'group',
    sharedWith: [],
    ...changes,
  };
}

describe('saisie du taux et des montants', () => {
  it('lit un taux avec une virgule ou un point', () => {
    expect(parseRateInput('0,92')).toBe(0.92);
    expect(parseRateInput(' 1.17 ')).toBe(1.17);
  });

  it('refuse un taux vide, nul ou illisible', () => {
    expect(parseRateInput('')).toBeNull();
    expect(parseRateInput('0')).toBeNull();
    expect(parseRateInput('abc')).toBeNull();
    expect(parseRateInput('-1')).toBeNull();
  });

  it('écrit un taux à la française, sans notation scientifique', () => {
    expect(rateToInput(0.92)).toBe('0,92');
    expect(rateToInput(1)).toBe('1');
    expect(rateToInput(0.0000005)).toBe('0,0000005');
  });

  it('remet un montant en texte de champ selon les décimales de la devise', () => {
    expect(minorToInput(1250, 'EUR')).toBe('12,50');
    expect(minorToInput(5, 'EUR')).toBe('0,05');
    expect(minorToInput(1200, 'JPY')).toBe('1200');
  });
});

describe('evaluateDraft', () => {
  it('répartit à parts égales entre les personnes cochées', () => {
    const result = evaluateDraft(draft({ amountText: '10', included: ['a', 'b', 'c'] }), 'EUR', MEMBERS);
    expect(result.shareByUser).toEqual({ a: 334, b: 333, c: 333 });
    expect(result.input?.shares).toHaveLength(3);
    expect(result.input?.isPrivate).toBe(false);
  });

  it('garde l’ordre du voyage et ignore les personnes décochées', () => {
    const result = evaluateDraft(draft({ included: ['c', 'a'] }), 'EUR', MEMBERS);
    expect(result.participantIds).toEqual(['a', 'c']);
    expect(result.shareByUser).toEqual({ a: 1500, c: 1500 });
  });

  it('bloque l’enregistrement sans titre, sans montant ou sans participant', () => {
    expect(evaluateDraft(draft({ title: '  ' }), 'EUR', MEMBERS).input).toBeNull();
    const noAmount = evaluateDraft(draft({ amountText: '' }), 'EUR', MEMBERS);
    expect(noAmount.amountError).toBe('required');
    expect(noAmount.input).toBeNull();
    expect(evaluateDraft(draft({ amountText: '12,345' }), 'EUR', MEMBERS).amountError).toBe('invalid');
    const nobody = evaluateDraft(draft({ included: [] }), 'EUR', MEMBERS);
    expect(nobody.splitError).toBe('no-participants');
    expect(nobody.input).toBeNull();
  });

  it('mode Montants : la dernière case vide reçoit le reste toute seule', () => {
    const result = evaluateDraft(draft({ splitMode: 'amounts', amountTexts: { a: '12', b: '15' } }), 'EUR', MEMBERS);
    expect(result.filledIds).toEqual(['c']);
    expect(result.shareByUser).toEqual({ a: 1200, b: 1500, c: 300 });
    expect(result.remainingMinor).toBe(0);
    expect(result.input?.shares.map((share) => share.amountMinor)).toEqual([1200, 1500, 300]);

    const alone = evaluateDraft(draft({ splitMode: 'amounts', included: ['a'] }), 'EUR', MEMBERS);
    expect(alone.input?.shares).toEqual([{ userId: 'a', amountMinor: 3000, weight: 1 }]);
  });

  it('mode Montants : plusieurs cases vides, le reste est annoncé et un bouton le partage', () => {
    const waiting = draft({ splitMode: 'amounts', amountTexts: { a: '12' } });
    const before = evaluateDraft(waiting, 'EUR', MEMBERS);
    expect(before.splitError).toBe('sum-mismatch');
    expect(before.remainingMinor).toBe(1800);
    expect(before.input).toBeNull();

    const spread = { ...waiting, ...spreadRemainder(waiting, MEMBERS) };
    expect(evaluateDraft(spread, 'EUR', MEMBERS).shareByUser).toEqual({ a: 1200, b: 900, c: 900 });
    // Un montant corrigé ensuite : les cases calculées suivent.
    const edited = evaluateDraft({ ...spread, amountTexts: { a: '20' } }, 'EUR', MEMBERS);
    expect(edited.shareByUser).toEqual({ a: 2000, b: 500, c: 500 });
  });

  it('mode Montants : tout est saisi, le bouton ajoute le reste à chacun', () => {
    const plates = draft({ splitMode: 'amounts', amountTexts: { a: '5', b: '7', c: '9' } });
    const shared = { ...plates, ...spreadRemainder(plates, MEMBERS) };
    expect(shared.amountTexts).toEqual({ a: '8,00', b: '10,00', c: '12,00' });
    expect(evaluateDraft(shared, 'EUR', MEMBERS).remainingMinor).toBe(0);
  });

  it('mode Montants : bloque tant que le compte n’y est pas', () => {
    const over = evaluateDraft(draft({ splitMode: 'amounts', amountTexts: { a: '20', b: '15' } }), 'EUR', MEMBERS);
    expect(over.remainingMinor).toBe(-500);

    const exact = evaluateDraft(
      draft({ splitMode: 'amounts', amountTexts: { a: '12', b: '15', c: '3,00' } }),
      'EUR',
      MEMBERS,
    );
    expect(exact.remainingMinor).toBe(0);
    expect(exact.input?.shares.map((share) => share.amountMinor)).toEqual([1200, 1500, 300]);
  });

  it('mode Montants : signale une saisie illisible', () => {
    const result = evaluateDraft(draft({ splitMode: 'amounts', amountTexts: { a: 'douze' } }), 'EUR', MEMBERS);
    expect(result.splitError).toBe('invalid-member-amount');
    expect(result.invalidAmountIds).toEqual(['a']);
    expect(result.input).toBeNull();
  });

  it('mode Parts : pondère selon le nombre de parts', () => {
    const result = evaluateDraft(draft({ splitMode: 'shares', weights: { a: 2 } }), 'EUR', MEMBERS);
    expect(result.shareByUser).toEqual({ a: 1500, b: 750, c: 750 });
    expect(result.input?.splitMode).toBe('shares');
  });

  it('devise étrangère : convertit avec le taux saisi et le transmet au service', () => {
    const usd = draft({ amountText: '100', ...currencyPatch('USD', 'EUR') });
    expect(usd.rateText).toBe('0,92');
    const result = evaluateDraft(usd, 'EUR', MEMBERS);
    expect(result.foreign).toBe(true);
    expect(result.baseMinor).toBe(9200);
    expect(result.input?.rateToBase).toBe(0.92);

    const badRate = evaluateDraft({ ...usd, rateText: '' }, 'EUR', MEMBERS);
    expect(badRate.rate).toBeNull();
    expect(badRate.baseMinor).toBeNull();
    expect(badRate.input).toBeNull();
  });

  it('catégorie : rien de choisi d’avance, devinée d’après le titre, le choix passe avant', () => {
    expect(newDraft({ baseCurrency: 'EUR', memberIds: MEMBERS, meId: 'a', today: '2026-12-13' }).category).toBeNull();
    const taxi = evaluateDraft(draft({ title: 'Taxi du port' }), 'EUR', MEMBERS);
    expect(taxi.category).toBe('transport');
    expect(taxi.input?.category).toBe('transport');
    expect(evaluateDraft(draft({ title: 'Taxi du port', category: 'activities' }), 'EUR', MEMBERS).input?.category).toBe('activities');
    // Rien ne la dit : elle n'empêche pas d'enregistrer, et l'écran n'invente pas « Restaurants ».
    const unknown = evaluateDraft(draft({ title: 'Truc de Karim' }), 'EUR', MEMBERS);
    expect(unknown.category).toBeNull();
    expect(unknown.input?.category).toBe('other');
  });

  it('dépense perso : pas de répartition à valider', () => {
    const result = evaluateDraft(draft({ isPrivate: true, included: [] }), 'EUR', MEMBERS);
    expect(result.splitError).toBeNull();
    expect(result.input?.isPrivate).toBe(true);
  });
});

describe('draftFromExpense', () => {
  it('reprend une dépense en montants et redonne la même saisie', () => {
    const saved = expense({
      splitMode: 'amounts',
      shares: [
        { userId: 'a', amountMinor: 2000, weight: 1 },
        { userId: 'c', amountMinor: 1000, weight: 1 },
      ],
    });
    const restored = draftFromExpense(saved, 'EUR', MEMBERS);
    expect(restored.included).toEqual(['a', 'c']);
    expect(restored.amountTexts).toEqual({ a: '20,00', c: '10,00' });
    expect(evaluateDraft(restored, 'EUR', MEMBERS).input?.shares).toEqual(saved.shares);
  });

  it('une dépense perso rouverte coche tout le monde, au cas où on la rendrait commune', () => {
    const saved = expense({ visibility: 'private', shares: [{ userId: 'a', amountMinor: 3000, weight: 1 }] });
    const restored = draftFromExpense(saved, 'EUR', MEMBERS);
    expect(restored.isPrivate).toBe(true);
    expect(restored.included).toEqual(MEMBERS);
  });

  it('inputFromExpense garde les parts et change seulement le caractère perso', () => {
    const saved = expense({ visibility: 'private', shares: [{ userId: 'a', amountMinor: 3000, weight: 1 }] });
    const input = inputFromExpense(saved, false);
    expect(input.isPrivate).toBe(false);
    expect(input.shares).toEqual(saved.shares);
  });
});

describe('affichage', () => {
  it('classe par jour, du plus récent au plus ancien', () => {
    const groups = groupExpensesByDay([
      expense({ id: 'old', date: '2026-12-01' }),
      expense({ id: 'first', date: '2026-12-10', createdAt: '2026-12-10T08:00:00.000Z' }),
      expense({ id: 'second', date: '2026-12-10', createdAt: '2026-12-10T09:00:00.000Z' }),
    ]);
    expect(groups.map((group) => group.day)).toEqual(['2026-12-10', '2026-12-01']);
    expect(groups[0].items.map((item) => item.id)).toEqual(['second', 'first']);
  });

  it('trouve qui reçoit un remboursement', () => {
    expect(settlementReceiver({ paidBy: 'a', shares: [{ userId: 'b', amountMinor: 500, weight: 1 }] })).toBe('b');
  });

  it('qualifie un solde et dimensionne sa barre', () => {
    expect(balanceKind(1200)).toBe('owed');
    expect(balanceKind(-1)).toBe('owes');
    expect(balanceKind(0)).toBe('even');
    expect(balanceBarPercent(-500, [1000, -500, -500])).toBe(50);
    expect(balanceBarPercent(1, [1000, -1000, 1])).toBe(4);
    expect(balanceBarPercent(0, [0, 0])).toBe(0);
  });
});
