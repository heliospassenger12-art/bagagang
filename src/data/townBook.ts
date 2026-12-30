/** Villes déjà lues pendant cette ouverture de l'app (`services/towns.ts` les range ici) : `knownDestination` les reconnaît ensuite. */
import { create } from 'zustand';

import { normalizeDestination } from '@/domain/destinations';
import { mainDestination } from '@/domain/roadTrip';
import type { Town } from '@/domain/towns';

export const useTownBook = create<{ byName: Readonly<Record<string, Town>> }>()(() => ({ byName: {} }));

/** Le texte entier, avec ce qui le précise : « Lagos, Portugal » et « Lagos » ne sont pas la même ville. */
const keyOf = (text: string): string => normalizeDestination(mainDestination(text));

export const townInBook = (text: string): Town | null => useTownBook.getState().byName[keyOf(text)] ?? null;

export function rememberTown(text: string, town: Town): void {
  const key = keyOf(text);
  if (key && townInBook(text) !== town) useTownBook.setState((state) => ({ byName: { ...state.byName, [key]: town } }));
}
