import { canSaveStay, findSavedStay, isSamePlace, MAX_SAVED_STAYS, rentalKindOf, withSavedStay, type SavedStay } from './savedStays';

const stay = (id: string, extra: Partial<SavedStay> = {}): SavedStay => ({ id, who: 'own', kind: 'home', name: '', address: '', ...extra });
const ids = (list: readonly SavedStay[]) => list.map((one) => one.id);

describe('mes logements', () => {
  it('un nom ou une adresse : sinon on ne saurait pas lequel c’est', () => {
    expect(canSaveStay({ name: ' ', address: '' })).toBe(false);
    expect(canSaveStay({ name: 'Chez mamie', address: '' })).toBe(true);
    expect(canSaveStay({ name: '', address: '3 rue des Lilas' })).toBe(true);
  });

  it('le dernier gardé en tête, la même adresse ou le même nom une seule fois', () => {
    const list = [stay('a', { address: '3 rue des Lilas, Brest' }), stay('b', { name: 'Chez mamie', address: 'Quimper' })];
    expect(ids(withSavedStay(list, stay('c', { address: '3 Rue des lilas Brest' })))).toEqual(['c', 'b']);
    expect(ids(withSavedStay(list, stay('c', { name: 'chez Mamie', address: 'Vannes' })))).toEqual(['c', 'a']);
    // Deux logements sans nom, deux adresses : deux logements.
    expect(ids(withSavedStay(list, stay('c', { address: 'Lorient' })))).toEqual(['c', 'a', 'b']);
    // Le camping où l'on a aussi loué une fois reste à part.
    expect(ids(withSavedStay(list, stay('c', { who: 'rental', kind: 'flat', address: '3 rue des Lilas, Brest' })))).toEqual(['c', 'a', 'b']);
  });

  it('une location importée : sa sorte d’après les mots écrits, sinon « Autre »', () => {
    expect(rentalKindOf('Camping des Pins', '')).toBe('campsite');
    expect(rentalKindOf('Hôtel du Port', 'Booking')).toBe('hotel');
    expect(rentalKindOf('', 'Airbnb')).toBe('flat');
    expect(rentalKindOf('Gîte de la Tour', '')).toBe('flat');
    expect(rentalKindOf('Refuge du Lac', 'Booking')).toBe('other');
    expect(rentalKindOf('Près de l’Hôtel de Ville', '')).toBe('other');
  });

  it('le même lieu : le nom ou l’adresse, du même côté ; deux champs vides ne se ressemblent pas', () => {
    const pins = stay('a', { who: 'rental', name: 'Camping des Pins', address: 'Carnac' });
    expect(isSamePlace(pins, stay('x', { who: 'rental', name: 'camping des pins' }))).toBe(true);
    expect(isSamePlace(pins, stay('x', { name: 'Camping des Pins' }))).toBe(false);
    expect(isSamePlace(stay('a'), stay('b'))).toBe(false);
  });

  it('jamais plus que la limite : les plus anciens partent', () => {
    let list: SavedStay[] = [];
    for (let i = 0; i < MAX_SAVED_STAYS + 3; i += 1) list = withSavedStay(list, stay(`s${i}`, { address: `${i} rue du Port` }));
    expect(list).toHaveLength(MAX_SAVED_STAYS);
    expect(list[0]!.id).toBe(`s${MAX_SAVED_STAYS + 2}`);
  });

  it('déjà gardé tel quel : reconnu malgré les majuscules ; une autre sorte ou un autre nom, non', () => {
    const list = [stay('a', { name: 'Chez mamie', address: 'Quimper' })];
    expect(findSavedStay(list, stay('x', { name: 'chez mamie ', address: 'quimper' }))?.id).toBe('a');
    expect(findSavedStay(list, stay('x', { kind: 'tent', name: 'Chez mamie', address: 'Quimper' }))).toBeUndefined();
    expect(findSavedStay(list, stay('x', { address: 'Quimper' }))).toBeUndefined();
  });
});
