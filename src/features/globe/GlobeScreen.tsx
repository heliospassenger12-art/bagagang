import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { catalogPlacesOf } from '@/data/catalog';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { HAPPENING_KINDS, type DatedHappening, type StayPeriod } from '@/domain/agenda';
import { angularDistance, FAMILY_OF_KIND, type PlaceFamily } from '@/domain/globe';
import { viewOfPlace, type WorldPlaceKind } from '@/domain/worldPlaces';
import type { EarthPadding } from '@/earth/protocol';
import { errorMessage } from '@/features/common/errorMessage';
import type { EarthMapNews } from '@/features/earth/earthMapTypes';
import { MapButtons, type MapButton } from '@/features/earth/MapButtons';
import { isRadarKind } from '@/features/radar/radar';
import { RadarCard } from '@/features/radar/RadarCard';
import { useGlobeRadar } from '@/features/radar/useGlobeRadar';
import { findStopPoint } from '@/features/roadtrip/routePoints';
import { formatCount, t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setInspirationLiked } from '@/services/inspiration';
import { CategoryTiles, elevation, IconButton, InfoButton, useBackCloses, useSafeInsets, useTheme, useToast, type CategoryTileOption, type IconName } from '@/ui';

import { AgendaCard } from './AgendaCard';
import { GlobeCard } from './GlobeCard';
import { familyCounts, farMarkers, FILTER_ICONS, FILTER_TONES, GLOBE_FILTERS, isFamilyFilter, nearMarkers, type GlobeFilter, type GlobeMarker } from './globeData';
import { GlobeEarth, HOME, type GlobeEarthHandle, type GlobeSight } from './GlobeEarth';
import { givePick } from './globePick';
import { GlobeSearch } from './GlobeSearch';
import { AGENDA_ZOOM, useGlobeAgenda } from './useGlobeAgenda';
import { useGlobeFill } from './useGlobeFill';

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
const NO_MARKERS: readonly GlobeMarker[] = [];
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
  const { width, height } = useWindowDimensions();
  const asked = useLocalSearchParams<{ pick?: string; trip?: string; show?: string }>();
  const globe = useRef<GlobeEarthHandle>(null);
  const [filter, setFilter] = useState<GlobeFilter>(asked.trip ? 'agenda' : 'all');
  const [selected, setSelected] = useState<GlobeMarker | null>(null);
  const [near, setNear] = useState(false);
  const [nearCity, setNearCity] = useState<GlobeMarker | null>(null);
  const [night, setNight] = useState(last.night);
  const [photo, setPhoto] = useState(last.photo);
  /** Jour ou nuit choisi à la main pendant que le radar est ouvert ; sinon, comme là-bas en ce moment. */
  const [radarNight, setRadarNight] = useState<boolean | null>(null);
  /** Ici, la Terre en 3D ne s'ouvre pas : sans elle, pas de radar. */
  const [plain, setPlain] = useState(false);
  const [topHeight, setTopHeight] = useState(insets.top + 116);
  const [cardHeight, setCardHeight] = useState(58);

  const kind = !plain && isRadarKind(filter) ? filter : null;
  const { radar, aboard, start: startRadar, stop: stopRadar, ...flight } = useGlobeRadar(kind, globe, colors.accent);
  const dark = kind === null ? night : aboard ? flight.dark : (radarNight ?? flight.dark);
  const tiles = useMemo(() => (plain ? FILTER_TILES.filter(({ value }) => !isRadarKind(value)) : FILTER_TILES), [plain]);
  const onPlain = useCallback((shown: boolean) => {
    setPlain(shown);
    if (shown) setFilter((current) => (isRadarKind(current) ? 'all' : current));
  }, []);

  const isAgenda = filter === 'agenda';
  const seenHeight = height - topHeight - cardHeight - spacing.lg - insets.bottom;
  const agenda = useGlobeAgenda(isAgenda, Math.max(0.3, seenHeight / Math.max(1, width)), { tripId: asked.trip, kind: HAPPENING_KINDS.find((one) => one === asked.show) });
  const { onSight: agendaSight, pickPeriod, periods, period } = agenda;
  /** D'où l'on regardait avant de s'approcher d'un événement. */
  const before = useRef<GlobeSight | null>(null);

  const fill = useGlobeFill(filter, plain);
  const shown = plain ? null : fill;
  const base = useMemo(() => farMarkers(filter), [filter]);
  const drawnNear = useMemo(() => (plain ? nearMarkers(filter) : NO_MARKERS), [filter, plain]);
  const nearList = isAgenda ? NO_MARKERS : (shown?.near ?? drawnNear);
  const around = isAgenda ? agenda.markers : (shown?.far ?? base);
  // Ce que l'on a touché reste à l'écran, même quand la vue d'après ne l'aurait pas gardé.
  const far = useMemo(
    () => (selected && !around.some(({ id }) => id === selected.id) ? [{ ...selected, range: nearList.some(({ id }) => id === selected.id) ? ('far' as const) : ('always' as const) }, ...around] : around),
    [around, nearList, selected],
  );
  const flightSight = flight.onSight;
  const fillSight = fill.onSight;
  const onSight = useCallback(
    (sight: GlobeSight, news: EarthMapNews) => {
      flightSight(sight, news);
      fillSight(sight, news);
      agendaSight(sight, news.settled);
    },
    [flightSight, fillSight, agendaSight],
  );
  const padding = useMemo<EarthPadding>(
    () => ({ top: topHeight + flight.headroom, right: 0, bottom: cardHeight + spacing.lg + insets.bottom, left: 0 }),
    [topHeight, flight.headroom, cardHeight, spacing.lg, insets.bottom],
  );

  const pickFilter = useCallback(
    (next: GlobeFilter) => {
      setFilter(next);
      stopRadar();
      setRadarNight(null);
      if (isRadarKind(next)) startRadar(next);
      // Une fiche ouverte qui ne correspond plus au tri se referme.
      setSelected((current) => {
        if (!current || isRadarKind(next) || next === 'agenda' || current.kind === 'event') return null;
        // Les stations de ski ne se voient qu'avec la pastille « Ski ».
        if (current.kind === 'resort') return next === 'ski' ? current : null;
        if (next === 'all' || current.kind === 'spot') return current;
        if (current.kind === 'idea') return next === 'ideas' ? current : null;
        if (current.kind === 'place' && current.place) return FAMILY_OF_KIND[current.place.kind] === next ? current : null;
        return isFamilyFilter(next) ? current : null;
      });
    },
    [startRadar, stopRadar],
  );

  const pressMarker = useCallback((marker: GlobeMarker) => {
    if (marker.kind === 'event' && !marker.events) return globe.current?.fly({ lon: marker.lon, lat: marker.lat, zoom: AGENDA_ZOOM }, { ms: 1400 });
    setSelected(marker);
    const zoom = globe.current?.zoom() ?? 0;
    // Un lieu : on le voit déjà. De loin, on s'approche un peu pour détacher l'épingle de ses voisines.
    if (marker.kind !== 'place' && marker.kind !== 'event') globe.current?.fly({ lon: marker.lon, lat: marker.lat, zoom: Math.max(zoom, 4.2) }, { ms: 900 });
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
      if (isAgenda) {
        // On cherche une ville pour savoir ce qui s'y passe : les deux prochaines semaines, vues d'assez haut.
        pickPeriod('soon');
        setSelected(null);
        const { zoom } = viewOfPlace(kind);
        return flyTo(marker, { zoom: Math.min(zoom, AGENDA_ZOOM), pitch: 0 });
      }
      if (marker.kind === 'resort') setFilter('ski');
      else if (marker.kind === 'city' || marker.kind === 'idea') setFilter('all');
      // On cherchait un endroit : le radar se range.
      else setFilter((current) => (isRadarKind(current) ? 'all' : current));
      stopRadar();
      setSelected(marker);
      flyTo(marker, viewOfPlace(kind));
    },
    [flyTo, isAgenda, pickPeriod, stopRadar],
  );

  const goToStay = useCallback(
    (stay: StayPeriod, opening = false) => {
      void findStopPoint(stay.place).then(
        (point) => {
          if (point) globe.current?.fly({ lon: point.longitude, lat: point.latitude, zoom: AGENDA_ZOOM, pitch: 0 }, opening ? { voyage: true, name: stay.place } : { ms: 1600 });
          else toast.show(t('globe.searchNone'));
        },
        () => undefined,
      );
    },
    [toast],
  );
  const showPeriod = useCallback(
    (stay: StayPeriod | null) => {
      setSelected(null);
      pickPeriod(stay?.id ?? 'soon');
      if (stay) goToStay(stay);
    },
    [goToStay, pickPeriod],
  );
  // Ouvert depuis un voyage : on y va tout de suite, à ses dates.
  const arrived = useRef(false);
  useEffect(() => {
    const stay = isAgenda && asked.trip ? periods.find(({ id }) => id === period) : undefined;
    if (arrived.current || !stay) return;
    arrived.current = true;
    goToStay(stay, true);
  }, [asked.trip, goToStay, isAgenda, period, periods]);

  const seeEvent = useCallback(
    (item: DatedHappening) => {
      const { latitude: lat, longitude: lon } = item.point;
      const sight = globe.current?.sight() ?? null;
      before.current ??= sight;
      setSelected((current) => current ?? agenda.markers.find((marker) => marker.events?.some(({ id }) => id === item.id)) ?? null);
      globe.current?.fly({ lon, lat, zoom: Math.max(sight?.zoom ?? 0, 14), pitch: 0 }, { ms: 900 });
    },
    [agenda.markers],
  );
  const seeAllEvents = useCallback(() => {
    setSelected(null);
    const from = before.current;
    before.current = null;
    if (from) globe.current?.fly({ lon: from.lon, lat: from.lat, zoom: from.zoom }, { ms: 900 });
  }, []);
  const seeAgendaHere = useCallback(
    (marker: GlobeMarker) => {
      pickPeriod('soon');
      pickFilter('agenda');
      globe.current?.fly({ lon: marker.lon, lat: marker.lat, zoom: AGENDA_ZOOM, pitch: 0 }, { ms: 1400 });
    },
    [pickFilter, pickPeriod],
  );

  const surprise = useCallback(() => {
    const choices = farMarkers('all').filter((marker) => marker.id !== selected?.id);
    const marker = choices[Math.floor(Math.random() * choices.length)];
    if (marker) pickPlace(marker, 'city');
  }, [pickPlace, selected]);

  // Ouvert depuis « Où et quand ? » : l'endroit choisi y revient, sans ouvrir un deuxième voyage.
  const picking = asked.pick === '1';
  const createTrip = useCallback(
    (destination: string) => {
      if (picking && router.canGoBack() && givePick(destination)) return router.back();
      router.push(`/trip/new?destination=${encodeURIComponent(destination)}`);
    },
    [picking],
  );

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
  let summary = fill.total ? t('globe.total', { count: formatCount(fill.total) }) : tn('globe.farCount', far.length);
  if (far.length === 0 && nearList.length === 0) summary = t('globe.empty');
  else if (filter === 'ski') summary = tn('globe.skiCount', far.length, { count: formatCount(far.length) });
  else if (near && !plain) {
    const name = nearCity?.label;
    const places = tn('globe.nearCount', nearList.length);
    summary = nearList.length === 0 ? t('globe.nearNone') : name ? t('globe.nearCity', { name, places }) : places;
  } else if (near && nearCity?.city) {
    const key = nearCity.city.key;
    const count = isFamilyFilter(filter) ? familyCounts(key)[filter] : catalogPlacesOf(key).length;
    summary = t('globe.nearCity', { name: nearCity.city.name, places: tn('globe.nearCount', count) });
  } else if (near) summary = t('globe.nearNone');

  const recenter: MapButton[] = flight.freed ? [{ icon: 'locate', label: t('journey.map.back'), onPress: flight.recenter, testID: 'radar-recenter' }] : [];
  const moves: MapButton[] = [
    { icon: 'add', label: t('globe.zoomIn'), onPress: () => globe.current?.zoomBy(2.4), testID: 'globe-zoom-in' },
    { icon: 'remove', label: t('globe.zoomOut'), onPress: () => globe.current?.zoomBy(1 / 2.4), testID: 'globe-zoom-out' },
    {
      icon: 'earth',
      label: t(kind === null ? 'globe.reset' : `radar.${kind}.home`),
      onPress: () => {
        if (kind !== null) return flight.home();
        setSelected(null);
        globe.current?.fly(HOME, { ms: 1600 });
      },
      testID: 'globe-reset',
    },
  ];
  const looks: MapButton[] = [
    {
      icon: dark ? 'sunny' : 'moon',
      label: t(dark ? 'globe.toDay' : 'globe.toNight'),
      onPress: () => {
        if (kind !== null) return setRadarNight(!dark);
        last.night = !night;
        setNight(!night);
      },
      testID: 'globe-night',
    },
    {
      icon: photo ? 'color-palette' : 'planet',
      label: t(photo ? 'globe.toDrawing' : 'globe.toPhotos'),
      onPress: () => {
        last.photo = !photo;
        setPhoto(!photo);
      },
      testID: 'globe-photo',
    },
  ];
  // À bord : le retour du téléphone fait descendre, il ne quitte pas le globe.
  useBackCloses(!!aboard, flight.leave);
  const goBack = () => (aboard ? flight.leave() : router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} accessibilityLabel={t('globe.title')} testID="globe-screen">
      <GlobeEarth
        ref={globe}
        far={far}
        near={nearList}
        selectedId={selected?.id ?? null}
        theme={dark ? 'night' : 'day'}
        look={photo ? 'photo' : 'drawn'}
        padding={padding}
        onPressMarker={pressMarker}
        onPressBackground={() => (isAgenda ? seeAllEvents() : kind === null ? setSelected(null) : aboard ? undefined : radar.choose(null))}
        onNearChange={setNear}
        onCityChange={setNearCity}
        onArrived={haptics.success}
        spin={focused && kind === null}
        travellers={flight.travellers}
        aboardId={flight.aboardId}
        maxZoom={flight.maxZoom}
        onTraveller={flight.pick}
        onSight={onSight}
        onPlain={onPlain}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.tools, { right: spacing.md, top: topHeight + spacing.xs, gap: spacing.sm }]} pointerEvents="box-none">
        {/* À bord, la carte se conduit toute seule. */}
        <MapButtons buttons={aboard ? recenter : moves} />
        <MapButtons buttons={aboard ? [] : looks} />
      </View>
      <View style={[styles.card, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom }]} pointerEvents="box-none">
        {isAgenda ? (
          <AgendaCard
            agenda={agenda}
            venue={selected?.events ? selected : null}
            info={<InfoButton title={t('globe.filters.agenda')} lines={[t('agenda.help'), t('agenda.helpCheck'), t('agenda.helpSource'), t('agenda.helpNorth'), t('agenda.helpSouth'), t('agenda.helpAsia'), t('agenda.helpAmerica')]} testID="globe-agenda-info" />}
            onPeriod={showPeriod}
            onPick={seeEvent}
            onAll={seeAllEvents}
            onLayout={onCardLayout}
          />
        ) : kind === null ? (
          <GlobeCard
            marker={selected}
            summary={summary}
            info={<InfoButton title={t('globe.title')} lines={[t('globe.help'), t('globe.helpSource')]} testID="globe-info" />}
            filter={filter}
            liked={selected?.idea ? liked.includes(selected.idea.id) : false}
            onClose={() => setSelected(null)}
            onSeePlaces={seePlaces}
            onCreateTrip={createTrip}
            picking={picking}
            createLabel={t(picking ? 'globe.pick' : 'globe.createTrip')}
            onToggleLike={toggleLike}
            onPickFamily={(family: PlaceFamily) => pickFilter(filter === family ? 'all' : family)}
            onAgenda={seeAgendaHere}
            onLive={(network) => router.push(`/live/${network}`)}
            onLayout={onCardLayout}
          />
        ) : (
          <RadarCard
            radar={radar}
            icon={FILTER_ICONS[kind]}
            color={colors.accent}
            aboard={aboard}
            sky={flight.sky}
            onCloser={flight.closer}
            onBoard={flight.board}
            onLeave={flight.leave}
            onLayout={onCardLayout}
          />
        )}
      </View>
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg }]} onLayout={onTopLayout} pointerEvents="box-none">
        <View style={[styles.row, { gap: spacing.sm }]} pointerEvents="box-none">
          <IconButton
            icon="chevron-back"
            size="lg"
            onPress={goBack}
            accessibilityLabel={t(aboard ? 'radar.leave' : 'common.back')}
            style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]}
            testID="globe-back"
          />
          {aboard ? null : <GlobeSearch onPick={pickPlace} onSurprise={surprise} />}
        </View>
        {aboard ? null : (
          <View style={[styles.filters, { paddingVertical: spacing.sm }]}>
            <CategoryTiles options={tiles} value={filter} onChange={pickFilter} accessibilityLabel={t('globe.filtersLabel')} testID="globe-filters" />
          </View>
        )}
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
  card: { position: 'absolute' },
});
