import { PREP_STEPS, type PrepMissing, type PrepProgress, type PrepStep } from '@/domain/prepThread';
import type { ID } from '@/domain/types';
import { swipePath, themesPath } from '@/features/discover/discoverDisplay';
import { planEventPath } from '@/features/planning/planDisplay';
import { t, tn } from '@/i18n';
import { brand, type IconName } from '@/ui';

/** Chaque icône existe en version pleine et en contour (`-outline`). */
export const PREP_ICONS: Record<PrepStep, 'people' | 'briefcase' | 'ticket' | 'bed' | 'heart' | 'calendar'> = {
  gang: 'people',
  bags: 'briefcase',
  tickets: 'ticket',
  lodging: 'bed',
  wishes: 'heart',
  program: 'calendar',
};

export function prepIcon(step: PrepStep, filled: boolean): IconName {
  return filled ? PREP_ICONS[step] : `${PREP_ICONS[step]}-outline`;
}

export function stepName(step: PrepStep): string {
  return t(`trip.prep.steps.${step}.name`);
}

export function joinSteps(steps: readonly PrepStep[]): string {
  const names = steps.map(stepName);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')}${t('trip.prep.and')}${names[names.length - 1].toLocaleLowerCase('fr')}`;
}

/** Écran EXISTANT où l'étape se fait. Envies : les thèmes d'abord, puis les idées à glisser. */
export function prepActionPath(step: PrepStep, tripId: ID): string {
  const base = `/trip/${tripId}`;
  switch (step) {
    case 'gang':
      return `${base}/who`;
    case 'wishes':
      return themesPath(tripId);
    case 'program':
      return `${base}/wishes/organize`;
    case 'lodging':
      // `thread` : après un rechargement de la page (Safari), on sait encore qu'on vient du fil.
      return `${base}/planning/new?stay=1&thread=1`;
    case 'tickets':
      return `${base}/tickets`;
    case 'bags':
      return `${base}/list/new`;
  }
}

/** Écran où FINIR une étape commencée : là où se trouve ce qui manque. */
export function prepFinishPath(step: PrepStep, tripId: ID, missing: PrepMissing): string {
  const base = `/trip/${tripId}`;
  if (step === 'bags') return `${base}/lists`;
  if (step === 'tickets') return `${base}/tickets/new`;
  if (step === 'wishes') return swipePath(tripId);
  if (step === 'lodging' && missing.lodging) return planEventPath(tripId, missing.lodging.eventId);
  return prepActionPath(step, tripId);
}

/** « Il manque le point sur la carte. » : une ligne, sans reproche. */
export function prepMissingLine(step: PrepStep, missing: PrepMissing): string {
  if (step === 'bags' && missing.bags) return missing.bags.left > 0 ? tn('trip.prep.missing.bags', missing.bags.left) : t('trip.prep.missing.bagsEmpty');
  if (step === 'tickets' && missing.tickets) return t('trip.prep.missing.tickets', { title: missing.tickets.title });
  if (step === 'lodging' && missing.lodging) {
    const parts = missing.lodging.parts.map((part) => t(`trip.prep.missing.${part}`));
    const last = parts.pop() ?? '';
    return t('trip.prep.missing.lodging', { what: parts.length > 0 ? `${parts.join(', ')}${t('trip.prep.and')}${last}` : last });
  }
  return step === 'wishes' ? t('trip.prep.missing.wishes') : '';
}

/** Écran où revoir une étape déjà faite. */
export function prepDonePath(step: PrepStep, tripId: ID): string {
  const base = `/trip/${tripId}`;
  switch (step) {
    case 'gang':
      return `${base}/who`;
    case 'wishes':
      return `${base}/wishes?show=mine`;
    case 'program':
      return `${base}/planning`;
    // Sans fiche de logement : seulement un bon de réservation, rangé avec les billets.
    case 'lodging':
    case 'tickets':
      return `${base}/tickets`;
    case 'bags':
      return `${base}/lists`;
  }
}

/** Ce que dit la valise à VoiceOver : les étapes faites, puis celles qu'on a passées. */
export function bagLabel(progress: PrepProgress): string {
  const total = PREP_STEPS.length;
  const main =
    progress.done.length > 0
      ? t('trip.prep.bagA11y', { count: progress.done.length, total, steps: joinSteps(progress.done) })
      : t('trip.prep.bagEmpty');
  return progress.skipped.length > 0 ? `${main}. ${t('trip.prep.bagSkipped', { steps: joinSteps(progress.skipped) })}` : main;
}

/** Autocollants : couleurs d'illustration de la marque, identiques en clair et en sombre (comme la valise). */
export const STICKER_COLORS: Record<PrepStep, { background: string; icon: string; text: string }> = {
  gang: { background: brand.colors.soleil, icon: brand.colors.nuit, text: brand.colors.nuit },
  bags: { background: brand.colors.nuit, icon: brand.colors.soleil, text: brand.colors.sable },
  tickets: { background: brand.colors.sable, icon: brand.colors.lagon, text: brand.colors.nuit },
  lodging: { background: brand.colors.lagonDeep, icon: brand.colors.sable, text: brand.colors.sable },
  wishes: { background: brand.colors.soleil, icon: brand.colors.corail, text: brand.colors.nuit },
  program: { background: brand.colors.sable, icon: brand.colors.lagon, text: brand.colors.nuit },
};
