import { createElement } from 'react';

import { glued } from './glued';

const NB = '\u00a0';

it('garde la ponctuation avec son mot, jamais seule au début d’une ligne', () => {
  expect(glued('Vous avez envie de manger quoi ?')).toBe(`Vous avez envie de manger quoi${NB}?`);
  expect(glued('Touchez « Enregistrer » : c’est fini !')).toBe(`Touchez «${NB}Enregistrer${NB}»${NB}: c’est fini${NB}!`);
});

it('laisse tranquilles une heure, une adresse et un nombre', () => {
  for (const text of ['15:06 → 16:56', 'https://exemple.fr/?a=1', '1 670 lieux', '3 + 2 = 5']) expect(glued(text)).toBe(text);
});

it('suit un texte écrit en morceaux, et ne touche pas à ce qui contient un composant', () => {
  expect(glued(['Où ?', ' · ', 3, null])).toEqual([`Où${NB}?`, ' · ', 3, null]);
  const mixed = ['Où ?', createElement('b', { key: 'b' })];
  expect(glued(mixed)).toBe(mixed);
  expect(glued(undefined)).toBeUndefined();
});
