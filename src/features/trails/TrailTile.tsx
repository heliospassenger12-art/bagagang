import { router } from 'expo-router';

import type { NordicArea, Trail, Trek } from '@/domain/trails';
import { t, tn } from '@/i18n';
import { FramedTile, roundColor } from '@/ui';

import { kmText, nordicPath, plain, TRAIL_LOOK, trailHint, trailPath, trekPath } from './trailLook';
import { TrailPicture } from './TrailPicture';

/** Une ligne d'une liste, quel que soit son genre. `away` : mètres à vol d'oiseau. */
export type TrailEntry = ({ kind: 'trail'; item: Trail } | { kind: 'trek'; item: Trek } | { kind: 'nordic'; item: NordicArea }) & { away?: number };

const PICTURE = 112;

function read(entry: TrailEntry, tripId?: string) {
  const km = entry.away === undefined ? undefined : entry.away / 1000;
  const away = km !== undefined && km >= 1 ? t('trails.away', { km: plain(km) }) : '';
  if (entry.kind === 'trail') {
    const { item } = entry;
    return { name: item.name, hint: trailHint(item, km), photo: item.photo, shape: item.shape, look: TRAIL_LOOK[item.kind], path: trailPath(item, tripId) };
  }
  if (entry.kind === 'trek') {
    const { item } = entry;
    return { name: item.name, hint: [item.subtitle, kmText(item.km)].filter(Boolean).join(' · '), photo: item.photo, shape: item.shape, look: TRAIL_LOOK.trek, path: trekPath(item.id, tripId) };
  }
  const { item } = entry;
  return { name: item.name, hint: [away, item.named ? tn('trails.named', item.named) : ''].filter(Boolean).join(' · '), photo: null, shape: item.shape, look: TRAIL_LOOK.nordic, path: nordicPath(item.id, tripId) };
}

/** Un itinéraire : son image dans un cadre de couleur, son nom, sa longueur et son temps. */
export function TrailTile({ entry, index, big = false, tripId }: { entry: TrailEntry; index: number; big?: boolean; tripId?: string }) {
  const { name, hint, photo, shape, look, path } = read(entry, tripId);
  // Sans photo, l'image prend une autre couleur que son cadre.
  const colors = roundColor(index);
  return (
    <FramedTile
      label={name}
      hint={hint || undefined}
      hintLines={2}
      lines={2}
      colors={colors}
      full={big}
      previewHeight={big ? 196 : PICTURE}
      accessibilityLabel={t('trails.tileA11y', { name, facts: hint })}
      onPress={() => router.push(path)}
      testID={`trail-${entry.item.id}`}>
      <TrailPicture photo={photo} shape={shape} icon={look.icon} colors={roundColor(index + 3)} tilt={big ? 0 : index % 2 === 0 ? -1.5 : 1.5} big={big} />
    </FramedTile>
  );
}
