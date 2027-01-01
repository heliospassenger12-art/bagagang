import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { pairs } from '@/domain/pairs';
import { isTrailContinent, isTrailKind, isTrailZone, mixCountries, TRAIL_CONTINENTS, type Trail, type TrailContinent, type TrailKind, type TrailZone } from '@/domain/trails';
import { ChipScroller } from '@/features/discover/ChipScroller';
import { KindPill } from '@/features/discover/KindPill';
import { useMyPosition } from '@/features/discover/phoneMemory';
import { useAroundMe } from '@/features/discover/useAroundMe';
import { t, tn } from '@/i18n';
import { useNordicAreas, usePointOf, useTrailIndex, useTrailsAround, useTrailTops } from '@/services/trails';
import { Button, Card, EmptyState, InfoButton, Screen, ScreenHeader, SectionHeader, SelectRow, Sheet, Text, useTheme } from '@/ui';

import { TRAIL_LOOK, trailListPath, trailMinutes, zoneName, type TrailParams, type TrailPlace } from './trailLook';
import { TrailResults, TrailSearchField } from './TrailSearch';
import { TrailTile, type TrailEntry } from './TrailTile';

/** Jusqu'où l'on cherche autour d'une ville, puis « Voir plus loin ». */
const REACH = { walk: [25, 50], skitour: [30, 60], trek: [80, 160], nordic: [60, 120] } as const;
const PAGE = 24;

const WALKS = [
  { key: 'all', icon: 'apps', keep: () => true },
  { key: 'short', icon: 'time-outline', keep: (trail: Trail) => trailMinutes(trail) <= 120 },
  { key: 'half', icon: 'partly-sunny-outline', keep: (trail: Trail) => trailMinutes(trail) > 120 && trailMinutes(trail) <= 255 },
  { key: 'day', icon: 'sunny-outline', keep: (trail: Trail) => trailMinutes(trail) > 255 },
] as const;
const CLIMBS = [
  { key: 'all', icon: 'apps', keep: () => true },
  { key: 'low', icon: 'trending-up-outline', keep: (trail: Trail) => trail.up < 800 },
  { key: 'mid', icon: 'triangle-outline', keep: (trail: Trail) => trail.up >= 800 && trail.up <= 1200 },
  { key: 'high', icon: 'flag-outline', keep: (trail: Trail) => trail.up > 1200 },
] as const;

/** Une liste : les plus réputés d'un pays (la France d'abord) ou d'un continent, ou ce qu'il y a autour d'une ville. */
export function TrailListScreen() {
  const params = useLocalSearchParams<TrailParams>();
  const kind: TrailKind = isTrailKind(params.kind) ? params.kind : 'walk';
  const point = usePointOf(params.lat, params.lon);
  const me = useCurrentUser();
  const mine = useMyPosition(me?.id ?? '');
  const place = useMemo<TrailPlace | null>(
    () => (params.near === 'me' ? mine && { name: t('trails.me'), point: mine, mine: true } : point && { name: params.place ?? '', point }),
    [mine, params.near, params.place, point],
  );
  const zone: TrailZone = isTrailZone(params.zone) ? params.zone : 'FR';
  return <List key={`${kind}-${zone}-${params.near}-${params.lat}-${params.lon}`} kind={kind} zone={zone} place={place} tripId={params.tripId} />;
}

