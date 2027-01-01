import { router, usePathname, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useTripContext, type TripContext } from '@/data/hooks';
import { PREP_STEPS, type PrepStep } from '@/domain/prepThread';
import { t } from '@/i18n';
import { Fab, useTheme } from '@/ui';

import { prepActionPath, prepFinishPath } from './prepDisplay';
import { setPrepReturn, usePrepReturn, type PrepReturn } from './prepReturn';
import { usePrepProgress } from './usePrepProgress';

/** Au-dessus des boutons de bas d'écran (« + », « Enregistrer »). */
const ABOVE_FOOTER = 84;

/**
 * Écrans qui ont déjà leur bouton en bas : les formulaires « Nouveau… », les thèmes (« Voir les idées »), « Ça vous tente ? »
 * (la coche y est dans l'en-tête, `PrepNextButton`), la proposition de séjour (« Ajouter au programme » enchaîne) et « Qui
 * est en route ? », dont la fiche est posée en bas. La fiche d'un lieu n'est pas une étape : la coche y cachait « Ajouter au programme ».
 */
const OWN_BUTTON = /\/new$|\/discover\/place\/|\/discover\/interests$|\/discover\/swipe$|\/wishes\/organize$|\/journey$|\/journey\/share$/;

/** L'étape suivante du fil qui reste à faire (ni faite ni passée), dans l'ordre du fil ; `null` après la dernière. */
export function useNextPrepStep(ctx: TripContext, from: PrepStep) {
  const { progress, missing } = usePrepProgress(ctx);
  const next = PREP_STEPS.slice(PREP_STEPS.indexOf(from) + 1).find((step) => progress.states[step] === 'todo' || progress.states[step] === 'started') ?? null;
  return () => {
    const home = `/trip/${ctx.tripId}`;
    if (!next) {
      setPrepReturn(null);
      router.dismissTo(home);
      return;
    }
    setPrepReturn({ tripId: ctx.tripId, step: next });
    router.dismissTo(home);
    router.push(progress.states[next] === 'started' ? prepFinishPath(next, ctx.tripId, missing) : prepActionPath(next, ctx.tripId));
  };
}

function NextFab({ ctx, from }: { ctx: TripContext; from: PrepStep }) {
  const { colors } = useTheme();
  const goNext = useNextPrepStep(ctx, from);
  return (
    <Fab
      icon="checkmark"
      onPress={goNext}
      bottomOffset={ABOVE_FOOTER}
      haptic="success"
      accessibilityLabel={t('trip.prep.validate')}
      style={{ backgroundColor: colors.primary }}
      testID="prep-validate"
    />
  );
}

/**
 * Étape ouverte depuis « Préparer le voyage » : une coche en bas à droite passe DIRECTEMENT à l'étape suivante du
 * fil (après la dernière : la page du voyage). Rien à « valider » en plus : la progression se calcule. Cachée sur
 * les onglets et sur les formulaires « Nouveau… », qui ont leur propre bouton (on n'y perd pas une saisie).
 */
export function PrepReturnFab() {
  const from = usePrepReturn();
  const ctx = useTripContext();
  const pathname = usePathname();
  const onTabs = (useSegments() as string[]).includes('(tabs)');

  // Parti des onglets vers l'étape, puis revenu aux onglets (ou sorti du voyage) : on a quitté le fil.
  const left = useRef<PrepReturn | null>(null);
  useEffect(() => {
    if (!from) left.current = null;
    else if (!pathname.startsWith(`/trip/${from.tripId}`)) setPrepReturn(null);
    else if (!onTabs) left.current = from;
    else if (left.current === from) setPrepReturn(null);
  }, [from, onTabs, pathname]);

  if (!from || !ctx || ctx.tripId !== from.tripId || onTabs || OWN_BUTTON.test(pathname)) return null;
  return <NextFab ctx={ctx} from={from.step} />;
}
