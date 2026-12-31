/**
 * Apparence de chaque niveau de partage : UNE seule définition (icône,
 * couleurs, textes) partagée par le badge et par la feuille de choix, pour
 * que « privé » ait partout le même cadenas violet.
 */
import type { Visibility } from '@/domain/types';
import { t } from '@/i18n';

import type { IconName } from './Icon';
import type { Theme } from './theme';

export interface VisibilityMeta {
  icon: IconName;
  /** Couleur de l'icône et du texte. */
  color: string;
  /** Fond doux assorti. */
  soft: string;
  /** Libellé complet, ex. « Partagé avec le groupe ». */
  label: string;
  /** Libellé court pour le badge, ex. « Groupe ». */
  shortLabel: string;
  /** Phrase d'explication. */
  hint: string;
}

export const VISIBILITY_ORDER: readonly Visibility[] = ['private', 'group', 'custom'];

export function visibilityMeta(theme: Theme, visibility: Visibility): VisibilityMeta {
  const { colors } = theme;
  switch (visibility) {
    case 'group':
      return {
        icon: 'people',
        color: colors.successInk,
        soft: colors.sharedSoft,
        label: t('common.visibility.group'),
        shortLabel: t('common.visibility.groupShort'),
        hint: t('common.visibility.groupHint'),
      };
    case 'custom':
      return {
        icon: 'person-add',
        color: colors.warningInk,
        soft: colors.customSoft,
        label: t('common.visibility.custom'),
        shortLabel: t('common.visibility.customShort'),
        hint: t('common.visibility.customHint'),
      };
    default:
      return {
        icon: 'lock-closed',
        color: colors.privateInk,
        soft: colors.privateSoft,
        label: t('common.visibility.private'),
        shortLabel: t('common.visibility.private'),
        hint: t('common.visibility.privateHint'),
      };
  }
}
