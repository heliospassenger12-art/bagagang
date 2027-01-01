import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { pairs } from '@/domain/pairs';
import type { PlacePhoto } from '@/domain/placePhotos';
import { TRAIL_CONTINENTS, TRAIL_KINDS, type TrailIndex, type TrailKind, type TrailTops } from '@/domain/trails';
import { t } from '@/i18n';
import { useTrailIndex, useTrailTops } from '@/services/trails';
import { EmptyState, FramedTile, InfoButton, Screen, ScreenHeader, useTheme } from '@/ui';

import { TRAIL_LOOK, trailListPath, type TrailParams } from './trailLook';
import { TrailPicture } from './TrailPicture';
import { TrailResults, TrailSearchField } from './TrailSearch';

/** La photo d'un genre : celle du plus réputé. */
function coverOf(kind: TrailKind, index: TrailIndex, tops: TrailTops): { photo: PlacePhoto | null; shape?: string } {
  if (kind === 'trek') return { photo: index.treks.find(({ photo }) => photo)?.photo ?? null };
  if (kind === 'nordic') return { photo: null };
  const first = (kind === 'walk' ? tops.walks : tops.skitours)[0];
  return { photo: first?.photo ?? null, shape: first?.shape };
}

/** « Sentiers et neige » : une recherche, et quatre images. */
export function TrailsScreen() {
  const { tripId } = useLocalSearchParams<TrailParams>();
  const { colors, spacing } = useTheme();
  const index = useTrailIndex();
  const tops = useTrailTops('FR');
  const [typed, setTyped] = useState('');
  const searching = typed.trim().length > 1;
  const wide = useTrailTops(searching ? 'europe' : null);
  const zones = useMemo(() => [...TRAIL_CONTINENTS, ...(index.data?.countries.keys() ?? ['FR'])], [index.data]);
  const trails = useMemo(() => [tops.data, wide.data].flatMap((one) => (one ? [...one.walks, ...one.skitours] : [])), [tops.data, wide.data]);
  const look = TRAIL_LOOK.walk;
  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          large={!searching}
          colors={look.colors}
          sticker={look.sticker}
          title={t('trails.title')}
          subtitle={searching ? undefined : t('trails.pick')}
          back={searching ? () => setTyped('') : true}
          right={<InfoButton title={t('trails.title')} lines={[t('trails.info.data'), t('trails.info.fame'), t('trails.info.help')]} testID="trails-info" />}
        />
      }
      testID="trails-screen">
      <View style={{ gap: spacing.md, paddingBottom: spacing.xxl }}>
        <TrailSearchField value={typed} onChange={setTyped} />
        {searching ? (
          <TrailResults text={typed} zones={zones} treks={index.data?.treks} trails={trails} tripId={tripId} onTown={(place) => router.push(trailListPath('walk', place, tripId))} onZone={(zone) => router.push(trailListPath('walk', null, tripId, zone))} />
        ) : index.data && tops.data ? (
          pairs([...TRAIL_KINDS]).map((line, row) => (
            <View key={row} style={[styles.line, { gap: spacing.md }]}>
              {line.map((kind, column) =>
                kind ? (
                  <FramedTile key={kind} label={t(`trails.kinds.${kind}`)} hint={t(`trails.hints.${kind}`)} lines={2} colors={TRAIL_LOOK[kind].colors} previewHeight={128} onPress={() => router.push(trailListPath(kind, null, tripId))} testID={`trails-${kind}`}>
                    <TrailPicture {...coverOf(kind, index.data!, tops.data!)} icon={TRAIL_LOOK[kind].icon} colors={TRAIL_LOOK[kind === 'nordic' ? 'skitour' : 'nordic'].colors} tilt={(row + column) % 2 ? 1.5 : -1.5} />
                  </FramedTile>
                ) : null,
              )}
            </View>
          ))
        ) : index.failed || tops.failed ? (
          <EmptyState sticker="beacon" title={t('trails.offline')} actionLabel={t('trails.retry')} onAction={() => {
              index.retry();
              tops.retry();
            }}
            testID="trails-offline"
          />
        ) : (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('trails.loading')} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ line: { flexDirection: 'row' } });
