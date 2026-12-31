/** « Carte de Annecy » ne se dit pas : l'élision se fait dans `t()`, pour tous les textes à la fois. */
import { dePrefix, t } from './index';

const from = (name: string) => t('expenses.everyone.sheetTitle', { name }).replace('Dépenses ', '');

it('« de » devient « d’ » devant une voyelle, un h muet, un y suivi d’une consonne', () => {
  expect(['Inès', 'Élise', 'Hugo', 'Yves', 'Œdipe'].map(from)).toEqual(['d’Inès', 'd’Élise', 'd’Hugo', 'd’Yves', 'd’Œdipe']);
  expect(['Léa', 'Yanis', 'Hambourg', 'Hanoï', 'Honfleur', '?', '8 personnes'].map(from)).toEqual(['de Léa', 'de Yanis', 'de Hambourg', 'de Hanoï', 'de Honfleur', 'de ?', 'de 8 personnes']);
  expect(t('linePlan.entryA11y', { city: 'Annecy' })).toBe('Voir le plan des lignes d’Annecy sur la carte');
});

it('« Le Mans », « Les Sables-d’Olonne » : « du », « des » ; « La Rochelle » ne change pas', () => {
  expect(['Le Mans', 'Les Sables-d’Olonne', 'La Rochelle', 'Léo'].map(from)).toEqual(['du Mans', 'des Sables-d’Olonne', 'de La Rochelle', 'de Léo']);
});

it('« que » s’élide aussi, et plusieurs noms dans une phrase', () => {
  expect(t('offline.booklet.labels.scopeMine', { name: 'Inès' })).toContain('Carnet d’Inès : tout ce qu’Inès voit');
  expect(t('journey.rideA11y', { names: 'Inès', vehicle: 'train', from: 'Annecy', to: 'Lyon', status: 'À l’heure' })).toBe('Inès, train, d’Annecy à Lyon. À l’heure.');
});

it('un prénom hors d’une traduction', () => {
  expect([dePrefix('Léa'), dePrefix('Hugo'), dePrefix(' Alice'), dePrefix('')]).toEqual(['de ', 'd’', 'd’', 'de ']);
});
