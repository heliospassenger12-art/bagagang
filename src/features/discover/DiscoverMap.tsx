import { useMemo, useState } from 'react';

import { formatDistance } from '@/domain/itinerary';
import type { EarthPin } from '@/earth/protocol';
import { EarthCard } from '@/features/earth/EarthCard';
import { frameOfPoints } from '@/features/earth/frames';
import { MapCallout } from '@/features/earth/MapCallout';
import { placePin } from '@/features/earth/placePin';
import { t } from '@/i18n';
import { globeColors } from '@/ui';

import { kindLabel } from './discoverDisplay';
import { MAP_MAX_PINS, type DiscoverMapProps } from './discoverMapTypes';
import { DiscoverSchema } from './DiscoverSchema';
import { PlaceThumb } from './PlaceThumb';

const CENTER = 'center';

/**
 * Les suggestions sur la Terre en 3D : le point de départ, le cercle du rayon, et chaque lieu avec l'icône de
 * sa famille, comme sur le globe. Toucher une épingle montre le lieu, toucher la bulle ouvre sa fiche.
 */
export function DiscoverMap(props: DiscoverMapProps) {
  const { center, centerLabel, radiusKm, places, about, height, onOpen, onPlan, testID } = props;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shown = useMemo(() => places.slice(0, MAP_MAX_PINS), [places]);
  const pins = useMemo<EarthPin[]>(
    () => [
      { id: CENTER, lon: center.longitude, lat: center.latitude, color: globeColors.pins.step, icon: 'home', label: centerLabel, weight: 5000 },
      // Les mieux classés pour le groupe gagnent quand la place manque.
      ...shown.map((entry, index) => placePin(entry.place, 1000 - index)),
    ],
    [center.longitude, center.latitude, centerLabel, shown],
  );
  const circles = useMemo(() => [{ lon: center.longitude, lat: center.latitude, radiusKm, color: globeColors.pins.step }], [center.longitude, center.latitude, radiusKm]);
  // On s'ouvre au cœur de la ville : le haut de la liste, sans le quart le plus éloigné (il reste à un geste).
  const frame = useMemo(() => {
    const top = shown.slice(0, 12).sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
    return frameOfPoints([center, ...top.slice(0, Math.max(3, Math.ceil(top.length * 0.75))).map((entry) => entry.place)], { maxZoom: 15.4 });
  }, [center, shown]);
  const selected = shown.find((entry) => entry.place.id === selectedId) ?? null;

  return (
    <EarthCard
      height={height}
      shared
      frame={frame}
      about={[center.longitude, center.latitude, radiusKm, about].join()}
      pins={pins}
      circles={circles}
      clusterRadius={34}
      selectedId={selected ? selected.place.id : null}
      onPin={(id) => setSelectedId(id === CENTER || id === selectedId ? null : id)}
      onPress={() => setSelectedId(null)}
      card={
        selected ? (
          <MapCallout
            left={<PlaceThumb place={selected.place} size={52} />}
            title={selected.place.name}
            subtitle={[kindLabel(selected.place.kind, selected.place.topKind, selected.place.name), selected.distanceMeters === null ? null : formatDistance(selected.distanceMeters)].filter(Boolean).join(' · ')}
            onPress={() => onOpen(selected.place.id)}
            onClose={() => setSelectedId(null)}
            accessibilityLabel={t('discover.screen.openPlace', { name: selected.place.name })}
            testID="discover-map-place"
          />
        ) : null
      }
      onFallback={onPlan}
      fallback={<DiscoverSchema {...props} testID={testID && `${testID}-plan`} />}
      accessibilityLabel={t('discover.screen.mapA11y')}
      testID={testID}
    />
  );
}
