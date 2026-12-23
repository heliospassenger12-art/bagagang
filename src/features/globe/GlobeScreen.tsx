import { router, useIsFocused } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { catalogPlacesOf } from '@/data/catalog';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { angularDistance, FAMILY_OF_KIND, zoomToFit, type GlobeCamera, type PlaceFamily } from '@/domain/globe';
import { errorMessage } from '@/features/common/errorMessage';
import { formatCount, t, tn } from '@/i18n';
import { setInspirationLiked } from '@/services/inspiration';
import { CategoryTiles, IconButton, InfoButton, Screen, ScreenHeader, useTheme, useToast, type CategoryTileOption, type IconName } from '@/ui';

import { GlobeCard } from './GlobeCard';
import { familyCounts, farMarkers, FILTER_ICONS, FILTER_TONES, GLOBE_FILTERS, isFamilyFilter, nearMarkers, type GlobeFilter, type GlobeMarker } from './globeData';
import { GlobeView, NEAR_ZOOM, type GlobeViewHandle } from './GlobeView';

/** Vue de départ : la Terre entière, l'Europe face à nous. */
const HOME: GlobeCamera = { lon: 12, lat: 38, zoom: 1 };
/** Filtres du haut : l'icône au trait, pleine quand le filtre est choisi. */
const FILTER_TILES: CategoryTileOption<GlobeFilter>[] = GLOBE_FILTERS.map((item) => ({
  value: item,
  label: t(`globe.filters.${item}`),
  icon: `${FILTER_ICONS[item]}-outline` as IconName,
  tone: FILTER_TONES[item],
  accessibilityLabel: t('globe.filterA11y', { name: t(`globe.filters.${item}`) }),
  testID: `globe-filter-${item}`,
}));

const NONE: readonly string[] = [];

