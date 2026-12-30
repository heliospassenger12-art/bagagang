/** Le pays d'un voyage : la ville connue, sinon le pays écrit, sinon la ville lue sur le site. */
import { act, createElement } from 'react';
import { createRoot } from 'test-renderer';

import { rememberTown } from '@/data/townBook';
import type { Town } from '@/domain/towns';

import { findTown } from './towns';
import { countryOfStop, useTripCountries } from './tripCountries';

jest.mock('./towns', () => ({ findTown: jest.fn(async () => null) }));

const asked = jest.mocked(findTown);
const seen: (readonly string[])[] = [];
const Probe = ({ destination }: { destination: string }) => {
  seen.push(useTripCountries(destination));
  return null;
};
const show = (destination: string) => {
  const root = createRoot();
  act(() => root.render(createElement(Probe, { destination })));
  return seen.at(-1);
};

it('ville connue, ou pays écrit après la virgule', () => {
  expect(countryOfStop('Rome')).toBe('IT');
  expect(countryOfStop('Japy, France')).toBe('FR');
  expect(countryOfStop('Quelque part')).toBeNull();
  expect(countryOfStop('')).toBeNull();
});

it('un pays par étape, sans doublon ; une ville inconnue est cherchée, puis le pays arrive', () => {
  expect(show('Rome (2 nuits) → Florence → Lisbonne')).toEqual(['IT', 'PT']);
  expect(asked).not.toHaveBeenCalled();
  expect(show('Vallouise')).toEqual([]);
  expect(asked).toHaveBeenCalledWith('Vallouise');
  act(() => rememberTown('Vallouise', { name: 'Vallouise', country: 'FR' } as Town));
  expect(seen.at(-1)).toEqual(['FR']);
});
