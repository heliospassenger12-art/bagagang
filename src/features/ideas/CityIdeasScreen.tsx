import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { catalogCityFor, catalogPlacesOf } from '@/data/catalog';
import { ISLAND_REACH } from '@/data/islandReach';
import { ideaDestination } from '@/domain/ideas';
import { skiResortFor, skiResorts } from '@/data/ski';
import { isValidLatitude, isValidLongitude, type GeoPoint } from '@/domain/itinerary';
import { isEatingPlace, isShopKind, rankPlaces, type Place, type RankedPlace } from '@/domain/places';
import { resortReachKm, withoutResorts } from '@/domain/resortStay';
import { fitsShelf, isShelf, shelvesOf, type ShelfKey } from '@/domain/shelves';
import { SIGHT_KM, sightsNear, tilesAround } from '@/domain/sights';
import { regionBeside } from '@/domain/towns';
import { isCompanionOnly } from '@/domain/companions';
import { PlaceShelf } from '@/features/discover/PlaceShelf';
import { awayLabel, placeIcon, shelfLabel } from '@/features/discover/discoverDisplay';
import { kindDrawing } from '@/features/discover/kindArt';
import { withStayPlaces } from '@/features/discover/useShelves';
import { usePlacePhoto } from '@/features/discover/usePlacePhoto';
import { thumbUrl } from '@/domain/placePhotos';
import { t } from '@/i18n';
import { knownPlacePhoto } from '@/services/placePhotos';
import { siteAround } from '@/services/siteCatalog';
import { loadSights, useSightStore } from '@/services/sights';
import { townArt } from '@/services/townArt';
import { Button, EmptyState, InfoButton, RemoteImage, Screen, ScreenHeader, Text, useTheme } from '@/ui';

import { ideaInfo, placeKind } from './ideaDisplay';
import { cityPath, countryLabel, countryPath, newTripPath } from './ideaPaths';
import { PhotoRow } from './PhotoRow';
import { useIdeaSheet } from './useIdeaSheet';

/** Assez pour ne pas se perdre ; le reste se trouve dans le voyage. */
const LISTED = 60;
const START: GeoPoint = { latitude: 0, longitude: 0 };

/**
 * Les lieux connus autour d'une ville : ceux du catalogue BagaGang, puis ceux posés avec le site, puis les restos,
 * loisirs et marchés du coin, partout dans le monde. `null` : on les lit encore.
 */
function useCityPlaces(name: string, country: string, point: GeoPoint | null): RankedPlace[] | null {
  const tiles = useMemo(() => (point ? tilesAround(point) : []), [point]);
  const byTile = useSightStore((state) => state.byTile);
  const [ready, setReady] = useState<{ tiles: readonly string[]; around: readonly Place[] } | null>(null);
  useEffect(() => {
    let alive = true;
    // Tout arrive ensemble : des rayons qui changent de place sous le doigt, c'est pénible.
    void Promise.all([point ? siteAround(point, skiResortFor(name) !== null) : [], ...tiles.map(loadSights)]).then(([around]) => {
      if (alive) setReady({ tiles, around: around ?? [] });
    });
    return () => {
      alive = false;
    };
  }, [name, point, tiles]);
  return useMemo(() => {
    if (!point || ready?.tiles !== tiles) return null;
    const known = catalogCityFor(country ? ideaDestination(name, countryLabel(country)) : name);
    const near = known && Math.abs(known.center.latitude - point.latitude) + Math.abs(known.center.longitude - point.longitude) < 1;
    const own: readonly Place[] = near ? catalogPlacesOf(known.key) : [];
    const sights = sightsNear(tiles.flatMap((tile) => byTile[tile] ?? []), point, ISLAND_REACH);
    const pool = withStayPlaces(withStayPlaces(own, sights), ready.around).filter((place) => !isCompanionOnly(place.kind));
    // Station de ski : on reste à ses pieds, sans aucune autre station.
    if (skiResortFor(name)) {
      const close = withoutResorts(pool, skiResorts()).filter((place) => !isShopKind(place.kind));
      return rankPlaces(close, { profiles: [], anchor: point, radiusKm: resortReachKm(close.filter((place) => !isEatingPlace(place)), point) });
    }
    return rankPlaces(pool, { profiles: [], anchor: point, radiusKm: SIGHT_KM });
  }, [name, country, point, tiles, ready, byTile]);
}

