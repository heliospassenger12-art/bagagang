import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { askedAddress, knowsAddressesOf } from '@/domain/addressSearch';
import { ALL_COUNTRIES } from '@/data/destinations';
import { useTripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { foreignQuestions, type ForeignQuestions } from '@/domain/foreignAddress';
import { shortPlaceName } from '@/domain/placeNames';
import type { ID, ISODate } from '@/domain/types';
import { findAddress, type AddressAnswer } from '@/services/addressSearch';
import { findForeignAddress } from '@/services/foreignAddress';
import { isRentalStay } from '@/services/rentalStays';
import { useTripCountries } from '@/services/tripCountries';

import { useTownOf } from './useMapStart';

/** Une adresse que l'on peut faire chercher, et la ville du voyage ce jour-là. */
export interface SearchableAddress {
  written: string;
  town: string;
  /** Ce qui partira (sans le code de la porte, l'étage, un nom) : c'est lui que l'écran montre. */
  sent: string;
  /** Hors de France (locations seulement) : le pays et les questions, pour OpenStreetMap. `null` : le service d'adresses de l'État. */
  abroad: { country: string; questions: ForeignQuestions } | null;
}

/** Les noms d'un pays, comme on les écrit à la fin d'une adresse : « Italie », « Italy ». */
function countryNames(code: string): string[] {
  const french = ALL_COUNTRIES[code]?.name;
  let english: string | undefined;
  try {
    english = new Intl.DisplayNames(['en'], { type: 'region' }).of(code);
  } catch {
    // Navigateur sans cette liste : le nom français suffit.
  }
  return [french, english].filter((name): name is string => !!name);
}

/**
 * L'adresse écrite peut-elle être cherchée d'ici ? Sur le site seulement (le téléphone a sa propre recherche) : en France, tout
 * texte qui ressemble à une adresse ; ailleurs, seulement celle d'une LOCATION à moi (`stepId`, marquée par `rentalStays`), jamais « chez des proches ». Rien ne part : ceci sert à montrer, ou non, la phrase qui prévient.
 */
export function useSearchableAddress(written: string, day: ISODate | null, stepId: ID | null = null): SearchableAddress | null {
  const town = useTownOf(day);
  const country = useTripCountries(Platform.OS === 'web' && written.trim() ? town : '')[0];
  const context = useTripContext();
  const tripId = context?.trip.id ?? '';
  const meId = context?.me?.id ?? '';
  const rental = useSession((state) => stepId !== null && isRentalStay(state, tripId, stepId, meId));
  return useMemo(() => {
    if (Platform.OS !== 'web' || !country) return null;
    const short = shortPlaceName(town);
    if (!knowsAddressesOf(country)) {
      const questions = rental ? foreignQuestions(written, short, countryNames(country)) : null;
      return questions && { written, town: short, sent: questions.asked.map(({ text }) => text).join(' ; '), abroad: { country, questions } };
    }
    const question = askedAddress(written, short);
    return question && { written, town: short, sent: question.text, abroad: null };
  }, [written, town, country, rental]);
}

/** Cherche l'adresse tant que `active` (la personne a touché « Placer sur la carte »). `null` : on ne cherche pas. */
export function useAddressAnswer(address: SearchableAddress | null, active: boolean): AddressAnswer | 'searching' | null {
  const [answer, setAnswer] = useState<{ key: string; value: AddressAnswer } | null>(null);
  const { written = '', town = '', abroad = null } = active && address ? address : {};
  const key = written && `${town}\n${written}`;
  useEffect(() => {
    if (!key) return;
    let alive = true;
    void (abroad ? findForeignAddress(abroad.questions, abroad.country) : findAddress(written, town)).then((value) => {
      if (alive) setAnswer({ key, value });
    });
    // Refermée puis rouverte : un nouveau toucher, une nouvelle recherche.
    return () => {
      alive = false;
      setAnswer(null);
    };
  }, [key, written, town, abroad]);
  return key ? (answer?.key === key ? answer.value : 'searching') : null;
}
