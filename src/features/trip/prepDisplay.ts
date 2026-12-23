import { PREP_STEPS, type PrepProgress, type PrepStep } from '@/domain/prepThread';
import type { ID } from '@/domain/types';
import { wishesNextPath } from '@/features/discover/discoverDisplay';
import { t } from '@/i18n';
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

export interface WishesStart {
  /** Des thèmes sont déjà choisis (pour ce voyage ou dans sa fiche). */
  hasThemes: boolean;
  /** Il y a des lieux en photo à proposer (« Ça vous tente ? »). */
  hasIdeas: boolean;
}

/** Écran EXISTANT où l'étape se fait. Envies : les thèmes d'abord, puis les idées à glisser. */
export function prepActionPath(step: PrepStep, tripId: ID, { hasThemes, hasIdeas }: WishesStart): string {
  const base = `/trip/${tripId}`;
  switch (step) {
    case 'gang':
      return `${base}/invite`;
    case 'wishes':
      return hasThemes ? wishesNextPath(tripId, hasIdeas) : `${base}/discover/interests?then=ideas`;
    case 'program':
      return `${base}/wishes/organize`;
    case 'lodging':
      return `${base}/planning/new?stay=1`;
    case 'tickets':
      return `${base}/tickets`;
    case 'bags':
      return `${base}/list/new`;
  }
}

/** Écran où revoir une étape déjà faite. */
export function prepDonePath(step: PrepStep, tripId: ID): string {
  const base = `/trip/${tripId}`;
  switch (step) {
    case 'gang':
      return `${base}/invite`;
    case 'wishes':
      return `${base}/wishes?show=mine`;
    case 'program':
    case 'lodging':
      return `${base}/planning`;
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