function List({ kind, zone, place, tripId }: { kind: TrailKind; zone: TrailZone; place: TrailPlace | null; tripId?: string }) {
  const { colors, spacing } = useTheme();
  const look = TRAIL_LOOK[kind];
  const index = useTrailIndex();
  const [wide, setWide] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [filter, setFilter] = useState('all');
  const [choosing, setChoosing] = useState(false);
  const reach = REACH[kind][wide ? 1 : 0];
  const detailed = kind === 'walk' || kind === 'skitour';
  const tops = useTrailTops(detailed && !place ? zone : null);
  const nordic = useNordicAreas(kind === 'nordic');
  const around = useTrailsAround(detailed ? (place?.point ?? null) : null, reach);

  const entries = useMemo<TrailEntry[] | null>(() => {
    if (detailed && place) return around.data && around.data.filter(({ trail }) => trail.kind === kind).map(({ trail, away }) => ({ kind: 'trail', item: trail, away }));
    if (detailed) return tops.data && (kind === 'walk' ? tops.data.walks : tops.data.skitours).map((item) => ({ kind: 'trail', item }));
    const lands = isTrailContinent(zone) ? (index.data?.zones.get(zone) ?? []) : [zone];
    const near = <T,>(items: readonly T[], at: (item: T) => GeoPoint, countriesOf: (item: T) => readonly string[]) =>
      place
        ? items.map((item) => ({ item, away: haversineMeters(place.point, at(item)) })).filter(({ away }) => away <= reach * 1000).sort((a, b) => a.away - b.away)
        : items.filter((item) => countriesOf(item).some((one) => lands.includes(one))).map((item) => ({ item, away: undefined }));
    if (kind === 'trek') return index.data && near(isTrailContinent(zone) ? mixCountries(index.data.treks) : index.data.treks, (item) => item.start, (item) => item.countries).map((one) => ({ kind: 'trek', ...one }));
    return index.data && nordic.data && near(nordic.data, (item) => item.point, (item) => [item.country]).map((one) => ({ kind: 'nordic', ...one }));
  }, [around.data, detailed, index.data, kind, nordic.data, place, reach, tops.data, zone]);

  // Par continent, les pays où il y a de quoi faire : la France d'abord, puis par ordre alphabétique.
  const zones = useMemo<ZoneList>(
    () =>
      TRAIL_CONTINENTS.map((continent): ZoneList[number] => {
        const lands = (index.data?.zones.get(continent) ?? []).filter((code) => code !== 'FR' && (index.data?.countries.get(code)?.[kind] ?? 0) > 0);
        return [continent, [...(continent === 'europe' ? ['FR'] : []), ...lands.sort((a, b) => zoneName(a).localeCompare(zoneName(b), 'fr'))]];
      }).filter(([, lands]) => lands.length > 0),
    [index.data, kind],
  );
  const choices = kind === 'walk' ? WALKS : CLIMBS;
  const keep = choices.find(({ key }) => key === filter)?.keep ?? choices[0].keep;
  const list = entries?.filter((entry) => entry.kind !== 'trail' || keep(entry.item)) ?? null;
  const failed = !list && (index.failed || around.failed || tops.failed || nordic.failed);
  const shown = list?.slice(0, limit) ?? [];
  const hero = shown[0] && shown[0].kind !== 'nordic' && shown[0].item.photo ? shown[0] : null;
  const rows = pairs(shown.slice(hero ? 1 : 0)).map((items, row) => ({ items, from: (hero ? 1 : 0) + row * 2 }));
  const placeName = place ? (place.mine ? t('trails.aroundMe') : t('trails.around', { place: place.name })) : zoneName(zone);
  const further = place && !wide ? t('trails.further', { km: REACH[kind][1] }) : null;

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          colors={look.colors}
          sticker={look.sticker}
          title={t(`trails.kinds.${kind}`)}
          subtitle={list ? (!place && detailed && list[0]?.kind === 'trail' && list[0].item.fame > 0 ? t('trails.famous') : tn(kind === 'nordic' ? 'trails.areas' : 'trails.count', list.length)) : undefined}
          back
          right={<InfoButton title={t(`trails.kinds.${kind}`)} lines={[t(`trails.info.${kind}`), t('trails.info.data'), ...(kind === 'walk' ? [t('trails.info.fame')] : []), t('trails.info.help')]} testID="trails-list-info" />}
        />
      }
      testID="trails-list">
      {!list ? (
        failed ? (
          <EmptyState
            sticker="beacon"
            title={t('trails.offline')}
            actionLabel={t('trails.retry')}
            onAction={() => {
              index.retry();
              around.retry();
              tops.retry();
              nordic.retry();
            }}
            testID="trails-list-offline"
          />
        ) : (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('trails.loading')} />
        )
      ) : (
        <FlatList
          data={rows}
          keyExtractor={({ items }) => items[0].item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
          ListHeaderComponent={
            <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
              <Button title={placeName} icon="location-outline" variant="secondary" onPress={() => setChoosing(true)} accessibilityLabel={t('trails.where', { place: placeName })} testID="trails-where" />
              {detailed ? (
                <ChipScroller accessibilityLabel={t(kind === 'walk' ? 'trails.filters' : 'trails.climbs')} testID="trails-filters">
                  {choices.map(({ key, icon }) => (
                    <KindPill
                      key={key}
                      label={t(`trails.${key}`)}
                      icon={icon}
                      colors={look.colors}
                      selected={filter === key}
                      onPress={() => {
                        setFilter(key);
                        setLimit(PAGE);
                      }}
                      testID={`trails-filter-${key}`}
                    />
                  ))}
                </ChipScroller>
              ) : null}
              {hero ? <TrailTile entry={hero} index={0} big tripId={tripId} /> : null}
            </View>
          }
          ListEmptyComponent={
            hero ? undefined : (
              <EmptyState
                sticker={look.sticker}
                title={entries?.length ? t('trails.noneFilter') : place ? t('trails.noneHere', { km: reach }) : t('trails.noneZone')}
                actionLabel={further ?? undefined}
                onAction={further ? () => setWide(true) : undefined}
                testID="trails-none"
              />
            )
          }
          renderItem={({ item: { items, from } }) => (
            <View style={[styles.line, { gap: spacing.md, paddingBottom: spacing.md }]}>
              <TrailTile entry={items[0]} index={from} tripId={tripId} />
              {items[1] ? <TrailTile entry={items[1]} index={from + 1} tripId={tripId} /> : <View style={styles.flex} />}
            </View>
          )}
          ListFooterComponent={
            list.length > limit ? (
              <Button title={t('trails.more')} variant="secondary" onPress={() => setLimit((count) => count + PAGE)} testID="trails-more" />
            ) : further && shown.length > 0 ? (
              <Button title={further} icon="expand-outline" variant="secondary" onPress={() => setWide(true)} testID="trails-further" />
            ) : undefined
          }
        />
      )}
      <PlaceSheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        zones={zones}
        colors={look.colors}
        chosen={place ? null : zone}
        onChoose={(next, land) => {
          setChoosing(false);
          router.replace(trailListPath(kind, next, tripId, land));
        }}
      />
    </Screen>
  );
}

