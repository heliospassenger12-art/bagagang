/**
 * Phrases françaises de l'écran de partage qui dépendent de nombres ou de
 * prénoms (« 2 photos sont de Léa », « 1 média exclu… »). Regroupées ici pour
 * que les composants restent simples et que ces accords soient testés.
 */
import type { MediaItem } from '@/domain/types';
import { t, tn } from '@/i18n';

import type { ConsentGroup, ExclusionSummary } from './shareSelection';

/** « Léa », « Léa et Malik », « Léa, Malik et Chloé ». */
export function joinNames(names: readonly string[], and: string = t('share.and')): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}

type GroupKind = 'Photos' | 'Videos' | 'Mixed';

function kindOf(photos: number, videos: number): GroupKind {
  if (videos === 0) return 'Photos';
  return photos === 0 ? 'Videos' : 'Mixed';
}

/** « 2 photos sont de Léa ». */
export function consentAuthorLine(group: ConsentGroup, name: string): string {
  const kind = kindOf(group.photos, group.videos);
  const count = group.photos + group.videos;
  if (kind === 'Mixed') return t('share.consent.authorMixed', { count, name });
  return tn(`share.consent.author${kind}`, count, { name });
}

function totals(groups: readonly ConsentGroup[]): { kind: GroupKind; count: number } {
  const photos = groups.reduce((sum, group) => sum + group.photos, 0);
  const videos = groups.reduce((sum, group) => sum + group.videos, 0);
  return { kind: kindOf(photos, videos), count: photos + videos };
}

/** « J’ai l’accord de Léa pour publier ces photos ». */
export function consentConfirmLabel(groups: readonly ConsentGroup[], names: string): string {
  const { kind, count } = totals(groups);
  if (kind === 'Mixed') return t('share.consent.confirmMixed', { names });
  return tn(`share.consent.confirm${kind}`, count, { names });
}

/** « Retirer ces photos ». */
export function consentRemoveLabel(groups: readonly ConsentGroup[]): string {
  const { kind, count } = totals(groups);
  if (kind === 'Mixed') return t('share.consent.removeMixed');
  return tn(`share.consent.remove${kind}`, count);
}

/** Une phrase par raison d'exclusion, la plus grave d'abord. */
export function excludedLines(summary: ExclusionSummary): string[] {
  const lines: string[] = [];
  if (summary.privateOfOther > 0) lines.push(tn('share.excluded.privateOfOther', summary.privateOfOther));
  if (summary.notVisible > 0) lines.push(tn('share.excluded.notVisible', summary.notVisible));
  if (summary.missing > 0) lines.push(tn('share.excluded.missing', summary.missing));
  return lines;
}

/** « Photo 2 sur 5 » (lu par VoiceOver et repris dans les messages d'erreur). */
export function mediaLabel(media: Pick<MediaItem, 'kind'>, index: number, total: number): string {
  return t(media.kind === 'video' ? 'share.selection.video' : 'share.selection.photo', {
    position: index + 1,
    total,
  });
}
