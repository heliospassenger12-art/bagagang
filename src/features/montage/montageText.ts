/** Phrases des montages construites à partir du dictionnaire (états, formats, compteurs, prénoms). */
import { clockDuration, countKinds, estimateDurationMs, shortDestination } from '@/domain/montage';
import { filmDurationMs } from '@/domain/montageEdit';
import type { MediaItem, Montage, MontageFormat, MontageStatus, Trip } from '@/domain/types';
import { dePrefix } from '@/features/albums/albumModel';
import { t, tn, type TKey } from '@/i18n';
import type { IconName, Tone } from '@/ui';

const STATUS_LABELS: Record<MontageStatus, TKey> = {
  draft: 'montage.status.draft',
  exported: 'montage.status.exported',
  done: 'montage.status.done',
};

export const STATUS_ICONS: Record<MontageStatus, IconName> = {
  draft: 'create-outline',
  exported: 'images-outline',
  done: 'checkmark-circle',
};

export const STATUS_TONES: Record<MontageStatus, Tone> = {
  draft: 'neutral',
  exported: 'accent',
  done: 'success',
};

export function statusLabel(status: MontageStatus): string {
  return t(STATUS_LABELS[status] ?? STATUS_LABELS.draft);
}

const FORMAT_LABELS: Record<MontageFormat, { label: TKey; hint: TKey }> = {
  '9:16': { label: 'montage.formats.vertical', hint: 'montage.formats.verticalHint' },
  '1:1': { label: 'montage.formats.square', hint: 'montage.formats.squareHint' },
  '16:9': { label: 'montage.formats.horizontal', hint: 'montage.formats.horizontalHint' },
};

export const FORMAT_ICONS: Record<MontageFormat, IconName> = {
  '9:16': 'phone-portrait-outline',
  '1:1': 'square-outline',
  '16:9': 'phone-landscape-outline',
};

export function formatLabel(format: MontageFormat): string {
  return t((FORMAT_LABELS[format] ?? FORMAT_LABELS['9:16']).label);
}

export function formatHint(format: MontageFormat): string {
  return t((FORMAT_LABELS[format] ?? FORMAT_LABELS['9:16']).hint);
}

/** Titre proposé à la création : « Souvenirs de Rome », « Souvenirs d’Amsterdam ». */
export function defaultMontageTitle(trip: Pick<Trip, 'destination' | 'name'>): string {
  const place = shortDestination(trip.destination) || trip.name.trim();
  return t('montage.form.defaultTitle', { de: dePrefix(place), place });
}

/** « 12 médias · environ 0:45 », ou « Aucun média ». */
export function selectionSummary(
  items: readonly MediaItem[],
  montage?: Pick<Montage, 'title' | 'intro' | 'mediaIds'> & { edit?: unknown },
): string {
  if (items.length === 0) return t('montage.empty');
  // Avec le montage : la durée du film joué (réglages compris) ; sinon une estimation simple.
  const duration = clockDuration(montage ? filmDurationMs(montage, items) : estimateDurationMs(items));
  return `${tn('montage.count.media', items.length)} · ${t('montage.duration', { duration })}`;
}

/** « 9 photos · 3 vidéos ». */
export function kindsSummary(items: readonly Pick<MediaItem, 'kind'>[]): string {
  const { photos, videos } = countKinds(items);
  const parts: string[] = [];
  if (photos > 0) parts.push(tn('montage.count.photos', photos));
  if (videos > 0) parts.push(tn('montage.count.videos', videos));
  return parts.join(' · ');
}

/** « Photo », « Vidéo · 0:07 ». */
export function mediaKindLabel(media: Pick<MediaItem, 'kind' | 'durationMs'>): string {
  if (media.kind !== 'video') return t('montage.item.photo');
  const duration = clockDuration(media.durationMs);
  return duration ? t('montage.item.videoWithDuration', { duration }) : t('montage.item.video');
}

/** « Léa », « Léa et Malik », « Léa, Malik et Chloé ». */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')}${t('montage.consent.and')}${names[names.length - 1]}`;
}

/** « J’ai l’accord de Léa et Malik », « J’ai l’accord d’Hugo ». */
export function consentLabel(names: readonly string[]): string {
  return t('montage.consent.confirm', { de: dePrefix(names[0] ?? ''), names: joinNames(names) });
}

/** « Montage de Léa », « Montage d’Hugo ». */
export function ownerLine(name: string): string {
  return t('montage.list.ownerLine', { de: dePrefix(name), name });
}

export { dePrefix };
