/** Noms, icônes et couleurs (du thème) des réglages du film. */
import { findMusic, tempoOf, type MontageMusicTrack } from '@/domain/montageMusic';
import type { MontageFilterId, MontageStyleId, MontageTransitionId } from '@/domain/types';
import { t } from '@/i18n';
import type { IconName, ThemeColors } from '@/ui';

export const TRANSITION_ICONS: Record<MontageTransitionId, IconName> = {
  none: 'cut-outline',
  mix: 'shuffle-outline',
  fade: 'contrast-outline',
  fadeBlack: 'moon-outline',
  slideLeft: 'arrow-back-outline',
  slideRight: 'arrow-forward-outline',
  slideUp: 'arrow-up-outline',
  zoom: 'expand-outline',
  rotate: 'refresh-outline',
  blur: 'water-outline',
  wipe: 'tablet-landscape-outline',
  curtain: 'pause-outline',
  cube: 'cube-outline',
};

export function transitionName(id: MontageTransitionId): string {
  return t(`montage.studio.transitions.names.${id}`);
}

export function filterName(id: MontageFilterId): string {
  return t(`montage.studio.effects.filters.${id}`);
}

export const STYLE_ICONS: Record<MontageStyleId, IconName> = {
  soft: 'flower-outline',
  energetic: 'flash-outline',
  cinema: 'film-outline',
  retro: 'game-controller-outline',
};

/** Couleurs du thème qui habillent chaque style (fond doux, couleur forte). */
export function styleColors(id: MontageStyleId, colors: ThemeColors): { soft: string; strong: string } {
  switch (id) {
    case 'soft':
      return { soft: colors.accentSoft, strong: colors.accent };
    case 'energetic':
      return { soft: colors.warningSoft, strong: colors.warning };
    case 'cinema':
      return { soft: colors.primarySoft, strong: colors.primary };
    default:
      return { soft: colors.privateSoft, strong: colors.private };
  }
}

export function styleName(id: MontageStyleId | null): string {
  return id ? t(`montage.studio.styles.${id}`) : t('montage.studio.custom');
}

export function styleHint(id: MontageStyleId): string {
  return t(`montage.studio.styles.${id}Hint`);
}

export function musicMeta(track: MontageMusicTrack): string {
  return t('montage.studio.music.meta', {
    mood: t(`montage.studio.music.moods.${track.mood}`),
    tempo: t(`montage.studio.music.tempo.${tempoOf(track.bpm)}`),
    bpm: track.bpm,
  });
}

export function musicName(id: string | null): string {
  return findMusic(id)?.title ?? t('montage.studio.music.none');
}

/** « 3 s », « 2,5 s ». */
export function secondsLabel(ms: number): string {
  const value = Math.round(ms / 100) / 10;
  return t('montage.studio.transitions.seconds', { value: String(value).replace('.', ',') });
}
