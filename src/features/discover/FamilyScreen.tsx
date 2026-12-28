import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { PLACE_PARTNERSHIPS } from '@/data/partners';
import { todayISO } from '@/domain/dates';
import { isExploreKey, kindsIn, type ExploreKey } from '@/domain/families';
import { featuredPartnerPlace } from '@/domain/partners';
import { balancedPicks, brandsOf, DEFAULT_RADIUS_KM, hasBrand, type Place, type RankedPlace } from '@/domain/places';
import { PartnerMention } from '@/features/partners';
import { CatalogStatus } from '@/features/stay/CatalogStatus';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { Badge, Button, Chip, EmptyState, IconButton, Screen, ScreenHeader, Text, useTheme } from '@/ui';
import { familyColors } from '@/ui/familyColors';

import { ChipScroller } from './ChipScroller';
import { kindLabel, placePath } from './discoverDisplay';
import { EventsList } from './EventsList';
import { familyLabel } from './explore';
import { FiltersSheet } from './FiltersSheet';
import { OsmCard } from './OsmCard';
import { PicturePage } from './PicturePage';
import { PlaceCard } from './PlaceCard';
import { SkiResortCard } from './SkiResortCard';
import { SlotTargetBanner } from './SlotTargetBanner';
import { useExplorer } from './useExplorer';

const PAGE = 15;
const HINTS = { baby: 'discover.screen.withBabyHint', child: 'discover.screen.withChildHint', pet: 'discover.screen.withPetHint' } as const;
const labelOf = (place: Place) => kindLabel(place.kind, place.topKind, place.name);

/** Une grande image d'Explorer, ouverte : ses lieux, du plus au moins fait pour le gang. `?f=see&around=<lieu>`. */
export function FamilyScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ f?: string; around?: string }>();
  if (!ctx) return <TripUnavailable />;
  const family: ExploreKey = isExploreKey(params.f) ? params.f : 'all';
  return <FamilyContent key={`${ctx.me.id}-${family}-${params.around ?? ''}`} ctx={ctx} family={family} startAround={params.around} />;
}

