import { router } from 'expo-router';
import { View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { haversineMeters } from '@/domain/itinerary';
import { trailCells, type TrailKind } from '@/domain/trails';
import { t } from '@/i18n';
import { useNordicAreas, useTrailIndex } from '@/services/trails';
import { StickerTile, useTheme } from '@/ui';

import { TRAIL_LOOK, trailListPath } from './trailLook';

/** Un domaine de ski de fond plus loin que ça n'est plus « autour ». */
const NORDIC_KM = 60;

/** Dans « Nature » et « Neige » : les itinéraires autour de l'endroit regardé. Rien s'il n'y en a pas par ici. */
export function TrailEntry({ kinds, place, point, mine = false, tripId }: { kinds: readonly TrailKind[]; place: string; point: GeoPoint; mine?: boolean; tripId: string }) {
  const { spacing } = useTheme();
  const { data: index } = useTrailIndex();
  const { data: areas } = useNordicAreas(kinds.includes('nordic'));
  if (!index) return null;
  const shown = kinds.filter((kind) => (kind === 'nordic' ? !!areas?.some((area) => haversineMeters(area.point, point) < NORDIC_KM * 1000) : trailCells(point, 25, index.cells).length > 0));
  if (!shown.length) return null;
  return (
    <View style={{ gap: spacing.md }} testID="trail-entry">
      {shown.map((kind) => (
        <StickerTile
          key={kind}
          wide
          label={t(`trails.kinds.${kind}`)}
          hint={mine ? t('trails.aroundMe') : t('trails.around', { place })}
          colors={TRAIL_LOOK[kind].colors}
          sticker={TRAIL_LOOK[kind].sticker}
          onPress={() => router.push(trailListPath(kind, mine ? { name: '', point, mine: true } : { name: place, point }, tripId))}
          testID={`trail-entry-${kind}`}
        />
      ))}
    </View>
  );
}
