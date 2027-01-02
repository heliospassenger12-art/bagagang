import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { PLACE_PARTNERSHIPS } from '@/data/partners';
import { isCompanionFilter } from '@/domain/companions';
import { todayISO, tripStatus } from '@/domain/dates';
import { isExploreKey, kindsIn, type ExploreKey } from '@/domain/families';
import { servesAll } from '@/domain/foodTags';
import { featuredPartnerPlace } from '@/domain/partners';
import { areaGuides, areaVenues } from '@/domain/tripCatalog';
import { balancedPicks, brandsOf, hasBrand, type Place, type PlaceKind, type RankedPlace } from '@/domain/places';
import { RESORT_RINGS_KM } from '@/domain/resortStay';
import { PartnerMention } from '@/features/partners';
import { CatalogStatus } from '@/features/stay/CatalogStatus';
import { closedLabel } from '@/features/stay/stayDisplay';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { knownPlacePhoto } from '@/services/placePhotos';
import { Badge, Button, EmptyState, IconButton, Screen, ScreenHeader, Text, useBackCloses, useSafeInsets, useTheme } from '@/ui';
import { familyColors } from '@/ui/familyColors';
import type { PictureStickerId } from '@/domain/postcardPictures';

import { ChipScroller } from './ChipScroller';
import { DietSheet } from './DietSheet';
import { dietLabel, kindLabel, placeIcon, placePath, reachLabel } from './discoverDisplay';
import { starsLegend } from './EscaleStars';
import { EventsList } from './EventsList';
import { familyLabel } from './explore';
import { ExplorerMap } from './ExplorerMap';
import { FiltersSheet } from './FiltersSheet';
import { KindPill } from './KindPill';
import { MapSearchButton } from './MapSearchButton';
import { OsmCard } from './OsmCard';
import { useDiets } from './phoneMemory';
import { PicturePage } from './PicturePage';
import { PlaceTiles, type PlaceTileItem } from './PlaceTiles';
import { RoundIcon } from './RoundIcon';
import { SkiResortCard } from './SkiResortCard';
import { TrailEntry } from '@/features/trails/TrailEntry';
import { useSlotTarget } from './slotTarget';
import { SlotTargetBanner } from './SlotTargetBanner';
import { useAroundMe } from './useAroundMe';
import { useExplorer } from './useExplorer';
import { usePlaceSearch } from './usePlaceSearch';

const PAGE = 15;
/** En station de ski on reste tout près ; « Voir plus loin » ouvre la vallée. */
const FARTHER_KM = RESORT_RINGS_KM[RESORT_RINGS_KM.length - 1];
const HINTS = { access: 'discover.screen.accessHint', baby: 'discover.screen.withBabyHint', child: 'discover.screen.withChildHint', pet: 'discover.screen.withPetHint' } as const;
const labelOf = (place: Place) => kindLabel(place.kind, place.topKind, place.name);

/** L'autocollant du bandeau de chaque famille. */
const STICKERS: Readonly<Record<ExploreKey, PictureStickerId>> = {
  see: 'worldGlobe', eat: 'pizza', nature: 'campfire', fun: 'hotAir', out: 'cones', relax: 'parasol', shop: 'trunk', events: 'clapper',
  snow: 'chalet', gang: 'crew', all: 'beacon', access: 'crew', baby: 'parasol', child: 'cones', pet: 'campfire',
};

/** « En ce moment » sur la carte : là où il se passe quelque chose. Les rendez-vous d'une ville, eux, n'ont pas d'adresse. */
const STAGES: readonly PlaceKind[] = ['theatre', 'opera', 'cinema', 'artsCentre'];
const bare = ({ place, distanceMeters }: { place: Place; distanceMeters: number }): RankedPlace => ({ place, distanceMeters, score: 0, likedBy: [], matchedThemes: [], wishedBy: [], mustBy: [], maybeBy: [] });
/** En dessous, l'autocollant laisse sa place au nom de la page. */
const ROOMY = 375;

/** Une grande image d'Explorer, ouverte : ses lieux, du plus au moins fait pour le gang. `?f=see&around=<lieu>` ; `&map=all` : ouverte sur la carte. */
export function FamilyScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ f?: string; around?: string; map?: string }>();
  if (!ctx) return <TripUnavailable />;
  const family: ExploreKey = isExploreKey(params.f) ? params.f : 'all';
  return <FamilyContent key={`${ctx.me.id}-${family}-${params.around ?? ''}`} ctx={ctx} family={family} startAround={params.around} startMap={params.map} />;
}

