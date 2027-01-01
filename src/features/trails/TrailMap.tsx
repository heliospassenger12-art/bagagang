import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { EarthLine, EarthLook, EarthPin } from '@/earth/protocol';
import { EarthCard } from '@/features/earth/EarthCard';
import { t } from '@/i18n';
import { SegmentedControl, Text, useTheme } from '@/ui';

const MAP = 320;
type Look = Exclude<EarthLook, 'photo'>;

/** Le parcours sur la vraie carte : celle de l'IGN, celle des pentes et de la neige, ou la Terre en 3D. */
export function TrailMap({ name, lines, pins, snow = false }: { name: string; lines: readonly EarthLine[]; pins: readonly EarthPin[]; snow?: boolean }) {
  const { spacing } = useTheme();
  const [look, setLook] = useState<Look>(snow ? 'snow' : 'topo');
  const frame = useMemo(() => {
    const points = lines.flatMap((line) => line.points);
    const every = Math.max(1, Math.floor(points.length / 200));
    return { points: points.filter((_, index) => index % every === 0), maxZoom: 15 };
  }, [lines]);
  const looks: Look[] = snow ? ['snow', 'topo', 'drawn'] : ['topo', 'drawn'];
  return (
    <View style={{ gap: spacing.sm }}>
      <SegmentedControl options={looks.map((value) => ({ value, label: t(`trails.looks.${value}`) }))} value={look} onChange={setLook} accessibilityLabel={t('trails.looksA11y')} testID="trail-look" />
      <EarthCard height={MAP} shared frame={frame} lines={lines} pins={pins} clusterRadius={30} look={look} buildings={look === 'drawn'} fallback={null} accessibilityLabel={t('trails.mapA11y', { name })} testID="trail-map" />
      {look === 'snow' ? (
        <Text variant="caption" tone="secondary">
          {t('trails.steep')}
        </Text>
      ) : null}
    </View>
  );
}