type ZoneList = [continent: TrailContinent, lands: TrailZone[]][];

/** « Où ? » : une ville, ma position, ou un pays entier, rangé par continent. */
function PlaceSheet({ visible, onClose, zones, colors, chosen, onChoose }: { visible: boolean; onClose: () => void; zones: ZoneList; colors: { fill: string; ink: string }; chosen: TrailZone | null; onChoose: (place: TrailPlace | null, zone?: TrailZone) => void }) {
  const { spacing } = useTheme();
  const me = useCurrentUser();
  const [asked, setAsked] = useState(false);
  const [typed, setTyped] = useState('');
  const [looked, setLooked] = useState<TrailContinent | null>(null);
  const shown = zones.find(([continent, lands]) => (looked ? continent === looked : continent === chosen || (!!chosen && lands.includes(chosen)))) ?? zones[0];
  const every = useMemo(() => zones.flatMap(([continent, lands]) => [continent, ...lands]), [zones]);
  const mine = useMyPosition(me?.id ?? '');
  const position = useAroundMe(me?.id ?? '', () => setAsked(true));
  const go = (place: TrailPlace | null, zone?: TrailZone) => {
    setTyped('');
    setAsked(false);
    setLooked(null);
    onChoose(place, zone);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('trails.whereTitle')} scroll testID="trails-place">
      <View style={{ gap: spacing.md }}>
        <TrailSearchField value={typed} onChange={setTyped} />
        {typed.trim().length > 1 ? (
          <TrailResults text={typed} zones={every} onTown={go} onZone={(zone) => go(null, zone)} />
        ) : (
          <>
            {asked && mine ? (
              <Button title={t('trails.aroundMe')} icon="navigate-outline" onPress={() => go({ name: t('trails.me'), point: mine, mine: true })} fullWidth testID="trails-here" />
            ) : (
              <Button title={t('trails.me')} icon="locate-outline" variant="secondary" loading={position.busy} onPress={() => void position.locate()} fullWidth testID="trails-locate" />
            )}
            {position.trouble ? (
              <Text variant="footnote" tone="danger">
                {position.trouble}
              </Text>
            ) : null}
            <View>
              <SectionHeader title={t('trails.zoneList')} />
              <View style={{ paddingBottom: spacing.md }}>
                <ChipScroller accessibilityLabel={t('trails.continents')} selectedIndex={zones.findIndex((one) => one === shown)} testID="trails-continents">
                  {zones.map(([continent]) => (
                    <KindPill key={continent} label={zoneName(continent)} icon="globe-outline" colors={colors} selected={continent === shown?.[0]} onPress={() => setLooked(continent)} testID={`trails-continent-${continent}`} />
                  ))}
                </ChipScroller>
              </View>
              {shown ? (
                <Card padding="none" elevated={false}>
                  {[shown[0], ...shown[1]].map((zone) => (
                    <SelectRow key={zone} title={isTrailContinent(zone) ? t(`trails.wholes.${zone}`) : zoneName(zone)} selected={chosen === zone} onPress={() => go(null, zone)} testID={`trails-zone-${zone}`} />
                  ))}
                </Card>
              ) : null}
            </View>
          </>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ line: { flexDirection: 'row' }, flex: { flex: 1 } });