function FamilyContent({ ctx, family, startAround, startMap }: { ctx: TripContext; family: ExploreKey; startAround?: string; startMap?: string }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const [around, setAround] = useState(startAround);
  const [allPrices, setAllPrices] = useState(false);
  const [brand, setBrand] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [filters, setFilters] = useState(false);
  const [radius, setRadius] = useState<number | null>(null);
  const [dieting, setDieting] = useState(false);
  const [onMap, setOnMap] = useState(startMap !== undefined);
  const [query, setQuery] = useState('');
  const { width } = useWindowDimensions();
  const insets = useSafeInsets();
  const explorer = useExplorer(ctx, { around, allPrices, radius });
  const { anchor, anchors, from, reachKm, usualKm, searchKm, placesOf, peopleWithThemes, gangSize, stayCatalog, candidates, noDog, needsAccess } = explorer;
  const { resort, stay, placeName, at, profiles, wide } = explorer.data;
  const nearMe = anchor?.key === 'me';
  const position = useAroundMe(me.id);
  const diets = useDiets(me.id);
  const wanted = family === 'eat' ? diets : [];
  // Le jour à remplir, sinon aujourd'hui pendant le voyage : c'est pour ce jour-là qu'on lit « Fermé le lundi ».
  const target = useSlotTarget(tripId, me.id);
  const today = todayISO(new Date(), trip.timezone);
  const day = target?.day ?? (tripStatus(trip, today) === 'ongoing' ? today : null);

  const all = placesOf(family);
  const brands = brandsOf(all.map((entry) => entry.place));
  const activeBrand = brand && brands.some((item) => item.brand === brand) ? brand : null;
  const kinds = kindsIn(all, labelOf);
  const activeKind = kind && kinds.some((item) => item.label === kind) ? kind : null;
  const list = all.filter(({ place }) => (!activeKind || labelOf(place) === activeKind) && (!activeBrand || hasBrand(place, activeBrand)) && servesAll(place, wanted));
  // Les goûts du gang : d'abord un peu pour chacun, sans que personne soit oublié.
  const picks = family === 'gang' && !activeKind ? balancedPicks(list, profiles, 4) : [];
  // Encart « Partenaire » : au plus un lieu, pris PARMI ceux de la liste (son ordre ne change pas).
  const featured = featuredPartnerPlace(list, PLACE_PARTNERSHIPS, todayISO(), peopleWithThemes > 0);

  // La carte montre exactement ce que la liste montre, triée et filtrée pareil.
  const venues = family === 'events' || startMap === 'sport' ? areaVenues(stayCatalog.area).map(bare) : [];
  const listed: RankedPlace[] =
    startMap === 'guide' ? areaGuides(stayCatalog.area).map(bare) : startMap === 'sport' ? venues : family === 'events' ? [...explorer.ranked.filter(({ place }) => STAGES.includes(place.kind)), ...venues] : list;
  const answer = usePlaceSearch(explorer, query);
  const leaveMap = () => {
    setOnMap(false);
    setQuery('');
    // Ouverte directement sur la carte : la page d'où l'on vient est juste derrière.
    if (startMap !== undefined && router.canGoBack()) router.back();
  };
  useBackCloses(onMap && startMap === undefined, leaveMap);
  if (onMap && anchor) return <ExplorerMap ctx={ctx} explorer={explorer} query={query} answer={answer} onQuery={setQuery} onTiles={leaveMap} listed={{ key: family, places: listed, name: startMap === 'guide' ? t('planning.excursion.find.guides') : startMap === 'sport' ? t('stay.matches.venues') : undefined }} bottom={insets.bottom} />;
  const mapButton = anchor && listed.length > 0 ? <RoundIcon icon="map-outline" onPress={() => setOnMap(true)} accessibilityLabel={t('discover.explore.toMap')} testID="family-map-open" /> : null;

  const open = (placeId: string) => router.push(placePath(tripId, placeId, anchor?.key));
  const activeFilters = [anchor?.key !== anchors.find((item) => item.key !== 'me')?.key, reachKm !== usualKm, activeBrand !== null, allPrices].filter(Boolean).length;
  const title = family === 'all' && anchor && anchor.key !== 'city' ? t('discover.explore.nearby') : familyLabel(family);
  // D'où partent les distances, et jusqu'où l'on regarde : la même chose que dans les filtres.
  const subtitle = reachLabel({ anchor, from, placeName, wide, reachKm, usualKm });
  const iconOf = (label: string) => placeIcon(all.find((entry) => labelOf(entry.place) === label)!.place);
  const legend = starsLegend(list.slice(0, limit).map((entry) => entry.place));
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));
  const colors = familyColors[family];
  // La première tuile n'a pas la couleur du haut de page.
  const start = family === 'all' || family === 'relax' ? 1 : 0;
  const tile = (entry: RankedPlace, eyebrow?: string, testID = `discover-place-${entry.place.id}`): PlaceTileItem => ({
    key: testID, ranked: entry, usersById, meId: me.id, gangSize, eyebrow, from, closed: closedLabel(entry.place, day), access: needsAccess, onPress: () => open(entry.place.id), testID,
  });
  const page = list.slice(0, limit);
  // En grand : le premier, s'il a une vraie photo.
  const hero = !!page[0] && !!knownPlacePhoto(page[0].place);

  const places = (
    <>
      {anchor && (family === 'nature' || family === 'snow') ? <TrailEntry kinds={family === 'nature' ? ['walk'] : ['skitour', 'nordic']} place={placeName} point={anchor} mine={nearMe} tripId={tripId} /> : null}
      {family === 'snow' && resort ? <SkiResortCard resort={resort} stayStart={stay?.start ?? null} /> : null}
      {isCompanionFilter(family) ? (
        <Text variant="footnote" tone="secondary" testID="discover-filter-hint">
          {t(family === 'pet' && noDog ? 'discover.screen.withoutDogHint' : HINTS[family])}
        </Text>
      ) : null}
      {nearMe ? (
        <View style={[styles.row, { gap: spacing.sm }]} testID="family-near-me">
          <Text variant="footnote" tone={position.trouble ? 'danger' : 'secondary'} style={styles.flex}>
            {position.trouble ?? t('discover.screen.nearestFirst')}
          </Text>
          <Button title={t('discover.screen.whereNow')} icon="locate-outline" variant="ghost" size="sm" loading={position.busy} onPress={() => void position.locate()} testID="family-locate" />
        </View>
      ) : null}
      {kinds.length > 0 || (family === 'eat' && all.length > 0) ? (
        <ChipScroller accessibilityLabel={t('discover.explore.kinds')} testID="family-kinds">
          <KindPill label={t('discover.families.any')} icon="apps" colors={colors} selected={!activeKind} onPress={() => setKind(null)} testID="family-kind-any" />
          {family === 'eat' ? (
            <KindPill
              colors={colors}
              label={wanted.length > 0 ? wanted.map(dietLabel).join(', ') : t('discover.diets.chip')}
              icon="leaf-outline"
              selected={wanted.length > 0}
              onPress={() => setDieting(true)}
              accessibilityLabel={[t('discover.diets.title'), ...wanted.map(dietLabel)].join(' ')}
              testID="family-diets"
            />
          ) : null}
          {kinds.map(({ label }, index) => (
            <KindPill
              key={label}
              label={label}
              icon={iconOf(label)}
              colors={colors}
              selected={activeKind === label}
              onPress={() => {
                setKind(label === activeKind ? null : label);
                setLimit(PAGE);
              }}
              testID={`family-kind-${index}`}
            />
          ))}
        </ChipScroller>
      ) : null}
      {wanted.length > 0 && list.length > 0 ? (
        <Text variant="footnote" tone="secondary" testID="family-diets-note">
          {t('discover.diets.note')}
        </Text>
      ) : null}
      {picks.length > 0 ? (
        <View style={{ gap: spacing.sm }} testID="discover-balanced">
          <Text variant="title2" accessibilityRole="header">
            {t('discover.screen.balancedTitle')}
          </Text>
          <PlaceTiles start={start} items={picks.map((pick) => tile(pick.ranked, t('discover.screen.balancedFor', { name: nameOf(pick.userId) }), `pick-${pick.ranked.place.id}`))} />
        </View>
      ) : null}
      {featured ? (
        <View style={{ gap: spacing.sm }} testID="discover-featured">
          <PartnerMention kind="featured" name={featured.partnership.partnerName} />
          <PlaceTiles items={[tile(featured.ranked, t('partners.mention.featured'), 'discover-featured-place')]} />
        </View>
      ) : null}
      {list.length === 0 && wanted.length > 0 && all.length > 0 ? (
        <View style={{ gap: spacing.md, alignItems: 'center', paddingVertical: spacing.lg }} testID="family-diets-none">
          <Text tone="secondary" align="center">
            {t('discover.diets.none')}
          </Text>
          <MapSearchButton words={t('discover.diets.mapWords', { diets: wanted.map(dietLabel).join(' ').toLowerCase() })} city={placeName} testID="family-diets-map" />
        </View>
      ) : list.length === 0 && nearMe && candidates.length > 0 ? (
        <EmptyState
          icon="locate-outline"
          title={t('discover.screen.empty')}
          message={at ? t('discover.screen.nothingNearMe', { at }) : t('discover.screen.emptyHint')}
          actionLabel={at && anchors.some((item) => item.key === 'city') ? t('discover.screen.backToCity', { at }) : undefined}
          onAction={() => setAround('city')}
          testID="family-near-me-none"
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title={candidates.length === 0 ? t('discover.screen.noCityTitle') : t('discover.screen.empty')}
          message={!anchor ? `${t('discover.screen.noCityHint')}\n\n${t('discover.screen.noAnchor')}` : candidates.length === 0 ? t('discover.screen.noCityHint') : t('discover.screen.emptyHint')}
          testID="discover-empty"
        />
      ) : (
        <PlaceTiles hero={hero} start={start} items={page.map((entry) => tile(entry))} />
      )}
      {list.length > limit ? <Button title={tn('discover.screen.moreCount', list.length - limit)} variant="ghost" icon="chevron-down" onPress={() => setLimit(limit + PAGE)} testID="discover-more" /> : null}
      {resort && anchor?.key === 'city' && list.length <= limit && reachKm < FARTHER_KM ? (
        <Button
          title={t('discover.screen.farther')}
          variant="ghost"
          icon="expand-outline"
          onPress={() => {
            setRadius(FARTHER_KM);
            setLimit(Math.max(limit, list.length + PAGE));
          }}
          testID="discover-farther"
        />
      ) : null}
      <CatalogStatus stay={stayCatalog} when="pending" compact />
      {/* Jamais autour de moi : la recherche enverrait ma position à OpenStreetMap. */}
      {anchor && !nearMe ? <OsmCard center={anchor} radiusKm={searchKm} snow={resort !== null || ctx.trip.type === 'ski' || family === 'snow'} /> : null}
      {legend ? (
        <Text variant="caption" tone="tertiary" align="center">
          {legend}
        </Text>
      ) : null}
      <Button title={t('partners.rules.link')} variant="ghost" icon="information-circle-outline" onPress={() => router.push('/suggestions')} testID="discover-rules" />
    </>
  );

  if (family === 'events')
    return (
      <PicturePage title={at && at.length <= 24 ? t('discover.explore.eventsAt', { at }) : familyLabel('events')} colors={familyColors.events} right={mapButton} testID="family-screen">
        <SlotTargetBanner tripId={tripId} userId={me.id} />
        <EventsList ctx={ctx} explorer={explorer} />
      </PicturePage>
    );

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          colors={colors}
          sticker={width < ROOMY ? undefined : STICKERS[family]}
          title={title}
          subtitle={subtitle}
          back
          right={
            <>
              {mapButton}
              <View>
                <IconButton
                  icon="options-outline"
                  onPress={() => setFilters(true)}
                  accessibilityLabel={`${activeFilters > 0 ? tn('discover.screen.filtersActive', activeFilters) : t('discover.screen.filters')}. ${[anchor?.label, `${reachKm} km`, activeBrand].filter(Boolean).join(' · ')}`}
                  testID="discover-filters"
                />
                {activeFilters > 0 ? <Badge count={activeFilters} style={styles.count} /> : null}
              </View>
            </>
          }
        />
      }
      testID="family-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }} testID={`family-${family}`}>
        <SlotTargetBanner tripId={tripId} userId={me.id} />
        {places}
      </View>
      <FiltersSheet
        visible={filters}
        onClose={() => setFilters(false)}
        userId={me.id}
        explorer={explorer}
        onAround={(key) => {
          setAround(key);
          setLimit(PAGE);
        }}
        onRadius={(km) => {
          setRadius(km);
          setLimit(PAGE);
        }}
        brands={brands}
        brand={activeBrand}
        onBrand={setBrand}
        allPrices={allPrices}
        onAllPrices={setAllPrices}
      />
      {family === 'eat' ? <DietSheet visible={dieting} onClose={() => setDieting(false)} userId={me.id} places={all.map((entry) => entry.place)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  count: { position: 'absolute', top: -4, right: -4 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