function FamilyContent({ ctx, family, startAround }: { ctx: TripContext; family: ExploreKey; startAround?: string }) {
  const { tripId, me, usersById } = ctx;
  const { spacing } = useTheme();
  const [around, setAround] = useState(startAround);
  const [allPrices, setAllPrices] = useState(false);
  const [brand, setBrand] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [filters, setFilters] = useState(false);
  const explorer = useExplorer(ctx, { around, allPrices });
  const { anchor, anchors, reachKm, placesOf, peopleWithThemes, stayCatalog, candidates, noDog } = explorer;
  const { resort, stay, radiusKm, placeName, profiles } = explorer.data;

  const all = placesOf(family);
  const brands = brandsOf(all.map((entry) => entry.place));
  const activeBrand = brand && brands.some((item) => item.brand === brand) ? brand : null;
  const kinds = kindsIn(all, labelOf);
  const activeKind = kind && kinds.some((item) => item.label === kind) ? kind : null;
  const list = all.filter(({ place }) => (!activeKind || labelOf(place) === activeKind) && (!activeBrand || hasBrand(place, activeBrand)));
  // Les goûts du gang : d'abord un peu pour chacun, sans que personne soit oublié.
  const picks = family === 'gang' && !activeKind ? balancedPicks(list, profiles, 4) : [];
  // Encart « Partenaire » : au plus un lieu, pris PARMI ceux de la liste (son ordre ne change pas).
  const featured = featuredPartnerPlace(list, PLACE_PARTNERSHIPS, todayISO(), peopleWithThemes > 0);

  const open = (placeId: string) => router.push(placePath(tripId, placeId, anchor?.key));
  const activeFilters = [anchor?.key !== anchors[0]?.key, radiusKm !== DEFAULT_RADIUS_KM, activeBrand !== null, allPrices].filter(Boolean).length;
  const aroundPlace = family === 'all' && anchor && anchor.key !== 'city';
  const title = aroundPlace ? t('discover.explore.nearby') : familyLabel(family);
  const subtitle = aroundPlace ? anchor.label : placeName || undefined;
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));
  const card = (entry: RankedPlace, eyebrow?: string, testID?: string) => (
    <PlaceCard key={testID ?? entry.place.id} ranked={entry} usersById={usersById} meId={me.id} peopleWithThemes={peopleWithThemes} eyebrow={eyebrow} onPress={() => open(entry.place.id)} testID={testID ?? `discover-place-${entry.place.id}`} />
  );

  const places = (
    <>
      {family === 'snow' && resort ? <SkiResortCard resort={resort} stayStart={stay?.start ?? null} /> : null}
      {family === 'baby' || family === 'child' || family === 'pet' ? (
        <Text variant="footnote" tone="secondary" testID="discover-filter-hint">
          {t(family === 'pet' && noDog ? 'discover.screen.withoutDogHint' : HINTS[family])}
        </Text>
      ) : null}
      {kinds.length > 0 ? (
        <ChipScroller accessibilityLabel={t('discover.explore.kinds')} testID="family-kinds">
          <Chip label={t('discover.families.any')} selected={!activeKind} onPress={() => setKind(null)} testID="family-kind-any" />
          {kinds.map(({ label }, index) => (
            <Chip
              key={label}
              label={label}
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
      {picks.length > 0 ? (
        <View style={{ gap: spacing.sm }} testID="discover-balanced">
          <Text variant="title2" accessibilityRole="header">
            {t('discover.screen.balancedTitle')}
          </Text>
          {picks.map((pick) => card(pick.ranked, t('discover.screen.balancedFor', { name: nameOf(pick.userId) }), `pick-${pick.ranked.place.id}`))}
        </View>
      ) : null}
      {featured ? (
        <View style={{ gap: spacing.sm }} testID="discover-featured">
          <PartnerMention kind="featured" name={featured.partnership.partnerName} />
          {card(featured.ranked, t('partners.mention.featured'), 'discover-featured-place')}
        </View>
      ) : null}
      {list.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title={candidates.length === 0 ? t('discover.screen.noCityTitle') : t('discover.screen.empty')}
          message={!anchor ? `${t('discover.screen.noCityHint')}\n\n${t('discover.screen.noAnchor')}` : candidates.length === 0 ? t('discover.screen.noCityHint') : t('discover.screen.emptyHint')}
          testID="discover-empty"
        />
      ) : (
        list.slice(0, limit).map((entry) => card(entry))
      )}
      {list.length > limit ? <Button title={tn('discover.screen.moreCount', list.length - limit)} variant="ghost" icon="chevron-down" onPress={() => setLimit(limit + PAGE)} testID="discover-more" /> : null}
      <CatalogStatus stay={stayCatalog} when="pending" compact />
      {anchor ? <OsmCard center={anchor} radiusKm={radiusKm} snow={resort !== null || ctx.trip.type === 'ski' || family === 'snow'} /> : null}
      <Text variant="caption" tone="tertiary" align="center">
        {t('discover.stars.explain')}
      </Text>
      <Button title={t('partners.rules.link')} variant="ghost" icon="information-circle-outline" onPress={() => router.push('/suggestions')} testID="discover-rules" />
    </>
  );

  if (family === 'events')
    return (
      <PicturePage title={placeName && placeName.length <= 22 ? t('discover.explore.eventsAt', { city: placeName }) : familyLabel('events')} colors={familyColors.events} testID="family-screen">
        <SlotTargetBanner tripId={tripId} userId={me.id} />
        <EventsList ctx={ctx} explorer={explorer} />
      </PicturePage>
    );

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={title}
          subtitle={subtitle}
          back
          right={
            <View>
              <IconButton
                icon="options-outline"
                onPress={() => setFilters(true)}
                accessibilityLabel={`${activeFilters > 0 ? tn('discover.screen.filtersActive', activeFilters) : t('discover.screen.filters')}. ${[anchor?.label, `${reachKm} km`, activeBrand].filter(Boolean).join(' · ')}`}
                testID="discover-filters"
              />
              {activeFilters > 0 ? <Badge count={activeFilters} style={styles.count} /> : null}
            </View>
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
        explorer={explorer}
        onAround={(key) => {
          setAround(key);
          setLimit(PAGE);
        }}
        brands={brands}
        brand={activeBrand}
        onBrand={setBrand}
        allPrices={allPrices}
        onAllPrices={setAllPrices}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ count: { position: 'absolute', top: -4, right: -4 } });
