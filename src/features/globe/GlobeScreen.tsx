import { router, useIsFocused } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { catalogPlacesOf } from '@/data/catalog';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { angularDistance, FAMILY_OF_KIND, type PlaceFamily } from '@/domain/globe';
import { viewOfPlace, type WorldPlaceKind } from '@/domain/worldPlaces';
import type { EarthPadding } from '@/earth/protocol';
import { errorMessage } from '@/features/common/errorMessage';
import { formatCount, t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setInspirationLiked } from '@/services/inspiration';
import { CategoryTiles, elevation, IconButton, InfoButton, useSafeInsets, useTheme, useToast, type CategoryTileOption, type IconName } from '@/ui';

import { GlobeCard } from './GlobeCard';
import { familyCounts, farMarkers, FILTER_ICONS, FILTER_TONES, GLOBE_FILTERS, isFamilyFilter, nearMarkers, type GlobeFilter, type GlobeMarker } from './globeData';
import { GlobeEarth, HOME, type GlobeEarthHandle } from './GlobeEarth';
import { GlobeSearch } from './GlobeSearch';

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
/** Jour ou nuit, dessin ou photos : gardé tant que l'app est ouverte. */
const last = { night: false, photo: false };
const KM_PER_DEGREE = 111.19;

const middle = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** Zoom qui montre `km` autour d'une ville, entre « tout le centre » et « au ras des toits ». */
function cityZoom(km: number, lat: number): number {
  const zoom = Math.log2((40075 * Math.cos((lat * Math.PI) / 180) * 150) / (512 * Math.max(0.2, km)));
  return Math.min(15.4, Math.max(14.5, zoom));
}

