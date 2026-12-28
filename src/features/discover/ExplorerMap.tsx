import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { searchRanked, type FamilyKey } from '@/domain/families';
import type { EarthPadding, EarthPin } from '@/earth/protocol';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle } from '@/features/earth/earthMapTypes';
import { frameOfPoints } from '@/features/earth/frames';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { MapButtons } from '@/features/earth/MapButtons';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { elevation, globeColors, Text, useSafeInsets, useTheme } from '@/ui';

import { placePath } from './discoverDisplay';
import { DiscoverSchema } from './DiscoverSchema';
import { FAMILY_LOOKS, searchWords } from './explore';
import { FamilyPills } from './FamilyPills';
import { PlacePoster } from './PlacePoster';
import { PlaceSearchField } from './PlaceSearchField';
import { RoundIcon, WishesHeart } from './RoundIcon';
import type { Explorer } from './useExplorer';

const CARD = { width: 236, height: 142 } as const;
const GAP = 12;
/** Une carte en bas pour chaque épingle : au-delà, on cherche ou on change de famille. */
const MOST = 40;

export interface ExplorerMapProps {
  ctx: TripContext;
  explorer: Explorer;
  query: string;
  onQuery: (text: string) => void;
  onTiles: () => void;
}

/** Explorer sur la carte : la ville en 3D, une famille à la fois, et ses lieux à faire défiler en bas. */
export function ExplorerMap({ ctx, explorer, query, onQuery, onTiles }: ExplorerMapProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const insets = useSafeInsets();
  const { anchor, families, ranked, placesOf, reachKm, wishCount } = explorer;
  const map = useRef<EarthMapHandle>(null);
  const strip = useRef<ComponentRef<typeof FlatList<Explorer['ranked'][number]>>>(null);
  const [family, setFamily] = useState<FamilyKey | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [topHeight, setTopHeight] = useState(insets.top + 116);
  const [flat, setFlat] = useState(false);
  const searching = query.trim().length > 1;
  const current = family && families.includes(family) ? family : (families[0] ?? null);
  // Une nouvelle liste recadre la carte : elle ne change que si l'on change de famille ou de mots.
  const shown = useMemo(
    () => (searching ? searchRanked(ranked, query, searchWords) : current ? placesOf(current) : []).slice(0, MOST),
    // `placesOf` ne dépend que de `ranked`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searching, query, current, ranked],
  );
  const pins = useMemo<EarthPin[]>(
    () => [
      ...(anchor ? [{ id: 'center', lon: anchor.longitude, lat: anchor.latitude, color: globeColors.pins.step, icon: 'home', label: anchor.label, weight: 5000 }] : []),
      ...shown.map(({ place }, index) => ({
        id: place.id,
        lon: place.longitude,
        lat: place.latitude,
        color: place.id === selectedId ? colors.accent : colors.primary,
        icon: current && !searching ? FAMILY_LOOKS[current].icon : 'location',
        label: place.name,
        // Les mieux classés pour le gang gagnent quand la place manque ; celui qu'on regarde, toujours.
        weight: place.id === selectedId ? 4000 : 1000 - index,
      })),
    ],
    [anchor, shown, selectedId, colors.accent, colors.primary, current, searching],
  );
  // On s'ouvre au cœur de la ville : le haut de la liste, sans le quart le plus éloigné (il reste à un geste).
  const frame = useMemo(() => {
    if (!anchor) return undefined;
    const top = shown.slice(0, 12).sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
    return frameOfPoints([anchor, ...top.slice(0, Math.max(3, Math.ceil(top.length * 0.75))).map((entry) => entry.place)], { maxZoom: 15.4 });
  }, [anchor, shown]);
  // La carte s'ouvre sur ce cadre-là, puis elle vole vers les suivants.
  const [opening] = useState(frame);
  const [initial] = useState(() => ({ lon: anchor?.longitude ?? 0, lat: anchor?.latitude ?? 0, zoom: 13 }));
  const framed = useRef(frame);
  useEffect(() => {
    if (framed.current === frame) return;
    framed.current = frame;
    if (frame) map.current?.fit(frame, 800);
  }, [frame]);
  const padding = useMemo<EarthPadding>(() => ({ top: topHeight, right: 0, bottom: CARD.height + spacing.xl, left: 0 }), [topHeight, spacing.xl]);
  if (!anchor) return null;

  const pickFamily = (key: FamilyKey) => {
    setFamily(key);
    setSelectedId(null);
    onQuery('');
    strip.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const pick = (id: string) => {
    const index = shown.findIndex((entry) => entry.place.id === id);
    if (id === 'center') return;
    haptics.selection();
    setSelectedId(id);
    if (index >= 0) strip.current?.scrollToOffset({ offset: index * (CARD.width + GAP), animated: true });
  };
  const open = (id: string) => router.push(placePath(ctx.tripId, id, anchor.key));

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} testID="explore-map-screen">
      <View style={StyleSheet.absoluteFill}>
        <MapBoundary fallback={null} onError={() => setFlat(true)}>
          <EarthMap
            ref={map}
            initial={initial}
            frame={opening}
            pins={pins}
            padding={padding}
            selectedId={selectedId}
            clusterRadius={34}
            onPin={pick}
            onPress={() => setSelectedId(null)}
            onFallback={setFlat}
            fallback={null}
            style={styles.fill}
            testID="explore-map"
          />
        </MapBoundary>
      </View>
      {flat ? (
        <View style={{ position: 'absolute', top: topHeight + spacing.sm, left: spacing.lg, right: spacing.lg }}>
          <DiscoverSchema center={anchor} centerLabel={anchor.label} radiusKm={reachKm} places={shown} height={320} onOpen={open} testID="explore-map-plan" />
        </View>
      ) : (
        <View style={[styles.floating, { right: spacing.md, top: topHeight + spacing.xs }]} pointerEvents="box-none">
          <MapButtons buttons={[{ icon: 'scan-outline', label: t('discover.explore.recenter'), onPress: () => frame && map.current?.fit(frame, 800), testID: 'explore-map-recenter' }]} />
        </View>
      )}
      <View style={[styles.floating, styles.wide, { bottom: spacing.md }]} pointerEvents="box-none">
        {shown.length > 0 ? (
          <FlatList
            ref={strip}
            horizontal
            data={shown}
            extraData={selectedId}
            keyExtractor={(entry) => entry.place.id}
            getItemLayout={(_data, index) => ({ length: CARD.width + GAP, offset: spacing.lg + index * (CARD.width + GAP), index })}
            renderItem={({ item }) => (
              <View style={{ marginRight: GAP }}>
                <PlacePoster entry={item} width={CARD.width} height={CARD.height} selected={item.place.id === selectedId} onPress={() => open(item.place.id)} testID={`map-place-${item.place.id}`} />
              </View>
            )}
            initialNumToRender={3}
            maxToRenderPerBatch={4}
            windowSize={3}
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            snapToInterval={CARD.width + GAP}
            decelerationRate="fast"
            accessibilityLabel={t('discover.screen.suggestions')}
            contentContainerStyle={{ paddingLeft: spacing.lg, paddingRight: spacing.lg - GAP, paddingVertical: 4 }}
            testID="explore-map-strip"
          />
        ) : (
          <View style={[elevation(theme, 'md'), { marginHorizontal: spacing.lg, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface }]} testID="explore-map-empty">
            <Text variant="callout" align="center">
              {t(searching ? 'discover.explore.nothing' : 'discover.screen.empty')}
            </Text>
          </View>
        )}
      </View>
      <View style={[styles.floating, styles.wide, { top: 0, paddingTop: insets.top + spacing.sm, gap: spacing.sm }]} onLayout={(event) => setTopHeight(Math.round(event.nativeEvent.layout.height))} pointerEvents="box-none">
        <View style={[styles.row, { paddingHorizontal: spacing.lg, gap: spacing.sm }]}>
          <View style={[styles.flex, elevation(theme, 'sm'), { backgroundColor: colors.surface, borderRadius: radius.md }]}>
            <PlaceSearchField value={query} onChange={onQuery} />
          </View>
          <RoundIcon icon="grid-outline" onPress={onTiles} accessibilityLabel={t('discover.explore.toTiles')} testID="explore-tiles" />
          <WishesHeart tripId={ctx.tripId} count={wishCount} />
        </View>
        <FamilyPills families={families} value={searching ? null : current} onChange={(key) => key && pickFamily(key as FamilyKey)} testID="map-family" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  floating: { position: 'absolute' },
  wide: { left: 0, right: 0 },
});