/** « Que faire à Annecy ? » avant même d'avoir un voyage : la ville dessinée, puis ses rayons de lieux en photo. */
export function CityIdeasScreen() {
  const params = useLocalSearchParams<{ name?: string; country?: string; region?: string; lat?: string; lon?: string; shelf?: string }>();
  const name = (params.name ?? '').slice(0, 80);
  const country = /^[A-Z]{2}$/.test(params.country ?? '') ? (params.country as string) : '';
  const region = (params.region ?? '').slice(0, 80);
  const latitude = Number(params.lat);
  const longitude = Number(params.lon);
  const point = useMemo(() => (params.lat && params.lon && isValidLatitude(latitude) && isValidLongitude(longitude) ? { latitude, longitude } : null), [params.lat, params.lon, latitude, longitude]);
  const { colors, spacing } = useTheme();
  const { open, sheet } = useIdeaSheet();
  const ranked = useCityPlaces(name, country, point);
  const shelves = useMemo(() => (ranked ? shelvesOf(ranked, 'city', (place) => !!knownPlacePhoto(place)) : []), [ranked]);
  const shelf = isShelf(params.shelf) ? params.shelf : null;
  const place = [regionBeside(name, region), countryLabel(country)].filter(Boolean).join(' · ');
  const show = (one: Place) => open({ place: one, country, town: name });
  const title = shelf ? shelfLabel(shelf) : name;
  const all = (key: ShelfKey) => router.push(cityPath({ name, country, region, point: point ?? START }, key));

  const header = <ScreenHeader look="ideas" sticker="beacon" title={title} subtitle={shelf ? name : place} back right={<InfoButton title={title} lines={ideaInfo(true)} testID="ideas-info" />} />;

  if (shelf && ranked) {
    return (
      <Screen padded={false} edges={['top']} header={header} testID="ideas-city-shelf">
        <FlatList
          data={ranked.filter((entry) => fitsShelf(shelf, entry.place)).slice(0, LISTED)}
          keyExtractor={(entry) => entry.place.id}
          renderItem={({ item }) => <PlaceRow entry={item} onPress={() => show(item.place)} />}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          initialNumToRender={10}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}
        />
        {sheet}
      </Screen>
    );
  }
  return (
    <Screen scroll padded={false} header={header} testID="ideas-city">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}>
        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <CityHero name={name} country={country} />
          <Button title={t('ideas.create', { place: name })} icon="airplane-outline" onPress={() => router.push(newTripPath(name, country))} fullWidth testID="ideas-city-trip" />
        </View>
        {ranked === null && point ? (
          <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} accessibilityLabel={t('ideas.loading')} />
        ) : shelves.length === 0 ? (
          <EmptyState sticker="beacon" title={t('ideas.emptyCity')} actionLabel={country ? t('ideas.seeCountry', { country: countryLabel(country) }) : undefined} onAction={country ? () => router.push(countryPath(country)) : undefined} testID="ideas-city-empty" />
        ) : (
          shelves.map(({ key, places, total }) => (
            <PlaceShelf
              key={key}
              title={shelfLabel(key)}
              places={places}
              from="center"
              onOpen={(id) => {
                const entry = places.find((one) => one.place.id === id);
                if (entry) show(entry.place);
              }}
              onAll={total > places.length ? () => all(key) : undefined}
              allLabel={t('ideas.allA11y', { title: shelfLabel(key) })}
              testID={`ideas-shelf-${key}`}
            />
          ))
        )}
      </View>
      {sheet}
    </Screen>
  );
}

/** La ville dessinée ; pas de dessin : rien, plutôt qu'une image d'ailleurs. */
function CityHero({ name, country }: { name: string; country: string }) {
  const { colors, radius, spacing } = useTheme();
  const [failed, setFailed] = useState(false);
  const art = townArt(name, country);
  if (!art || failed) return null;
  return (
    <View style={[styles.hero, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]} testID="ideas-city-hero">
      <RemoteImage source={art} style={styles.image} resizeMode="cover" onError={() => setFailed(true)} accessible={false} />
      <LinearGradient colors={['transparent', colors.overlay]} style={styles.shade} />
      <Text variant="caption" weight="semibold" style={{ color: colors.onMedia, padding: spacing.md }}>
        {t('discover.place.illustration')}
      </Text>
    </View>
  );
}

function PlaceRow({ entry: { place, distanceMeters }, onPress }: { entry: RankedPlace; onPress: () => void }) {
  const photo = usePlacePhoto(place);
  const drawing = photo ? null : kindDrawing(place);
  return (
    <PhotoRow
      title={place.name}
      subtitle={[placeKind(place), distanceMeters === null ? null : awayLabel(distanceMeters, 'center')].filter(Boolean).join(' · ')}
      note={place.odd || undefined}
      source={photo ? { uri: thumbUrl(photo, 250) } : (drawing?.mini ?? null)}
      drawn={!!drawing}
      icon={placeIcon(place)}
      onPress={onPress}
      testID={`ideas-place-${place.id}`}
    />
  );
}

const styles = StyleSheet.create({
  hero: { height: 190, overflow: 'hidden', justifyContent: 'flex-end' },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 },
});
