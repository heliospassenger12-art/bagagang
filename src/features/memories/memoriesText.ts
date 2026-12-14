/** Phrases de l'espace « Souvenirs » construites à partir du dictionnaire. */
import type { MemoryCounts, MemoryFilter } from '@/domain/memories';
import { t, tn, type TKey } from '@/i18n';
import type { IconName } from '@/ui';

/** « 2 cartes postales · 3 vidéos · 2 albums · 14 photos » (les zéros sont passés sous silence). */
export function countsLine(counts: MemoryCounts): string {
  const parts: string[] = [];
  if (counts.postcards > 0) parts.push(tn('memories.counts.postcards', counts.postcards));
  if (counts.videos > 0) parts.push(tn('memories.counts.videos', counts.videos));
  if (counts.albums > 0) parts.push(tn('memories.counts.albums', counts.albums));
  if (counts.photos > 0) parts.push(tn('memories.counts.photos', counts.photos));
  return parts.length > 0 ? parts.join(' · ') : t('memories.counts.none');
}

export interface FilterMeta {
  label: TKey;
  icon: IconName;
}

/** Libellé et icône de chaque filtre. */
export const FILTER_META: Record<MemoryFilter, FilterMeta> = {
  all: { label: 'memories.filters.all', icon: 'sparkles-outline' },
  postcards: { label: 'memories.filters.postcards', icon: 'mail-outline' },
  videos: { label: 'memories.filters.videos', icon: 'videocam-outline' },
  albums: { label: 'memories.filters.albums', icon: 'images-outline' },
  favorites: { label: 'memories.filters.favorites', icon: 'heart-outline' },
};
