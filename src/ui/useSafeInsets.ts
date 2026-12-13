import { useContext } from 'react';
import { SafeAreaInsetsContext, type EdgeInsets } from 'react-native-safe-area-context';

const NO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * Marges de sécurité de l'écran (encoche, barre du bas de l'iPhone).
 * Contrairement au hook d'origine, celui-ci ne plante pas s'il est utilisé
 * hors d'un `SafeAreaProvider` (tests, aperçu isolé) : il renvoie alors zéro.
 */
export function useSafeInsets(): EdgeInsets {
  return useContext(SafeAreaInsetsContext) ?? NO_INSETS;
}
