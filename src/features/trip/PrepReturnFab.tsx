import { router, usePathname, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';

import { t } from '@/i18n';
import { Fab, useTheme } from '@/ui';

import { setPrepReturn, usePrepReturn } from './prepReturn';

/** Au-dessus des boutons de bas d'écran (« + », « Enregistrer »). */
const ABOVE_FOOTER = 84;

/**
 * Étape ouverte depuis « Préparer le voyage » : une coche en bas à droite ramène d'un geste à la page du voyage,
 * où le fil avance tout seul (rien à « valider » en plus : la progression se calcule). Cachée sur les onglets et sur
 * les formulaires « Nouveau… », qui ont leur propre bouton (on n'y perd pas une saisie).
 */
export function PrepReturnFab() {
  const { colors } = useTheme();
  const tripId = usePrepReturn();
  const pathname = usePathname();
  const onTabs = (useSegments() as string[]).includes('(tabs)');

  // Parti des onglets vers l'étape, puis revenu aux onglets (ou sorti du voyage) : l'étape est finie.
  const left = useRef(false);
  useEffect(() => {
    if (!tripId) left.current = false;
    else if (!pathname.startsWith(`/trip/${tripId}`)) setPrepReturn(null);
    else if (!onTabs) left.current = true;
    else if (left.current) setPrepReturn(null);
  }, [tripId, onTabs, pathname]);

  if (!tripId || onTabs || /\/new$/.test(pathname)) return null;
  return (
    <Fab
      icon="checkmark"
      onPress={() => {
        setPrepReturn(null);
        router.dismissTo(`/trip/${tripId}`);
      }}
      bottomOffset={ABOVE_FOOTER}
      haptic="success"
      accessibilityLabel={t('trip.prep.validate')}
      style={{ backgroundColor: colors.primary }}
      testID="prep-validate"
    />
  );
}
