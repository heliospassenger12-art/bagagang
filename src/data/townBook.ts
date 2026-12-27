/** Villes déjà lues pendant cette ouverture de l'app (`services/towns.ts` les range ici) : `knownDestination` les reconnaît ensuite. */
import { create } from 'zustand';

import { destinationCityPart } from '@/domain/destinations';
import type { Town } from '@/domain/towns';

export const useTownBook = create<{ byName: Readonly<Record<string, Town>> }>()(() => ({ byName: {} }));

export const townInBook = (text: string): Town | null => useTownBook.getState().byName[destinationCityPart(text)] ?? null;

export function rememberTown(text: string, town: Town): void {
  const key = destinationCityPart(text);
  if (key && townInBook(text) !== town) useTownBook.setState((state) => ({ byName: { ...state.byName, [key]: town } }));
}