/** « Le globe » : toute la Terre en 3D, de l'espace jusqu'à la rue, avec les destinations de l'app. */
export function GlobeScreen() {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const insets = useSafeInsets();
  const toast = useToast();
  const me = useCurrentUser();
  const focused = useIsFocused();
  const liked = useSession((state) => (me ? state.inspirationLikedByUser?.[me.id] : undefined)) ?? NONE;
  const globe = useRef<GlobeEarthHandle>(null);
  const [filter, setFilter] = useState<GlobeFilter>('all');
  const [selected, setSelected] = useState<GlobeMarker | null>(null);
  const [near, setNear] = useState(false);
  const [nearCity, setNearCity] = useState<GlobeMarker | null>(null);
  const [night, setNight] = useState(last.night);
  const [photo, setPhoto] = useState(last.photo);
  const [topHeight, setTopHeight] = useState(insets.top + 116);
  const [cardHeight, setCardHeight] = useState(58);

  const found = selected?.kind === 'spot' ? selected : null;
  const far = useMemo(() => (found ? [found, ...farMarkers(filter)] : farMarkers(filter)), [filter, found]);
  const nearList = useMemo(() => nearMarkers(filter), [filter]);
  const padding = useMemo<EarthPadding>(
    () => ({ top: topHeight, right: 0, bottom: cardHeight + spacing.lg + insets.bottom, left: 0 }),
    [topHeight, cardHeight, spacing.lg, insets.bottom],
  );

  const pickFilter = useCallback((next: GlobeFilter) => {
    setFilter(next);
    // Une fiche ouverte qui ne correspond plus au tri se referme.
    setSelected((current) => {
      if (!current) return current;
      // Les stations de ski ne se voient qu'avec la pastille « Ski ».
      if (current.kind === 'resort') return next === 'ski' ? current : null;
      if (next === 'all' || current.kind === 'spot') return current;
      if (current.kind === 'idea') return next === 'ideas' ? current : null;
      if (current.kind === 'place' && current.place) return FAMILY_OF_KIND[current.place.kind] === next ? current : null;
      return isFamilyFilter(next) ? current : null;
    });
  }, []);

  const pressMarker = useCallback((marker: GlobeMarker) => {
    setSelected(marker);
    const zoom = globe.current?.zoom() ?? 0;
    // Un lieu dans la ville : on le voit déjà. De loin, on s'approche un peu pour détacher l'épingle de ses voisines.
    if (marker.kind !== 'place') globe.current?.fly({ lon: marker.lon, lat: marker.lat, zoom: Math.max(zoom, 4.2) }, { ms: 900 });
  }, []);

  /** Le grand voyage : l'espace, les nuages, puis la ville et son nom en grand. */
  const flyTo = useCallback((marker: GlobeMarker, view: { zoom: number; pitch: number; lon?: number; lat?: number }) => {
    haptics.light();
    globe.current?.fly({ lon: marker.lon, lat: marker.lat, ...view }, { voyage: true, name: marker.label });
  }, []);

  const seePlaces = useCallback(
    (marker: GlobeMarker) => {
      let km = 1.2;
      let heart = { lon: marker.lon, lat: marker.lat };
      if (marker.city) {
        // Assez large pour voir la plupart des lieux, sans qu'un lieu très excentré rétrécisse toute la vue.
        const places = catalogPlacesOf(marker.city.key)
          .filter((place) => !isFamilyFilter(filter) || FAMILY_OF_KIND[place.kind] === filter)
          .map(({ longitude: lon, latitude: lat }) => ({ lon, lat, km: angularDistance(marker.lon, marker.lat, lon, lat) * KM_PER_DEGREE }))
          .sort((a, b) => a.km - b.km);
        const close = places.slice(0, Math.ceil(places.length * 0.6));
        if (close.length > 0) {
          // On vise le milieu des lieux, pas la mairie.
          heart = { lon: middle(close.map((place) => place.lon)), lat: middle(close.map((place) => place.lat)) };
          km = angularDistance(heart.lon, heart.lat, close[close.length - 1].lon, close[close.length - 1].lat) * KM_PER_DEGREE;
        }
      }
      if (marker.kind !== 'spot') setSelected(null);
      flyTo(marker, marker.kind === 'resort' ? viewOfPlace('nature') : { ...heart, zoom: cityZoom(km, marker.lat), pitch: 64 });
    },
    [filter, flyTo],
  );

  const pickPlace = useCallback(
    (marker: GlobeMarker, kind: WorldPlaceKind) => {
      if (marker.kind === 'resort') setFilter('ski');
      else if (marker.kind === 'city' || marker.kind === 'idea') setFilter('all');
      setSelected(marker);
      flyTo(marker, viewOfPlace(kind));
    },
    [flyTo],
  );

  const surprise = useCallback(() => {
    const choices = farMarkers('all').filter((marker) => marker.id !== selected?.id);
    const marker = choices[Math.floor(Math.random() * choices.length)];
    if (marker) pickPlace(marker, 'city');
  }, [pickPlace, selected]);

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

  const onTopLayout = useCallback((event: LayoutChangeEvent) => setTopHeight(Math.round(event.nativeEvent.layout.height)), []);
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

  const group = [styles.group, elevation(theme, 'md'), { backgroundColor: colors.surface }];
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} accessibilityLabel={t('globe.title')} testID="globe-screen">
      <GlobeEarth
        ref={globe}
        far={far}
        near={nearList}
        selectedId={selected?.id ?? null}
        theme={night ? 'night' : 'day'}
        look={photo ? 'photo' : 'drawn'}
        padding={padding}
        onPressMarker={pressMarker}
        onPressBackground={() => setSelected(null)}
        onNearChange={setNear}
        onCityChange={setNearCity}
        onArrived={haptics.success}
        spin={focused}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.tools, { right: spacing.md, top: topHeight + spacing.xs, gap: spacing.sm }]} pointerEvents="box-none">
        <View style={group}>
          <IconButton icon="add" onPress={() => globe.current?.zoomBy(2.4)} accessibilityLabel={t('globe.zoomIn')} testID="globe-zoom-in" />
          <IconButton icon="remove" onPress={() => globe.current?.zoomBy(1 / 2.4)} accessibilityLabel={t('globe.zoomOut')} testID="globe-zoom-out" />
          <IconButton
            icon="earth"
            onPress={() => {
              setSelected(null);
              globe.current?.fly(HOME, { ms: 1600 });
            }}
            accessibilityLabel={t('globe.reset')}
            testID="globe-reset"
          />
        </View>
        <View style={group}>
          <IconButton
            icon={night ? 'sunny' : 'moon'}
            onPress={() => {
              last.night = !night;
              setNight(!night);
            }}
            accessibilityLabel={t(night ? 'globe.toDay' : 'globe.toNight')}
            testID="globe-night"
          />
          <IconButton
            icon={photo ? 'color-palette' : 'planet'}
            onPress={() => {
              last.photo = !photo;
              setPhoto(!photo);
            }}
            accessibilityLabel={t(photo ? 'globe.toDrawing' : 'globe.toPhotos')}
            testID="globe-photo"
          />
        </View>
      </View>
      <View style={[styles.card, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom }]} pointerEvents="box-none">
        <GlobeCard
          marker={selected}
          summary={summary}
          info={<InfoButton title={t('globe.title')} lines={[t('globe.help'), t('globe.helpSource')]} testID="globe-info" />}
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
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg }]} onLayout={onTopLayout} pointerEvents="box-none">
        <View style={[styles.row, { gap: spacing.sm }]} pointerEvents="box-none">
          <IconButton
            icon="chevron-back"
            size="lg"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityLabel={t('common.back')}
            style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]}
            testID="globe-back"
          />
          <GlobeSearch onPick={pickPlace} onSurprise={surprise} />
        </View>
        <View style={[styles.filters, { paddingVertical: spacing.sm }]}>
          <CategoryTiles options={FILTER_TILES} value={filter} onChange={pickFilter} accessibilityLabel={t('globe.filtersLabel')} testID="globe-filters" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  // La liste de la recherche passe devant tout le reste.
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-start', zIndex: 2 },
  filters: { zIndex: 1 },
  tools: { position: 'absolute' },
  group: { borderRadius: 22, padding: 2 },
  card: { position: 'absolute' },
});
