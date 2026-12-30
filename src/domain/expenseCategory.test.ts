import { guessExpenseCategory } from './expenseCategory';
import type { ExpenseCategory } from './types';

describe('guessExpenseCategory', () => {
  const CASES: [string, ExpenseCategory | null][] = [
    ['Dîner au Trastevere', 'food'],
    ['Resto du port', 'food'],
    ['Petit-déjeuner', 'food'],
    ['Glaces', 'food'],
    ['Uber Eats', 'food'],
    ['Uber', 'transport'],
    ['Courses', 'groceries'],
    ['Carrefour', 'groceries'],
    ['Marché du matin', 'groceries'],
    ['Taxi de l’aéroport', 'transport'],
    ['Billets de train', 'transport'],
    ['Péage + essence', 'transport'],
    ['Location voiture', 'transport'],
    ['Hôtel Bellevue', 'lodging'],
    ['Location appartement', 'lodging'],
    ['Billets musée', 'activities'],
    ['Cours de surf', 'activities'],
    ['Souvenirs', 'shopping'],
    ['Pharmacie', 'other'],
  ];

  it.each(CASES)('« %s » → %s', (title, category) => {
    expect(guessExpenseCategory(title)).toBe(category);
  });

  it('le premier mot reconnu l’emporte', () => {
    expect(guessExpenseCategory('Bar de l’hôtel')).toBe('food');
    expect(guessExpenseCategory('Taxi vers le musée')).toBe('transport');
  });

  it('un mot à deux sens s’efface devant un mot sûr', () => {
    expect(guessExpenseCategory('Vol Paris – Rome')).toBe('transport');
    expect(guessExpenseCategory('Vol en montgolfière')).toBe('activities');
    expect(guessExpenseCategory('Bateau')).toBe('transport');
    expect(guessExpenseCategory('Balade en bateau')).toBe('activities');
  });

  it('n’invente rien : ni « course » de taxi, ni marche, ni mot inconnu', () => {
    expect(guessExpenseCategory('')).toBeNull();
    expect(guessExpenseCategory('Machin de Paul')).toBeNull();
    expect(guessExpenseCategory('Marche sur la côte')).toBeNull();
    expect(guessExpenseCategory('La course')).toBeNull();
    expect(guessExpenseCategory('Barcelone')).toBeNull();
  });
});
