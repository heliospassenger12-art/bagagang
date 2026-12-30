import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

/**
 * Tant que `open` est vrai, le retour (bouton d'Android ; sur le site, geste ou bouton du navigateur) appelle `close` au
 * lieu de quitter l'écran. À poser sur toute fenêtre plein écran et sur tout mode qui a sa propre sortie.
 */
export function useBackCloses(open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open || Platform.OS !== 'android') return undefined;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => listener.remove();
  }, [open]);
}
