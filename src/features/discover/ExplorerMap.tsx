import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { cardInView } from '@/domain/cardInView';
import { isFamily, type ExploreKey } from '@/domain/families';
import type { RankedPlace } from '@/domain/places';
import type { SearchAnswer } from '@/domain/explorerSearch';
import type { EarthPadding, EarthPin } from '@/earth/protocol';
import { useSteady } from '@/features/common/useSteady';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle } from '@/features/earth/earthMapTypes';
import { frameOfPoints } from '@/features/earth/frames';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { MapButtons } from '@/features/earth/MapButtons';
import { useHeldFrame } from '@/features/earth/useHeldFrame';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { elevation, globeColors, Text, useSafeInsets, useTheme } from '@/ui';

import { placeIcon, placePath } from './discoverDisplay';
import { DiscoverSchema } from './DiscoverSchema';
import { FAMILY_LOOKS } from './explore';
import { FamilyPills } from './FamilyPills';
import { MapSearchButton } from './MapSearchButton';
import { PlacePoster } from './PlacePoster';
import { PlaceSearchField } from './PlaceSearchField';
import { RoundIcon, WishesHeart } from './RoundIcon';
import type { Explorer } from './useExplorer';
import { searchLine } from './usePlaceSearch';

const CARD = { width: 236, height: 142 } as const;
const GAP = 12;
const STEP = CARD.width + GAP;
/** Une carte en bas pour chaque épingle : au-delà, on cherche ou on change de famille. */
const MOST = 40;

export interface ExplorerMapProps {
  ctx: TripContext;
  explorer: Explorer;
  query: string;
  /** Ce que la recherche a trouvé ; `null` : rien n'est cherché. */
  answer: SearchAnswer | null;
  onQuery: (text: string) => void;
  onTiles: () => void;
  /** Ouverte depuis une liste (« À voir », « En ce moment »…) : ses lieux à elle, tels qu'elle les a triés. */
  listed?: { key: ExploreKey; places: RankedPlace[]; name?: string };
  /** Plein écran, sans la barre d'onglets en dessous. */
  bottom?: number;
}

/**
 * On s'ouvre au cœur de la ville : le haut de la liste, sans le quart le plus éloigné. Ces lieux-là passent aussi en
 * tête de la bande, pour que la première carte ait toujours son épingle à l'écran.
 */
function opened(list: Explorer['ranked']) {
  const top = list.slice(0, 12).sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
  const close = new Set(top.slice(0, Math.max(3, Math.ceil(top.length * 0.75))));
  return { shown: [...list.filter((entry) => close.has(entry)), ...list.filter((entry) => !close.has(entry))], near: [...close] };
}

