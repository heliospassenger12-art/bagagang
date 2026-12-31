import { drawingKey } from './kindDrawing';
import { sacredKindOf, worshipKindOf } from './worship';

it('le nom dit le genre, en mots entiers seulement', () => {
  expect(worshipKindOf('Grande synagogue de Lyon')).toBe('synagogue');
  expect(worshipKindOf('Mosquée Hassan-II')).toBe('mosque');
  expect(worshipKindOf('Wat Pho')).toBe('temple');
  expect(worshipKindOf('Temple Neuf')).toBe('temple');
  expect(worshipKindOf('Mosquée-cathédrale de Cordoue')).toBeNull();
  expect(worshipKindOf('Église du Temple')).toBeNull();
  expect(worshipKindOf('Basilique Notre-Dame de Fourvière')).toBeNull();
  expect(worshipKindOf('Watford')).toBeNull();
});

it('dans un relevé qui mélange les cultes, « église » se dit quand le nom la nomme', () => {
  const kinds = ['Cathédrale Saint-Pierre d’Annecy', 'Westminster Abbey', 'Frauenkirche', 'Église du Temple', 'Temple Saint-Étienne', 'Mosquée bleue', 'Wat Arun', 'Grande synagogue'].map(sacredKindOf);
  expect(kinds).toEqual(['church', 'church', 'church', 'church', 'temple', 'mosque', 'temple', 'synagogue']);
  expect(['Mosquée-cathédrale de Cordoue', 'Cathédrale Sainte-Sophie de Nicosie', 'Saint-Sauveur-in-Chora', 'Borobudur', 'Kinkaku-ji'].map(sacredKindOf)).toEqual([null, null, null, null, null]);
});

it('jamais un dessin d’église pour une synagogue', () => {
  expect(drawingKey({ id: 'a', kind: 'church', name: 'Grande synagogue de Lyon' })).toBeNull();
  expect(drawingKey({ id: 'a', kind: 'church', name: 'Saint-Nizier' })).toBe('church');
});
