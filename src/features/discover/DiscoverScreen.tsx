import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { PLACE_PARTNERSHIPS } from '@/data/partners';
import { formatTime, todayISO } from '@/domain/dates';
import { applyBudget } from '@/domain/budget';
import { featuredPartnerPlace } from '@/domain/partners';
import { balancedPicks, brandsOf, hasBrand, normalizeSearch, osmCacheKey, rankPlaces, type Place } from '@/domain/places';
import { areaPlaces } from '@/domain/tripCatalog';
import type { InterestTheme } from '@/domain/types';
import { INTEREST_THEMES } from '@/domain/interests';
import { PartnerMention } from '@/features/partners';
import { CatalogStatus } from '@/features/stay/CatalogStatus';
import { matchesPath } from '@/features/stay/stayDisplay';
import { StayShortcuts } from '@/features/stay/StayShortcuts';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { TripUnavailable } from '@/features/trip';
import { WishesEntryCard } from '@/features/wishes/WishesEntryCard';
import { t, tn } from '@/i18n';
import { setDiscoverRadius } from '@/services/discover';
import { useOsmCache } from '@/services/discoverOsm';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Icon,
  MoreOptions,
  Screen,
  ScreenHeader,
  SegmentedControl,
  Text,
  useTheme,
  type SegmentedOption,
} from '@/ui';

import { ChipScroller } from './ChipScroller';
import { findPlace, placePath, THEME_ICONS, themeLabel } from './discoverDisplay';
import { DiscoverMap } from './DiscoverMap';
import { GroupSummaryCard } from './GroupSummaryCard';
import { LiveSearchCard } from './LiveSearchCard';
import { OsmCard } from './OsmCard';
import { PlaceCard } from './PlaceCard';
import { RadiusPicker } from './RadiusPicker';
import { SeasonalEventsBlock } from './SeasonalEventsBlock';
import { SkiResortCard } from './SkiResortCard';
import { useDiscoverData } from './useDiscoverData';
import { levelLabel, useTripBudget } from './useTripBudget';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';

type ViewMode = 'list' | 'map';
type ThemeFilter = 'all' | 'group' | InterestTheme;

const PAGE = 15;

const VIEW_OPTIONS: SegmentedOption<ViewMode>[] = [
  { value: 'list', label: t('discover.screen.viewList'), icon: 'list-outline' },
  { value: 'map', label: t('discover.screen.viewMap'), icon: 'map-outline' },
];

/** « Découvrir » : activités proches de la vôtre, classées selon les goûts du groupe. */
export function DiscoverScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : changer d'identité (« Je suis… ») repart des goûts de la nouvelle personne.
  return <DiscoverContent key={ctx.me.id} ctx={ctx} />;
}

interface Anchor {
  key: string;
  label: string;
  latitude: number;
  longitude: number;
  /** Lieu à ne pas se proposer à lui-même. */
  placeId?: string;
}

function DiscoverContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me, usersById } = ctx;
  const { spacing } = useTheme();
  const params = useLocalSearchParams<{ around?: string | string[] }>();
  const aroundParam = Array.isArray(params.around) ? params.around[0] : params.around;
  const data = useDiscoverData(ctx);
  const { city, places, profiles, agreement, myRow, steps, center, radiusKm, seasonal, stay, placeName, resort, centerKnown } = data;

  const peopleWithThemes = profiles.filter((profile) => profile.themes.length > 0).length;
  const groupThemes = useMemo(
    () => INTEREST_THEMES.filter((theme) => profiles.some((profile) => profile.themes.includes(theme))),
    [profiles],
  );
  const [filter, setFilter] = useState<ThemeFilter>(groupThemes.length > 0 ? 'group' : 'all');
  // Enseigne choisie (« Basic-Fit ») : pour retrouver sa salle de sport ou sa boutique à l'étranger.
  const [brand, setBrand] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('list');
  const [limit, setLimit] = useState(PAGE);

  // --- Points de départ possibles : centre de la ville, étapes du programme, envies ----------
  const anchors = useMemo(() => {
    const list: Anchor[] = [];
    if (city) list.push({ key: 'city', label: t('discover.screen.aroundCity', { city: city.name }), ...city.center });
    // Lieu connu hors catalogue (station de ski, idée de « Où partir ? ») : son nom ; sinon le milieu des étapes.
    else if (center) list.push({ key: 'city', label: centerKnown ? t('discover.screen.aroundCity', { city: placeName }) : t('discover.screen.aroundPosition'), ...center });
    for (const step of steps) {
      list.push({
        key: `event:${step.event.id}`,
        label: `${formatTime(step.event.startsAt, step.event.startTimezone)} · ${step.event.title}`,
        ...step.point,
      });
    }
    for (const wish of myRow?.wishes ?? []) {
      list.push({ key: wish.placeId, label: wish.name, latitude: wish.latitude, longitude: wish.longitude, placeId: wish.placeId });
    }
    // Lieu choisi depuis une fiche (« Activités proches de celle-ci »).
    if (aroundParam && !list.some((anchor) => anchor.key === aroundParam)) {
      const place = findPlace(aroundParam);
      if (place) list.splice(1, 0, { key: place.id, label: place.name, latitude: place.latitude, longitude: place.longitude, placeId: place.id });
    }
    return list;
  }, [city, center, centerKnown, placeName, steps, myRow, aroundParam]);

  const [anchorKey, setAnchorKey] = useState<string>(aroundParam ?? 'city');
  const anchor = anchors.find((item) => item.key === anchorKey) ?? anchors[0] ?? null;
  // Lieux OpenStreetMap déjà trouvés autour de ce point (gardés sur le téléphone, voir `OsmCard`).
  const osmKey = anchor ? osmCacheKey(anchor, radiusKm) : '';
  const osmEntry = useOsmCache((state) => (osmKey ? state.entries[osmKey] : undefined));
  const osmPlaces = useMemo<Place[]>(() => osmEntry?.places ?? [], [osmEntry]);

  // Catalogue du séjour : ce qui a été téléchargé d'avance autour de l'étape regardée.
  const stayCatalog = useStayCatalog(ctx);
  const stayPlaces = useMemo<Place[]>(() => areaPlaces(stayCatalog.area), [stayCatalog.area]);

  // --- Lieux : catalogue + catalogue du séjour + recherche OpenStreetMap (sans doublon) --------
  const candidates = useMemo(() => {
    const known = new Set(places.map((place) => normalizeSearch(place.name)));
    const ids = new Set<string>();
    const extra: Place[] = [];
    for (const place of [...stayPlaces, ...osmPlaces]) {
      const name = normalizeSearch(place.name);
      if (known.has(name) || ids.has(place.id)) continue;
      ids.add(place.id);
      extra.push(place);
    }
    return [...places, ...extra];
  }, [places, stayPlaces, osmPlaces]);

  const themes: InterestTheme[] = filter === 'all' ? [] : filter === 'group' ? groupThemes : [filter];
  // Budget : ce qui dépasse est mis de côté (même repère pour tous les lieux, partenaires compris).
  const budget = useTripBudget(ctx);
  const [showAllPrices, setShowAllPrices] = useState(false);
  const rankedByTaste = useMemo(
    () =>
      rankPlaces(candidates, {
        profiles,
        anchor,
        radiusKm,
        themes,
        excludeIds: anchor?.placeId ? [anchor.placeId] : [],
      }).filter(
        // Autour d'une étape : le lieu de l'étape lui-même (à quelques mètres) n'est pas une suggestion.
        (entry) => !anchor?.key.startsWith('event:') || (entry.distanceMeters ?? 0) > 60,
      ),
    // `themes` est recalculé à partir de `filter` et `groupThemes`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [candidates, profiles, anchor, radiusKm, filter, groupThemes],
  );
  const budgeted = useMemo(
    () => applyBudget(rankedByTaste, budget.levels, showAllPrices),
    [rankedByTaste, budget.levels, showAllPrices],
  );
  // Enseignes des lieux montrés ; le tri n'est proposé que pour un thème précis qui en compte plusieurs.
  const brands = useMemo(
    () => (filter === 'all' || filter === 'group' ? [] : brandsOf(budgeted.list.map((entry) => entry.place))),
    [budgeted.list, filter],
  );
  const activeBrand = brand && brands.some((item) => item.brand === brand) ? brand : null;
  const ranked = useMemo(
    () => (activeBrand ? budgeted.list.filter((entry) => hasBrand(entry.place, activeBrand)) : budgeted.list),
    [budgeted.list, activeBrand],
  );
  const budgetMax = budget.levels.max;
  // « Un peu pour chacun » mélange les goûts de tout le groupe : seulement avec « Goûts du groupe »,
  // jamais quand un thème précis est choisi (on n'y proposerait pas que des musées, par exemple).
  const picks = useMemo(
    () => (peopleWithThemes >= 2 && filter === 'group' && view === 'list' ? balancedPicks(ranked, profiles, 4) : []),
    [ranked, profiles, peopleWithThemes, filter, view],
  );

  // Encart « Partenaire » : au plus un lieu, pris PARMI les suggestions ci-dessous (liste inchangée).
  const featured = useMemo(
    () => (view === 'list' ? featuredPartnerPlace(ranked, PLACE_PARTNERSHIPS, todayISO(), peopleWithThemes > 0) : null),
    [ranked, view, peopleWithThemes],
  );

  const open = (placeId: string) => router.push(placePath(tripId, placeId, anchor?.key));
  const subtitle = city ? t('discover.screen.subtitleCity', { city: city.name }) : resort ? resort.name : t('discover.screen.subtitleNoCity');
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));

  // Les idées d'abord : « Envies » et « Nos envies communes » viennent après le premier bloc d'idées
  // (« Un peu pour chacun », sinon les 3 premières suggestions).
  const groupCards = (
    <>
      <WishesEntryCard tripId={tripId} agreement={agreement} myRow={myRow} />
      <GroupSummaryCard tripId={tripId} agreement={agreement} myRow={myRow} usersById={usersById} />
    </>
  );
  const headCount = view === 'list' && picks.length === 0 ? 3 : 0;
  // Des rendez-vous éphémères sont montrés au-dessus : les lieux deviennent « Toute l'année ».
  const showsSeasonal = view === 'list' && seasonal.during.length > 0;
  const shown = ranked.slice(0, view === 'map' ? 20 : limit);
  const filterSummary = anchor
    ? [anchor.label, `${radiusKm} km`, filter === 'all' ? t('discover.screen.allThemes') : filter === 'group' ? t('discover.screen.groupThemes') : themeLabel(filter), activeBrand]
        .filter(Boolean)
        .join(' · ')
    : undefined;
  const placeCard = (entry: (typeof ranked)[number], index: number) => (
    <PlaceCard
      key={entry.place.id}
      ranked={entry}
      usersById={usersById}
      meId={me.id}
      peopleWithThemes={peopleWithThemes}
      eyebrow={view === 'map' ? `${index + 1}` : undefined}
      compact={view === 'map'}
      onPress={() => open(entry.place.id)}
      testID={`discover-place-${entry.place.id}`}
    />
  );

  return (
    <Screen scroll header={<ScreenHeader title={t('discover.title')} subtitle={subtitle} back />} testID="discover-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <StopSwitcher trip={ctx.trip} />
        {!anchor ? (
          <>
            {groupCards}
          <EmptyState
            icon="compass-outline"
            title={t('discover.screen.noCityTitle')}
            message={`${t('discover.screen.noCityHint')}\n\n${t('discover.screen.noAnchor')}`}
            testID="discover-no-anchor"
          />
          </>
        ) : (
          <>
            {/* --- Catalogue du séjour : tant qu'il se télécharge (« Revenez plus tard… ») ---- */}
            <CatalogStatus stay={stayCatalog} when="pending" />

            {/* --- Station de ski : ce que l'app en sait, et des recherches pour le reste ---- */}
            {resort ? <SkiResortCard resort={resort} stayStart={stay?.start ?? null} /> : null}

            {/* --- « Ça vous tente ? » : les idées une par une ------------------------------ */}
            {places.length > 0 ? (
              <Card onPress={() => router.push(`/trip/${tripId}/discover/swipe`)} accessibilityLabel={`${t('discover.swipe.entryTitle')}. ${t('discover.swipe.entryHint')}`} testID="discover-swipe">
                <View style={[styles.budgetRow, { gap: spacing.md }]}>
                  <Icon name="heart" tone="accent" size={28} />
                  <View style={styles.flex}>
                    <Text variant="headline">{t('discover.swipe.entryTitle')}</Text>
                    <Text variant="footnote" tone="secondary">
                      {t('discover.swipe.entryHint')}
                    </Text>
                  </View>
                  <Icon name="chevron-forward" size={18} tone="tertiary" />
                </View>
              </Card>
            ) : null}

            {/* --- Sur place (courses, pain, pharmacie) et matchs : chacun son écran --------- */}
            <StayShortcuts tripId={tripId} stay={stayCatalog} />

            {/* --- Filtres rangés : les idées passent d'abord ------------------------------ */}
            <MoreOptions title={t('discover.screen.filters')} summary={filterSummary} testID="discover-filters">
              <View style={{ gap: spacing.lg }}>
                {/* --- Autour de… et rayon ------------------------------------------------ */}
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="semibold" tone="secondary">
                  {t('discover.screen.around')}
                </Text>
                <ChipScroller accessibilityLabel={t('discover.screen.around')} testID="discover-anchors">
                  {anchors.map((item) => (
                    <Chip
                      key={item.key}
                      label={item.label}
                      icon={item.key === 'city' ? 'navigate-outline' : item.key.startsWith('event:') ? 'calendar-outline' : 'heart-outline'}
                      selected={item.key === anchor.key}
                      onPress={() => {
                        setAnchorKey(item.key);
                        setLimit(PAGE);
                      }}
                      testID={`discover-anchor-${item.key}`}
                    />
                  ))}
                </ChipScroller>
                <RadiusPicker value={radiusKm} onChange={(km) => void setDiscoverRadius(km)} testID="discover-radius" />
              </View>

              {/* --- Thèmes -------------------------------------------------------------- */}
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="semibold" tone="secondary">
                  {t('discover.screen.themesFilter')}
                </Text>
                <ChipScroller accessibilityLabel={t('discover.screen.themesFilter')} testID="discover-themes">
                  {groupThemes.length > 0 ? (
                    <Chip
                      label={t('discover.screen.groupThemes')}
                      icon="people-outline"
                      selected={filter === 'group'}
                      onPress={() => setFilter('group')}
                      testID="discover-theme-group"
                    />
                  ) : null}
                  <Chip label={t('discover.screen.allThemes')} selected={filter === 'all'} onPress={() => setFilter('all')} testID="discover-theme-all" />
                  {INTEREST_THEMES.map((theme) => (
                    <Chip
                      key={theme}
                      label={themeLabel(theme)}
                      icon={THEME_ICONS[theme]}
                      selected={filter === theme}
                      onPress={() => setFilter(theme)}
                      testID={`discover-theme-${theme}`}
                    />
                  ))}
                </ChipScroller>
              </View>

              {/* --- Enseigne (salles de sport, boutiques…) : seulement s'il y en a plusieurs --- */}
              {brands.length > 1 ? (
                <View style={{ gap: spacing.sm }}>
                  <Text variant="subhead" weight="semibold" tone="secondary">
                    {t('discover.screen.brandsFilter')}
                  </Text>
                  <ChipScroller accessibilityLabel={t('discover.screen.brandsFilter')} testID="discover-brands">
                    <Chip label={t('discover.screen.allBrands')} selected={!activeBrand} onPress={() => setBrand(null)} testID="discover-brand-all" />
                    {brands.slice(0, 12).map((item) => (
                      <Chip
                        key={item.brand}
                        label={`${item.brand} (${item.count})`}
                        accessibilityLabel={t('discover.screen.brandA11y', { brand: item.brand, count: item.count })}
                        selected={activeBrand === item.brand}
                        onPress={() => setBrand(item.brand)}
                        testID={`discover-brand-${normalizeSearch(item.brand).replace(/ /g, '-')}`}
                      />
                    ))}
                  </ChipScroller>
                </View>
              ) : null}

              {/* --- Budget : ce qui oriente les suggestions ------------------------------------ */}
              {budgetMax ? (
                <View style={[styles.budgetRow, { gap: spacing.sm }]} testID="discover-budget">
                  <Text variant="footnote" tone="secondary" style={styles.flex}>
                    {t('budget.discover.line', { meal: levelLabel(budgetMax.mealLevel), activities: levelLabel(budgetMax.activityLevel) })}
                    {budgeted.hidden > 0 ? ` · ${t('budget.discover.hidden', { count: budgeted.hidden })}` : ''}
                  </Text>
                  {budgeted.hidden > 0 || showAllPrices ? (
                    <Chip
                      label={showAllPrices ? t('budget.discover.showLess') : t('budget.discover.showAll')}
                      selected={showAllPrices}
                      onPress={() => setShowAllPrices(!showAllPrices)}
                      testID="discover-budget-toggle"
                    />
                  ) : null}
                </View>
              ) : null}
              </View>
            </MoreOptions>

            <SegmentedControl options={VIEW_OPTIONS} value={view} onChange={setView} accessibilityLabel={t('discover.screen.viewMap')} testID="discover-view" />

            {/* --- Éphémère : fêtes et festivals qui tombent pendant le séjour ------------------ */}
            {view === 'list' && city ? (
              <SeasonalEventsBlock mode="during" items={seasonal.during} cityName={city.name} tripId={tripId} meId={me.id} />
            ) : null}

            {/* --- Un peu pour chacun ----------------------------------------------------- */}
            {picks.length > 0 ? (
              <View style={{ gap: spacing.sm }} testID="discover-balanced">
                <Text variant="title2" accessibilityRole="header">
                  {t('discover.screen.balancedTitle')}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {t('discover.screen.balancedHint')}
                </Text>
                {picks.map((pick) => (
                  <PlaceCard
                    key={`pick-${pick.ranked.place.id}`}
                    ranked={pick.ranked}
                    usersById={usersById}
                    meId={me.id}
                    peopleWithThemes={peopleWithThemes}
                    eyebrow={t('discover.screen.balancedFor', { name: nameOf(pick.userId) })}
                    onPress={() => open(pick.ranked.place.id)}
                  />
                ))}
              </View>
            ) : null}

            {picks.length > 0 ? groupCards : null}

            {/* --- Partenaire (encart séparé, toujours signalé) ---------------------------- */}
            {featured ? (
              <View style={{ gap: spacing.sm }} testID="discover-featured">
                <PartnerMention kind="featured" name={featured.partnership.partnerName} />
                <PlaceCard
                  ranked={featured.ranked}
                  usersById={usersById}
                  meId={me.id}
                  peopleWithThemes={peopleWithThemes}
                  eyebrow={t('partners.mention.featured')}
                  onPress={() => open(featured.ranked.place.id)}
                  testID="discover-featured-place"
                />
              </View>
            ) : null}

            {/* --- Suggestions ------------------------------------------------------------ */}
            <View style={{ gap: spacing.sm }}>
              <View style={styles.between}>
                <Text variant="title2" accessibilityRole="header" testID="discover-suggestions-title">
                  {t(showsSeasonal ? 'discover.seasonal.allYear' : 'discover.screen.suggestions')}
                </Text>
                <Text variant="footnote" tone="secondary" testID="discover-count">
                  {tn('discover.screen.suggestionsCount', ranked.length)}
                </Text>
              </View>
              {ranked.length === 0 ? (
                <EmptyState
                  icon="search-outline"
                  title={candidates.length === 0 ? t('discover.screen.noCityTitle') : t('discover.screen.empty')}
                  message={candidates.length === 0 ? t('discover.screen.noCityHint') : t('discover.screen.emptyHint')}
                  testID="discover-empty"
                />
              ) : view === 'map' ? (
                <DiscoverMap
                  center={anchor}
                  centerLabel={anchor.label}
                  radiusKm={radiusKm}
                  places={ranked}
                  height={360}
                  onOpen={open}
                  testID="discover-map"
                />
              ) : null}
              {shown.slice(0, headCount).map(placeCard)}
              {headCount > 0 ? groupCards : null}
              {shown.slice(headCount).map((entry, index) => placeCard(entry, index + headCount))}
              {view === 'list' && ranked.length > limit ? (
                <Button
                  title={tn('discover.screen.moreCount', ranked.length - limit)}
                  variant="ghost"
                  icon="chevron-down"
                  onPress={() => setLimit(limit + PAGE)}
                  testID="discover-more"
                />
              ) : null}
            </View>

            {/* --- Éphémère : les autres rendez-vous de l'année, rangés --------------------- */}
            {view === 'list' && city ? (
              <SeasonalEventsBlock mode="later" items={seasonal.later} cityName={city.name} tripId={tripId} meId={me.id} />
            ) : null}

            {/* --- Ce qui change chaque semaine : une recherche web, rien d'inventé -------- */}
            {view === 'list' && stay && placeName ? (
              <LiveSearchCard placeName={placeName} stayStart={stay.start} onMatches={() => router.push(matchesPath(tripId))} />
            ) : null}

            <CatalogStatus stay={stayCatalog} when="ready" />
            <OsmCard center={anchor} radiusKm={radiusKm} snow={resort !== null || ctx.trip.type === 'ski'} />
            <Text variant="caption" tone="tertiary" align="center">
              {t('discover.stars.explain')}
            </Text>
            <Button
              title={t('partners.rules.link')}
              variant="ghost"
              icon="information-circle-outline"
              onPress={() => router.push('/suggestions')}
              testID="discover-rules"
            />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  budgetRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
});
