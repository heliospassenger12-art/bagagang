import { drawingKey } from './kindDrawing';
import { worshipKindOf } from './worship';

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

it('jamais un dessin d’église pour une synagogue', () => {
  expect(drawingKey({ id: 'a', kind: 'church', name: 'Grande synagogue de Lyon' })).toBeNull();
  expect(drawingKey({ id: 'a', kind: 'church', name: 'Saint-Nizier' })).toBe('church');
});