/** Explorer sur la carte : la ville en 3D, une famille à la fois, et ses lieux à faire défiler en bas. */
export function ExplorerMap({ ctx, explorer, query, answer, onQuery, onTiles, listed, bottom = 0 }: ExplorerMapProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const insets = useSafeInsets();
  const { anchor, data, families, from, noDog, ranked, placesOf, reachKm, wishCount } = explorer;
  const map = useRef<EarthMapHandle>(null);
  const strip = useRef<ComponentRef<typeof FlatList<Explorer['ranked'][number]>>>(null);
  const [family, setFamily] = useState<ExploreKey | null>(listed?.key ?? null);
  const [chosenId, setSelectedId] = useState<string | null>(null);
  const { width: screenWidth } = useWindowDimensions();
  // Pendant que la bande défile toute seule vers une épingle touchée, les cartes qui passent ne comptent pas.
  const gliding = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(settle.current ?? undefined), []);
  const [topHeight, setTopHeight] = useState(insets.top + 116);
  const [flat, setFlat] = useState(false);
  const searching = answer !== null;
  // Rien d'exact : « Dans le même esprit », et on le dit.
  const alike = answer !== null && answer.found.length === 0 && answer.near.length > 0;
  const line = alike ? t('discover.search.near') : answer && answer.found.length > 0 ? searchLine(answer, noDog) : null;
  // La liste d'où l'on vient garde sa pastille, même si Explorer ne la montre pas.
  const pills = listed && !(families as ExploreKey[]).includes(listed.key) ? [listed.key, ...families] : families;
  const current = family && pills.includes(family) ? family : (pills[0] ?? null);
  const inList = (key: ExploreKey) => (key === listed?.key ? listed.places : isFamily(key) || !listed ? placesOf(key) : []);
  // Relue par la synchro avec les mêmes lieux, c'est la même liste : ni la bande ni la carte ne bougent.
  const { shown, near } = useSteady(
    useMemo(
      () => opened((answer ? (answer.found.length > 0 ? answer.found : answer.near) : current ? inList(current) : []).slice(0, MOST)),
      // `placesOf` ne dépend que de `ranked`.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [answer, current, ranked, listed?.places],
    ),
  );
  // Toujours un lieu mis en avant : le même corail sur sa carte et sur son épingle.
  const selectedId = shown.some((entry) => entry.place.id === chosenId) ? chosenId : (shown[0]?.place.id ?? null);
  const pins = useMemo<EarthPin[]>(
    () => [
      ...(anchor ? [{ id: 'center', lon: anchor.longitude, lat: anchor.latitude, color: globeColors.pins.step, icon: 'home', label: anchor.label, weight: 5000 }] : []),
      ...shown.map(({ place }, index) => ({
        id: place.id,
        lon: place.longitude,
        lat: place.latitude,
        color: place.id === selectedId ? colors.accent : colors.primary,
        // Une famille a son icône ; une liste mélangée (« Toutes les idées », les salles) montre le genre de chaque lieu.
        icon: searching || !current ? 'location' : isFamily(current) ? FAMILY_LOOKS[current].icon : placeIcon(place),
        label: place.name,
        // Les mieux classés pour le gang gagnent quand la place manque ; celui qu'on regarde, toujours.
        weight: place.id === selectedId ? 4000 : 1000 - index,
      })),
    ],
    [anchor, shown, selectedId, colors.accent, colors.primary, current, searching],
  );
  // Une autre famille ou d'autres mots recadrent la carte. Le reste (un ami ajoute une envie, le catalogue arrive) ne la reprend
  // pas à qui l'a déjà bougée ou fait défiler les lieux.
  const { frame, latest, setMoved } = useHeldFrame(
    useMemo(() => (anchor ? frameOfPoints([anchor, ...near.map((entry) => entry.place)], { maxZoom: 15.4 }) : undefined), [anchor, near]),
    `${anchor?.key}/${searching ? query.trim() : current}`,
  );
  // La carte s'ouvre sur ce cadre-là, puis elle vole vers les suivants.
  const [opening] = useState(frame);
  const [initial] = useState(() => ({ lon: anchor?.longitude ?? 0, lat: anchor?.latitude ?? 0, zoom: 13 }));
  const framed = useRef(frame);
  useEffect(() => {
    if (framed.current === frame) return;
    framed.current = frame;
    if (frame) map.current?.fit(frame, 800);
  }, [frame]);
  const padding = useMemo<EarthPadding>(() => ({ top: topHeight, right: 0, bottom: CARD.height + spacing.xl + bottom, left: 0 }), [topHeight, spacing.xl, bottom]);
  const once = (ms: number, then: () => void) => {
    clearTimeout(settle.current ?? undefined);
    settle.current = setTimeout(then, ms);
  };
  /** Amène une carte de lieu au milieu de l'écran. */
  const glideTo = (index: number, animated: boolean) => {
    gliding.current = true;
    once(500, () => (gliding.current = false));
    strip.current?.scrollToOffset({ offset: Math.max(0, spacing.lg + index * STEP - (screenWidth - CARD.width) / 2), animated });
  };
  // Autre liste (famille, recherche, lieux qui arrivent) : la bande suit le lieu mis en avant. Les mêmes lieux dans le même
  // ordre : elle ne bouge pas sous le doigt.
  const order = shown.map((entry) => entry.place.id).join();
  useEffect(() => {
    glideTo(Math.max(0, shown.findIndex((entry) => entry.place.id === selectedId)), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);
  if (!anchor) return null;

  /** La carte de lieu sous les yeux allume son épingle ; quand le doigt s'arrête, la ville glisse jusqu'à elle. */
  const onStrip = ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (gliding.current) return once(200, () => (gliding.current = false));
    const place = shown[cardInView(contentOffset.x, layoutMeasurement.width, contentSize.width, { first: spacing.lg, width: CARD.width, gap: GAP, count: shown.length })]?.place;
    if (!place) return;
    if (place.id !== selectedId) setSelectedId(place.id);
    setMoved(true);
    once(260, () => {
      const camera = map.current?.camera();
      if (camera) map.current?.fly({ ...camera, lon: place.longitude, lat: place.latitude }, { ms: 500 });
    });
  };
  const pickFamily = (key: ExploreKey) => {
    setFamily(key);
    setSelectedId(null);
    onQuery('');
    glideTo(0, false);
  };
  const pick = (id: string) => {
    const index = shown.findIndex((entry) => entry.place.id === id);
    if (id === 'center') return;
    haptics.selection();
    setSelectedId(id);
    setMoved(true);
    if (index >= 0) glideTo(index, true);
  };
  const open = (id: string) => router.push(placePath(ctx.tripId, id, anchor.key));
  const recenter = () => {
    setMoved(false);
    if (latest) map.current?.fit(latest, 800);
  };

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
            onCamera={(_camera, { byUser }) => byUser && setMoved(true)}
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
          <MapButtons buttons={[{ icon: 'scan-outline', label: t('discover.explore.recenter'), onPress: recenter, testID: 'explore-map-recenter' }]} />
        </View>
      )}
      <View style={[styles.floating, styles.wide, { bottom: spacing.md + bottom }]} pointerEvents="box-none">
        {line && shown.length > 0 ? (
          <View style={[elevation(theme, 'sm'), styles.line, { marginHorizontal: spacing.lg, marginBottom: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.lg, backgroundColor: colors.surface }]} testID="explore-map-line">
            <Text variant="caption" weight="medium" tone="secondary" numberOfLines={3}>
              {line}
            </Text>
          </View>
        ) : null}
        {shown.length > 0 ? (
          <FlatList
            ref={strip}
            horizontal
            data={shown}
            extraData={selectedId}
            keyExtractor={(entry) => entry.place.id}
            getItemLayout={(_data, index) => ({ length: STEP, offset: spacing.lg + index * STEP, index })}
            renderItem={({ item }) => (
              <View style={{ marginRight: GAP }}>
                <PlacePoster entry={item} width={CARD.width} height={CARD.height} selected={item.place.id === selectedId} from={from} onPress={() => open(item.place.id)} testID={`map-place-${item.place.id}`} />
              </View>
            )}
            initialNumToRender={3}
            maxToRenderPerBatch={4}
            windowSize={3}
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            onScroll={onStrip}
            scrollEventThrottle={32}
            onTouchStart={() => (gliding.current = false)}
            snapToInterval={STEP}
            decelerationRate="fast"
            accessibilityLabel={t('discover.screen.suggestions')}
            contentContainerStyle={{ paddingLeft: spacing.lg, paddingRight: spacing.lg - GAP, paddingVertical: 4 }}
            testID="explore-map-strip"
          />
        ) : (
          <View style={[elevation(theme, 'md'), { marginHorizontal: spacing.lg, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface }]} testID="explore-map-empty">
            <Text variant="callout" align="center">
              {t(answer?.outside ? 'discover.search.outside' : searching ? 'discover.explore.nothing' : 'discover.screen.empty')}
            </Text>
            {searching ? (
              <View style={{ marginTop: spacing.md }}>
                <MapSearchButton words={query.trim()} city={data.placeName ?? ''} testID="explore-map-outside" />
              </View>
            ) : null}
          </View>
        )}
      </View>
      <View style={[styles.floating, styles.wide, { top: 0, paddingTop: insets.top + spacing.sm, gap: spacing.sm }]} onLayout={(event) => setTopHeight(Math.round(event.nativeEvent.layout.height))} pointerEvents="box-none">
        <View style={[styles.row, { paddingHorizontal: spacing.lg, gap: spacing.sm }]}>
          <View style={[styles.flex, elevation(theme, 'sm'), { backgroundColor: colors.surface, borderRadius: radius.md }]}>
            <PlaceSearchField value={query} onChange={onQuery} />
          </View>
          <RoundIcon icon={listed ? 'list-outline' : 'grid-outline'} onPress={onTiles} accessibilityLabel={t(listed ? 'discover.explore.toList' : 'discover.explore.toTiles')} testID="explore-tiles" />
          <WishesHeart tripId={ctx.tripId} count={wishCount} />
        </View>
        <FamilyPills families={pills} value={searching ? null : current} onChange={(key) => key && pickFamily(key)} named={listed} testID="map-family" />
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
  line: { alignSelf: 'center' },
});
