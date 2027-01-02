import type { ImageSourcePropType } from 'react-native';

import { KIND_ART } from '@/data/kindArt';
import type { DatedHappening, Happening, HappeningKind } from '@/domain/agenda';
import { diffDays, formatDateRange, formatDayShort } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { sportLabel } from '@/features/stay/stayDisplay';
import { t, tn } from '@/i18n';
import type { GlobePinColor, IconName } from '@/ui';

/** L'icône et la couleur de chaque genre : les mêmes sur l'épingle et sur sa pastille. */
export const HAPPENING_ICONS: Record<HappeningKind, IconName> = {
  match: 'trophy',
  concert: 'musical-notes',
  show: 'ticket',
  festival: 'sparkles',
  party: 'balloon',
  expo: 'color-palette',
  market: 'basket',
  visit: 'walk',
  other: 'calendar',
};
export const HAPPENING_COLORS: Record<HappeningKind, GlobePinColor> = {
  match: 'nature',
  concert: 'museums',
  show: 'out',
  festival: 'idea',
  party: 'fun',
  expo: 'water',
  market: 'food',
  visit: 'step',
  other: 'mixed',
};

const ART: Record<HappeningKind, string> = { match: 'stadium', concert: 'concert', show: 'theatre', festival: 'balloon', party: 'experience', expo: 'museum', market: 'market', visit: 'guidedHike', other: 'artsCentre' };

/** Petit dessin de la ligne : celui du sport, sinon celui du genre. Le football a son stade ; un sport que la source ne dit pas n'a pas de dessin. */
export function happeningArt({ kind, sport }: Pick<Happening, 'kind' | 'sport'>): ImageSourcePropType | undefined {
  if (kind === 'match' && !sport) return undefined;
  const own = sport && sport !== 'football' ? KIND_ART[`sport${sport[0]!.toUpperCase()}${sport.slice(1)}`]?.[0]?.mini : undefined;
  return own ?? KIND_ART[ART[kind]]?.[0]?.mini;
}

/** Le mot en gras : « Rugby », « Concert ». Un match dont le sport n'est pas écrit reste « Sport ». */
export const happeningKind = ({ kind, sport }: Pick<Happening, 'kind' | 'sport'>): string => (sport ? sportLabel(sport) : t(`agenda.kind.${kind}`));

/** Quand : le jour, la période, ou ce que l'on sait seulement d'habitude. */
export function happeningWhen({ span: [first, last], more, time, when, habit }: Pick<DatedHappening, 'span' | 'more' | 'time' | 'when' | 'habit'>, start: ISODate): string {
  const day = formatDayShort(first);
  if (when === 'usual') return t('agenda.usual', { period: habit ?? formatDateRange(first, last) });
  if (when === 'maybe') {
    if (first === last) return t('stay.matches.unsure', { day });
    return t(diffDays(first, last) === 1 ? 'stay.matches.either' : 'stay.matches.range', { first: day, last: formatDayShort(last) });
  }
  const shown = first === last ? [day, time].filter(Boolean).join(' · ') : first < start ? t('agenda.until', { day: formatDayShort(last) }) : t('stay.matches.range', { first: day, last: formatDayShort(last) });
  return more > 0 ? `${shown} · ${tn('agenda.more', more)}` : shown;
}
