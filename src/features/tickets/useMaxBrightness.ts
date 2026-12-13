import type * as ExpoBrightness from 'expo-brightness';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

type BrightnessModule = typeof ExpoBrightness;

let loadedModule: BrightnessModule | null | undefined;

/**
 * Charge expo-brightness à la première utilisation, jamais sur le web
 * (le module n'y existe pas). Renvoie `null` s'il n'est pas disponible.
 */
function loadBrightness(): BrightnessModule | null {
  if (Platform.OS === 'web') return null;
  if (loadedModule === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      loadedModule = require('expo-brightness') as BrightnessModule;
    } catch (error) {
      console.warn('[luminosité] module indisponible', error);
      loadedModule = null;
    }
  }
  return loadedModule;
}

export interface MaxBrightness {
  /** `false` sur le web ou si le téléphone ne permet pas de régler la luminosité. */
  available: boolean;
  on: boolean;
  setOn: (next: boolean) => void;
}

/**
 * « Luminosité maximale » pour faire scanner un code : monte l'écran à fond
 * à la demande, et remet TOUJOURS le réglage d'origine quand on quitte
 * l'écran (retour, autre écran ouvert par-dessus) ou qu'on coupe l'option.
 */
export function useMaxBrightness(): MaxBrightness {
  const [available, setAvailable] = useState(false);
  const [on, setOnState] = useState(false);
  /** Luminosité avant notre intervention ; `null` = nous n'avons rien changé. */
  const previous = useRef<number | null>(null);

  useEffect(() => {
    const Brightness = loadBrightness();
    if (!Brightness) return undefined;
    let active = true;
    Brightness.isAvailableAsync()
      .then((ok) => {
        if (active) setAvailable(ok);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const restore = useCallback(async () => {
    const Brightness = loadBrightness();
    const value = previous.current;
    previous.current = null;
    if (!Brightness || value === null) return;
    try {
      // Android : on rend la main au réglage du système ; iOS : on remet la valeur relevée avant.
      if (Platform.OS === 'android') await Brightness.restoreSystemBrightnessAsync();
      else await Brightness.setBrightnessAsync(value);
    } catch (error) {
      console.warn('[luminosité] retour au réglage d’origine impossible', error);
    }
  }, []);

  const setOn = useCallback(
    (next: boolean) => {
      const Brightness = loadBrightness();
      if (!Brightness) return;
      setOnState(next);
      if (!next) {
        void restore();
        return;
      }
      (async () => {
        try {
          if (previous.current === null) previous.current = await Brightness.getBrightnessAsync();
          await Brightness.setBrightnessAsync(1);
        } catch (error) {
          console.warn('[luminosité] réglage impossible', error);
          previous.current = null;
          setOnState(false);
        }
      })();
    },
    [restore],
  );

  // On quitte l'écran : la luminosité d'origine revient, quoi qu'il arrive.
  useFocusEffect(
    useCallback(
      () => () => {
        setOnState(false);
        void restore();
      },
      [restore],
    ),
  );

  return { available, on, setOn };
}
