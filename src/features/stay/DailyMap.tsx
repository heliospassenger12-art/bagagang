import { useMemo, useState } from 'react';

import { formatDistance } from '@/domain/itinerary';
import type { DailyPlace } from '@/domain/tripCatalog';
import { EarthCard } from '@/features/earth/EarthCard';
import { frameOfPoints } from '@/features/earth/frames';
import { MapCallout } from '@/features/earth/MapCallout';
import { t } from '@/i18n';

import { dailyPins, dailyPoints, START, type DailyGroupItems, type DailyStart } from './dailyLook';
import { hoursLabel, placeTitle } from './stayDisplay';

interface DailyMapProps {
  groups: readonly DailyGroupItems[];
  start: DailyStart | null;
  onGo: (item: DailyPlace) => void;
}

/** Les commerces sur la Terre en 3D ; toucher la bulle ouvre l'itinéraire. Sans 3D, la liste d'en dessous suffit. */
export function DailyMap({ groups, start, onGo }: DailyMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pins = useMemo(() => dailyPins(groups, start), [groups, start]);
  const frame = useMemo(() => frameOfPoints(dailyPoints(groups, start), { maxZoom: 15.6 }), [groups, start]);
  const selected = groups.flatMap(({ items }) => items).find((item) => item.place.id === selectedId) ?? null;
  if (!frame) return null;
  return (
    <EarthCard
      shared
      height={260}
      frame={frame}
      // Les adresses arrivent en plusieurs fois : une carte déjà bougée reste où elle est.
      about={start ? `${start.point.longitude},${start.point.latitude}` : ''}
      pins={pins}
      clusterRadius={30}
      selectedId={selected ? selectedId : null}
      onPin={(id) => setSelectedId(id === START || id === selectedId ? null : id)}
      onPress={() => setSelectedId(null)}
      card={
        selected ? (
          <MapCallout
            title={placeTitle(selected.place)}
            subtitle={[formatDistance(selected.distanceMeters), hoursLabel(selected.place)].filter(Boolean).join(' · ')}
            onPress={() => onGo(selected)}
            icon="navigate-outline"
            onClose={() => setSelectedId(null)}
            accessibilityLabel={t('stay.daily.goA11y', { name: placeTitle(selected.place) })}
            testID="daily-map-place"
          />
        ) : null
      }
      fallback={null}
      accessibilityLabel={t('stay.daily.mapA11y')}
      testID="daily-map"
    />
  );
}
