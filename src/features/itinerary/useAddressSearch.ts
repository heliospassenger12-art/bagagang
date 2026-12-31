import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { useTripContext } from '@/data/hooks';
import { askedAddress, knowsAddressesOf } from '@/domain/addressSearch';
import { shortPlaceName } from '@/domain/placeNames';
import type { ISODate } from '@/domain/types';
import { findAddress, type AddressAnswer } from '@/services/addressSearch';
import { useTripCountries } from '@/services/tripCountries';

import { useTownOf } from './useMapStart';

/** Une adresse que l'on peut faire chercher, et la ville du voyage ce jour-là. */
export interface SearchableAddress {
  written: string;
  town: string;
  /** Ce qui partira (sans le code de la porte, l'étage, un nom) : c'est lui que l'écran montre. */
  sent: string;
}

/**
 * L'adresse écrite peut-elle être cherchée d'ici ? Sur le site seulement (le téléphone a sa propre recherche), en France, et si le texte
 * ressemble à une adresse. Rien ne part : ceci sert à montrer, ou non, la phrase qui prévient.
 */
export function useSearchableAddress(written: string, day: ISODate | null): SearchableAddress | null {
  const town = useTownOf(day);
  const country = useTripCountries(Platform.OS === 'web' && written.trim() ? town : '')[0];
  return useMemo(() => {
    if (Platform.OS !== 'web' || !knowsAddressesOf(country)) return null;
    const short = shortPlaceName(town);
    const question = askedAddress(written, short);
    return question && { written, town: short, sent: question.text };
  }, [written, town, country]);
}

/** Cherche l'adresse tant que `active` (la personne a touché « Placer sur la carte »). `null` : on ne cherche pas. */
export function useAddressAnswer(address: SearchableAddress | null, active: boolean): AddressAnswer | 'searching' | null {
  const [answer, setAnswer] = useState<{ key: string; value: AddressAnswer } | null>(null);
  const { written = '', town = '' } = active && address ? address : {};
  const key = written && `${town}\n${written}`;
  useEffect(() => {
    if (!key) return;
    let alive = true;
    void findAddress(written, town).then((value) => {
      if (alive) setAnswer({ key, value });
    });
    // Refermée puis rouverte : un nouveau toucher, une nouvelle recherche.
    return () => {
      alive = false;
      setAnswer(null);
    };
  }, [key, written, town]);
  return key ? (answer?.key === key ? answer.value : 'searching') : null;
}
