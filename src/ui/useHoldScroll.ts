import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';

/**
 * Un geste « appui long puis glisser » qui, sur le site, laisse la page défiler quand on touche l'élément sans appuyer
 * longtemps. La propriété `touchAction` du `GestureDetector` ne suffit pas : la bibliothèque l'oublie dès que le geste
 * est reconfiguré, et plus rien ne défile sous le doigt.
 */
export function useLongPressDrag(config: PanGestureConfig) {
  return usePanGesture(Platform.OS === 'web' ? Object.assign({}, config, { touchAction: 'manipulation' }) : config);
}

/**
 * Site seulement : empêche la page de défiler sous le doigt pendant qu'on déplace un élément (appui long puis glisser).
 * Sans cela, le navigateur prend le mouvement pour un défilement et coupe le geste. L'écoute est posée d'avance :
 * Safari ignore celle qu'on ajoute quand le doigt est déjà posé. À associer à `useLongPressDrag`.
 */
export function useHoldScroll(): (held: boolean) => void {
  const held = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const stop = (event: TouchEvent) => {
      if (held.current && event.cancelable) event.preventDefault();
    };
    document.addEventListener('touchmove', stop, { passive: false });
    return () => document.removeEventListener('touchmove', stop);
  }, []);
  return useCallback((next: boolean) => {
    held.current = next;
  }, []);
}