/** « Le globe » : toutes les destinations et tous les lieux de l'app, sur une Terre à faire tourner. */
export function GlobeScreen() {
  const { spacing } = useTheme();
  const toast = useToast();
  const me = useCurrentUser();
  const focused = useIsFocused();
  const liked = useSession((state) => (me ? state.inspirationLikedByUser?.[me.id] : undefined)) ?? NONE;
  const globe = useRef<GlobeViewHandle>(null);
  const [filter, setFilter] = useState<GlobeFilter>('all');
  const [selected, setSelected] = useState<GlobeMarker | null>(null);
  const [near, setNear] = useState(false);
  const [nearCity, setNearCity] = useState<GlobeMarker | null>(null);
  const [cardHeight, setCardHeight] = useState(0);

  const far = useMemo(() => farMarkers(filter), [filter]);
  const nearList = useMemo(() => nearMarkers(filter), [filter]);

  const pickFilter = useCallback((next: GlobeFilter) => {
    setFilter(next);
    // Une fiche ouverte qui ne correspond plus au tri se referme.
    setSelected((current) => {
      if (!current) return current;
      // Les stations de ski ne se voient qu'avec la pastille « Ski ».
      if (current.kind === 'resort') return next === 'ski' ? current : null;
      if (next === 'all') return current;
      if (current.kind === 'idea') return next === 'ideas' ? current : null;
      if (current.kind === 'place' && current.place) return FAMILY_OF_KIND[current.place.kind] === next ? current : null;
      return isFamilyFilter(next) ? current : null;
    });
  }, []);

  const pressMarker = useCallback((marker: GlobeMarker) => {
    setSelected(marker);
    const camera = globe.current?.getCamera();
    if (!camera) return;
    // On amène l'épingle au centre ; de loin, on s'approche un peu pour la détacher de ses voisines.
    const zoom = marker.kind === 'place' ? camera.zoom : Math.max(camera.zoom, 6);
    globe.current?.flyTo({ lon: marker.lon, lat: marker.lat, zoom }, 700);
  }, []);

  const seePlaces = useCallback(
    (marker: GlobeMarker) => {
      const viewport = globe.current?.getViewport();
      if (!marker.city || !viewport) return;
      const places = catalogPlacesOf(marker.city.key).filter((place) => !isFamilyFilter(filter) || FAMILY_OF_KIND[place.kind] === filter);
      // Assez large pour voir les trois quarts des lieux : un lieu très excentré ne rétrécit pas toute la vue.
      const reach = places.map((place) => angularDistance(marker.lon, marker.lat, place.longitude, place.latitude)).sort((a, b) => a - b);
      const degrees = reach.length > 0 ? (reach[Math.floor((reach.length - 1) * 0.75)] as number) : 0.02;
      const zoom = Math.max(NEAR_ZOOM * 1.3, zoomToFit(viewport, Math.max(degrees, 0.004), Math.min(viewport.width, viewport.height) * 0.36));
      setSelected(null);
      globe.current?.flyTo({ lon: marker.lon, lat: marker.lat, zoom }, 1100);
    },
    [filter],
  );

  const createTrip = useCallback((destination: string) => {
    router.push(`/trip/new?destination=${encodeURIComponent(destination)}`);
  }, []);

  const toggleLike = useCallback(
    (marker: GlobeMarker) => {
      if (!me || !marker.idea) return;
      const idea = marker.idea;
      setInspirationLiked(me.id, idea.id, !liked.includes(idea.id)).catch((error: unknown) => toast.show(errorMessage(error), { tone: 'danger' }));
    },
    [liked, me, toast],
  );

  const onCardLayout = useCallback((event: LayoutChangeEvent) => setCardHeight(Math.round(event.nativeEvent.layout.height)), []);

  // En bas : de loin, le nombre de destinations ; de près, la ville où l'on est et ses lieux du genre choisi.
  let summary = tn('globe.farCount', far.length);
  if (far.length === 0 && nearList.length === 0) summary = t('globe.empty');
  else if (filter === 'ski') summary = tn('globe.skiCount', far.length, { count: formatCount(far.length) });
  else if (near && nearCity?.city) {
    const key = nearCity.city.key;
    const count = isFamilyFilter(filter) ? familyCounts(key)[filter] : catalogPlacesOf(key).length;
    summary = t('globe.nearCity', { name: nearCity.city.name, places: tn('globe.nearCount', count) });
  } else if (near) summary = t('globe.nearNone');

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <View>
          <ScreenHeader
            title={t('globe.title')}
            back
            right={<InfoButton title={t('globe.title')} lines={[t('globe.help'), t('globe.helpSource')]} testID="globe-info" />}
          />
          <View style={{ paddingBottom: spacing.sm }}>
            <CategoryTiles options={FILTER_TILES} value={filter} onChange={pickFilter} accessibilityLabel={t('globe.filtersLabel')} testID="globe-filters" />
          </View>
        </View>
      }
      testID="globe-screen">
      <View style={styles.fill}>
        <GlobeView
          ref={globe}
          initial={HOME}
          far={far}
          near={nearList}
          selectedId={selected?.id ?? null}
          onPressMarker={pressMarker}
          onPressBackground={() => setSelected(null)}
          onNearChange={setNear}
          onCityChange={setNearCity}
          spin={focused}
          bottomInset={cardHeight + spacing.lg}
        />
        <View style={[styles.tools, { right: spacing.md, top: spacing.md, gap: spacing.sm }]} pointerEvents="box-none">
          <IconButton icon="add" filled onPress={() => globe.current?.zoomBy(2.2)} accessibilityLabel={t('globe.zoomIn')} testID="globe-zoom-in" />
          <IconButton icon="remove" filled onPress={() => globe.current?.zoomBy(1 / 2.2)} accessibilityLabel={t('globe.zoomOut')} testID="globe-zoom-out" />
          <IconButton
            icon="earth"
            filled
            onPress={() => {
              setSelected(null);
              globe.current?.flyTo(HOME, 900);
            }}
            accessibilityLabel={t('globe.reset')}
            testID="globe-reset"
          />
        </View>
        <View style={[styles.card, { left: spacing.md, right: spacing.md, bottom: spacing.lg }]} pointerEvents="box-none">
          <GlobeCard
            marker={selected}
            summary={summary}
            filter={filter}
            liked={selected?.idea ? liked.includes(selected.idea.id) : false}
            onClose={() => setSelected(null)}
            onSeePlaces={seePlaces}
            onCreateTrip={createTrip}
            onToggleLike={toggleLike}
            onPickFamily={(family: PlaceFamily) => pickFilter(filter === family ? 'all' : family)}
            onLayout={onCardLayout}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tools: { position: 'absolute' },
  card: { position: 'absolute' },
});
