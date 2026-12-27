import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { PLACE_PARTNERSHIPS } from '@/data/partners';
import { formatTime, todayISO } from '@/domain/dates';
import { applyBudget } from '@/domain/budget';
import { featuredPartnerPlace } from '@/domain/partners';
import { companionFilters, isCompanionFilter, isCompanionOnly, matchesCompanion, withoutDog, type CompanionFilter } from '@/domain/companions';
import { balancedPicks, brandsOf, DEFAULT_RADIUS_KM, hasBrand, normalizeSearch, osmCacheKey, rankPlaces, THRILL_RADIUS_KM, type Place } from '@/domain/places';
import { farParksNear } from '@/domain/farParks';
import { areaPlaces } from '@/domain/tripCatalog';
import { FAR_PARKS } from '@/data/catalog';
import { cityNetworkOf, isLive } from '@/data/transport/planNetworks';
import { fitsShelf, isShelf, shelvesOf, type ShelfKey } from '@/domain/shelves';
import { SIGHT_KM } from '@/domain/sights';
import { knownPlacePhoto } from '@/services/placePhotos';
import type { InterestTheme } from '@/domain/types';
import { INTEREST_THEMES } from '@/domain/interests';
import { fittingThemes, isGuidedTheme, kindFits, offeredThemes, tripStyle } from '@/domain/themeGroups';
import { PartnerMention } from '@/features/partners';
import { CatalogStatus } from '@/features/stay/CatalogStatus';
import { excursionsPath } from '@/features/planning/excursionDisplay';
import { matchesPath } from '@/features/stay/stayDisplay';
import { StayShortcuts } from '@/features/stay/StayShortcuts';
import { useNearby } from '@/features/stay/useNearby';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { WishesEntryCard } from '@/features/wishes/WishesEntryCard';
import { t, tn } from '@/i18n';
import { useCompanions } from '@/services/companions';
import { setDiscoverRadius } from '@/services/discover';
import { useOsmCache } from '@/services/discoverOsm';
import {
  Button,
  Card,
  CategoryTiles,
  Chip,
  EmptyState,
  Icon,
  IconButton,
  ListRow,
  Screen,
  ScreenHeader,
  Sheet,
  SubTabs,
  Text,
  useTheme,
  type CategoryTileOption,
  type SubTabOption,
} from '@/ui';

import { FarParksSheet } from './FarParksSheet';
import { findPlace, placePath, SHELF_LOOKS, shelfLabel, swipePath, THEME_ICONS, THEME_TONES, themeLabel } from './discoverDisplay';
import { DiscoverMap } from './DiscoverMap';
import { GroupSummaryCard } from './GroupSummaryCard';
import { IdeasActions } from './IdeasActions';
import { LiveSearchCard } from './LiveSearchCard';
import { OsmCard } from './OsmCard';
import { PlaceCard } from './PlaceCard';
import { PlaceShelf } from './PlaceShelf';
import { RadiusPicker } from './RadiusPicker';
import { SeasonalEventsBlock } from './SeasonalEventsBlock';
import { SkiResortCard } from './SkiResortCard';
import { StayHomeCard } from '@/features/stay/StayHomeCard';
import { clearSlotTarget, slotTargetLabel, useSlotTarget } from './slotTarget';
import { ThemeFilterSheet } from './ThemeFilterSheet';
import { useDiscoverData } from './useDiscoverData';
import { withStayPlaces } from './useShelves';
import { levelLabel, useTripBudget } from './useTripBudget';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';

type ViewMode = 'list' | 'map';
type Panel = 'ideas' | 'agenda' | 'practical' | 'wishes';
type ThemeFilter = 'all' | 'group' | InterestTheme | CompanionFilter;

const PAGE = 15;

const ALL_TILE: CategoryTileOption<ThemeFilter> = {
  value: 'all',
  label: t('discover.screen.allThemes'),
  icon: 'apps-outline',
  tone: 'primary',
  testID: 'discover-theme-all',
};
const GROUP_TILE: CategoryTileOption<ThemeFilter> = {
  value: 'group',
  label: t('discover.screen.groupThemes'),
  icon: 'people-circle-outline',
  tone: 'accent',
  testID: 'discover-theme-group',
};
const THEME_TILES: CategoryTileOption<ThemeFilter>[] = INTEREST_THEMES.map((theme) => ({
  value: theme,
  label: themeLabel(theme),
  icon: THEME_ICONS[theme],
  tone: THEME_TONES[theme],
  testID: `discover-theme-${theme}`,
}));

/** « Avec un bébé / un enfant / un animal » : des idées regroupées par genre de lieu (`src/domain/companions.ts`). */
const COMPANION_TILES: Record<CompanionFilter, CategoryTileOption<ThemeFilter>> = {
  baby: { value: 'baby', label: t('discover.screen.withBaby'), icon: 'footsteps-outline', tone: 'primary', testID: 'discover-with-baby' },
  child: { value: 'child', label: t('discover.screen.withChild'), icon: 'rocket-outline', tone: 'success', testID: 'discover-with-child' },
  pet: { value: 'pet', label: t('discover.screen.withPet'), icon: 'paw-outline', tone: 'accent', testID: 'discover-with-pet' },
};
const COMPANION_HINTS = {
  baby: 'discover.screen.withBabyHint',
  child: 'discover.screen.withChildHint',
  pet: 'discover.screen.withPetHint',
} as const;

const PANELS: SubTabOption<Panel>[] = [
  { value: 'ideas', label: t('discover.panels.ideas'), icon: 'bulb-outline', tone: 'warning' },
  { value: 'agenda', label: t('discover.panels.agenda'), icon: 'calendar-outline', tone: 'primary' },
  { value: 'practical', label: t('discover.panels.practical'), icon: 'storefront-outline', tone: 'success' },
  { value: 'wishes', label: t('discover.panels.wishes'), icon: 'heart-outline', tone: 'accent' },
];

/**
 * Onglet « Explorer », en quatre volets : Idées (lieux classés selon les goûts du groupe), Agenda (fêtes,
 * festivals, matchs), Pratique (station, courses, transports, catalogue du séjour) et Envies.
 */
export function DiscoverScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable edges={['top']} />;
  // `key` : changer d'identité repart des goûts de la nouvelle personne.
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
  const params = useLocalSearchParams<{ around?: string | string[]; panel?: string | string[] }>();
  const panelParam = Array.isArray(params.panel) ? params.panel[0] : params.panel;
  const aroundParam = Array.isArray(params.around) ? params.around[0] : params.around;
  const data = useDiscoverData(ctx);
  // Case de la « Proposition de séjour » à remplir : rappel discret en haut (« Pour mardi matin »).
  const slotTarget = useSlotTarget(tripId, me.id);
  const { city, places, profiles, agreement, myRow, steps, center, radiusKm, seasonal, stay, placeName, resort, centerKnown, reachKm: aroundKm } = data;

  const peopleWithThemes = profiles.filter((profile) => profile.themes.length > 0).length;
  const style = tripStyle(ctx.trip);
  const groupThemes = useMemo(
    () => fittingThemes(INTEREST_THEMES.filter((theme) => profiles.some((profile) => profile.themes.includes(theme))), style),
    [profiles, style],
  );
  const [filter, setFilter] = useState<ThemeFilter>(groupThemes.length > 0 ? 'group' : 'all');
  // Un rayon ouvert en entier (« Bien manger ») ; `null` : tous les rayons, ou le thème choisi.
  const [shelf, setShelf] = useState<ShelfKey | null>(null);
  // Bébé, enfant, animal du voyage (dit sur ce téléphone) : leurs pastilles passent devant.
  const counts = useCompanions(tripId, me.id);
  const companions = companionFilters(counts);
  // Les pastilles « Avec… » n'existent que si le voyageur l'a dit (« Avec vous ») : décoché ailleurs, le filtre retombe.
  const withFilter: CompanionFilter | null = isCompanionFilter(filter) && companions.includes(filter) ? filter : null;
  const noDog = withoutDog(counts);
  // Enseigne choisie (« Basic-Fit ») : pour retrouver sa salle de sport ou sa boutique à l'étranger.
  const [brand, setBrand] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('list');
  const [mapPlan, setMapPlan] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  // Feuille ouverte depuis la rangée d'actions d'« Idées ».
  const [sheet, setSheet] = useState<'themes' | 'filters' | 'farParks' | null>(null);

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
  const [panel, setPanel] = useState<Panel>('ideas');
  // « Vos événements » (fin de « Ça vous tente ? ») ouvre l'Agenda (`agendaPath`).
  const [lastPanel, setLastPanel] = useState<string | undefined>(undefined);
  if (panelParam !== lastPanel) {
    setLastPanel(panelParam);
    if (panelParam?.startsWith('agenda')) setPanel('agenda');
    // « Que faire à Annecy ? » (page du voyage) ouvre un rayon (`shelfPath`).
    const wanted = panelParam?.startsWith('rayon-') ? panelParam.split('-')[1] : null;
    if (isShelf(wanted)) {
      setPanel('ideas');
      setView('list');
      setFilter('all');
      setShelf(wanted);
      setLimit(PAGE);
    }
  }
  // L'onglet reste ouvert : « Activités proches de celle-ci » lui arrive par l'adresse, après coup.
  const [lastAround, setLastAround] = useState(aroundParam);
  if (aroundParam !== lastAround) {
    setLastAround(aroundParam);
    if (aroundParam) {
      setAnchorKey(aroundParam);
      setPanel('ideas');
      setLimit(PAGE);
    }
  }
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
    return withStayPlaces(places, [...stayPlaces, ...osmPlaces]);
  }, [places, stayPlaces, osmPlaces]);
  // Aires de jeux et parcs à chiens : seulement sous leur pastille « Avec… » (ils noieraient les autres idées).
  const pool = useMemo(
    () => (withFilter ? candidates.filter((place) => matchesCompanion(place, withFilter, { withoutDog: noDog })) : candidates.filter((place) => !isCompanionOnly(place.kind) && kindFits(place.kind, style))),
    [candidates, withFilter, noDog, style],
  );

  const themes: InterestTheme[] = filter === 'all' || withFilter || shelf ? [] : filter === 'group' ? groupThemes : [filter as InterestTheme];
  // Sensations fortes : souvent hors des villes, on regarde jusqu'à 25 km quel que soit le rayon réglé.
  // Destination hors catalogue (Laponie) : les lieux connus sont loin les uns des autres, on les montre tous depuis le centre.
  // Les rayons regardent toujours aux environs : un lac ou une grotte n'est pas au centre-ville.
  const browsing = view === 'list' && !withFilter && (filter === 'all' || filter === 'group');
  const wideKm = anchor?.key === 'city' ? Math.max(radiusKm, aroundKm ?? 0, browsing ? SIGHT_KM : 0) : radiusKm;
  const reachKm = filter === 'thrills' ? Math.max(wideKm, THRILL_RADIUS_KM) : wideKm;
  // Budget : ce qui dépasse est mis de côté (même repère pour tous les lieux, partenaires compris).
  const budget = useTripBudget(ctx);
  const [showAllPrices, setShowAllPrices] = useState(false);
  const rankedByTaste = useMemo(
    () =>
      rankPlaces(pool, {
        profiles,
        anchor,
        radiusKm: reachKm,
        themes,
        excludeIds: anchor?.placeId ? [anchor.placeId] : [],
      }).filter(
        // Autour d'une étape : le lieu de l'étape lui-même (à quelques mètres) n'est pas une suggestion.
        (entry) => !anchor?.key.startsWith('event:') || (entry.distanceMeters ?? 0) > 60,
      ),
    // `themes` est recalculé à partir de `filter` et `groupThemes`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pool, profiles, anchor, reachKm, filter, groupThemes, shelf],
  );
  const budgeted = useMemo(
    () => applyBudget(rankedByTaste, budget.levels, showAllPrices),
    [rankedByTaste, budget.levels, showAllPrices],
  );
  // Enseignes des lieux montrés ; le tri n'est proposé que pour un thème précis qui en compte plusieurs.
  const brands = useMemo(
    () => (filter === 'all' || filter === 'group' || isCompanionFilter(filter) ? [] : brandsOf(budgeted.list.map((entry) => entry.place))),
    [budgeted.list, filter],
  );
  const activeBrand = brand && brands.some((item) => item.brand === brand) ? brand : null;
  const ranked = useMemo(
    () => budgeted.list.filter((entry) => (!activeBrand || hasBrand(entry.place, activeBrand)) && (!shelf || fitsShelf(shelf, entry.place))),
    [budgeted.list, activeBrand, shelf],
  );
  // Sans thème précis : des rayons, pas une longue liste.
  const shelves = useMemo(() => (browsing && !shelf ? shelvesOf(ranked, style, (place) => !!knownPlacePhoto(place)) : []), [browsing, shelf, ranked, style]);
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
  const farParks = useMemo(() => farParksNear(FAR_PARKS, anchor, candidates), [anchor, candidates]);
  const subtitle = city ? t('discover.screen.subtitleCity', { city: city.name }) : resort ? resort.name : placeName ? t('discover.screen.subtitleAround', { city: placeName }) : t('discover.screen.subtitleNoCity');
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));

  const groupCards = (
    <>
      <WishesEntryCard tripId={tripId} agreement={agreement} myRow={myRow} />
      <GroupSummaryCard tripId={tripId} agreement={agreement} myRow={myRow} usersById={usersById} />
    </>
  );
  // « Ça vous tente ? » : les idées une par une (carte dans Envies, pastille dans Idées).
  const openSwipe = () => router.push(swipePath(tripId));
  const swipeCard =
    places.length > 0 ? (
      <Card
        onPress={openSwipe}
        accessibilityLabel={`${t('discover.swipe.entryTitle')}. ${t('discover.swipe.entryHint')}`}
        testID="discover-swipe">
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
    ) : null;
  const shown = ranked.slice(0, view === 'map' ? 20 : limit);
  const filterSummary = [anchor?.label, `${reachKm} km`, activeBrand].filter(Boolean).join(' · ');
  // Filtres qui ne sont pas à leur valeur de départ : point de départ, rayon, enseigne, prix.
  const activeFilters = [anchor?.key !== anchors[0]?.key, radiusKm !== DEFAULT_RADIUS_KM, activeBrand !== null, showAllPrices].filter(Boolean).length;
  // Ce qui va avec ce voyage, le plus parlant devant : pas de sortie en ville pour un bivouac, ni de thème sans aucun lieu
  // autour du séjour. Les goûts du groupe et le filtre en cours restent toujours là.
  const nearby = useNearby(ctx, places);
  const kept = [...groupThemes, ...themes];
  const offered = offeredThemes(style, { nearby, chosen: kept });
  const themeTiles = [
    ALL_TILE,
    ...(groupThemes.length > 0 ? [GROUP_TILE] : []),
    ...companions.map((companion) => COMPANION_TILES[companion]),
    ...offered.flatMap((theme) => THEME_TILES.filter((tile) => tile.value === theme)),
  ];
  const openShelf = (next: ShelfKey | null) => {
    setShelf(next);
    setLimit(PAGE);
  };
  // Une ligne sous les pastilles : ce que le filtre regroupe, sans rien promettre sur les lieux.
  const filterHint = withFilter
    ? t(withFilter === 'pet' && noDog ? 'discover.screen.withoutDogHint' : COMPANION_HINTS[withFilter])
    : filter === 'thrills'
      ? t('discover.screen.thrillsHint', { km: reachKm })
      : filter === 'snow'
        ? t('discover.screen.polarHint')
        : null;
  const placeCard = (entry: (typeof ranked)[number], index: number) => (
    <PlaceCard
      key={entry.place.id}
      ranked={entry}
      usersById={usersById}
      meId={me.id}
      peopleWithThemes={peopleWithThemes}
      // Les numéros ne servent qu'au plan simplifié : la carte montre des icônes.
      eyebrow={view === 'map' && mapPlan ? `${index + 1}` : undefined}
      compact={view === 'map'}
      onPress={() => open(entry.place.id)}
      testID={`discover-place-${entry.place.id}`}
    />
  );

  const excursionsRow = (
    <Card padding="none">
      <ListRow
        title={t('planning.excursion.find.open')}
        subtitle={t('planning.excursion.find.openHint')}
        left={<Icon name="compass-outline" tone="warning" />}
        onPress={() => router.push(excursionsPath(tripId))}
        chevron
        testID="discover-excursions"
      />
    </Card>
  );

  // --- Idées : les lieux, et rien d'autre ------------------------------------------------------
  const ideas = anchor ? (
          <>
            {/* --- Une seule rangée d'actions : les photos passent d'abord -------------------- */}
            <IdeasActions
              onSwipe={view === 'list' && places.length > 0 ? openSwipe : undefined}
              theme={shelf ? { label: shelfLabel(shelf), icon: SHELF_LOOKS[shelf].icon } : (themeTiles.find((tile) => tile.value === filter) ?? ALL_TILE)}
              onThemes={() => setSheet('themes')}
              onFilters={() => setSheet('filters')}
              activeFilters={activeFilters}
              summary={filterSummary}
              onFarParks={farParks.length > 0 ? () => setSheet('farParks') : undefined}
            />
            {filterHint ? (
              <Text variant="footnote" tone="secondary" testID="discover-filter-hint">
                {filterHint}
              </Text>
            ) : null}
            {view === 'list' && isGuidedTheme(filter) ? excursionsRow : null}
            <ThemeFilterSheet
              visible={sheet === 'themes'}
              onClose={() => setSheet(null)}
              options={themeTiles}
              value={filter}
              onChange={(next) => {
                setFilter(next);
                openShelf(null);
              }}
            />
            <FarParksSheet visible={sheet === 'farParks'} onClose={() => setSheet(null)} items={farParks} onOpen={open} />
            <Sheet visible={sheet === 'filters'} onClose={() => setSheet(null)} title={t('discover.screen.filters')} scroll testID="discover-filters-sheet">
              <View style={{ gap: spacing.lg }}>
                {/* --- Autour de… et rayon ------------------------------------------------ */}
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="semibold" tone="secondary">
                  {t('discover.screen.around')}
                </Text>
                <CategoryTiles
                  options={anchors.map((item) => ({
                    value: item.key,
                    label: item.label,
                    icon: item.key === 'city' ? 'navigate-outline' : item.key.startsWith('event:') ? 'calendar-outline' : 'heart-outline',
                    tone: item.key === 'city' ? 'primary' : item.key.startsWith('event:') ? 'success' : 'accent',
                    testID: `discover-anchor-${item.key}`,
                  }))}
                  value={anchor.key}
                  onChange={(key) => {
                    setAnchorKey(key);
                    setLimit(PAGE);
                  }}
                  accessibilityLabel={t('discover.screen.around')}
                  testID="discover-anchors"
                />
                <RadiusPicker value={radiusKm} onChange={(km) => void setDiscoverRadius(km)} testID="discover-radius" />
              </View>

              {/* --- Enseigne (salles de sport, boutiques…) : seulement s'il y en a plusieurs --- */}
              {brands.length > 1 ? (
                <View style={{ gap: spacing.sm }}>
                  <Text variant="subhead" weight="semibold" tone="secondary">
                    {t('discover.screen.brandsFilter')}
                  </Text>
                  <CategoryTiles
                    options={[
                      { value: '', label: t('discover.screen.allBrands'), testID: 'discover-brand-all' },
                      ...brands.slice(0, 12).map((item) => ({
                        value: item.brand,
                        label: item.brand,
                        count: item.count,
                        accessibilityLabel: t('discover.screen.brandA11y', { brand: item.brand, count: item.count }),
                        testID: `discover-brand-${normalizeSearch(item.brand).replace(/ /g, '-')}`,
                      })),
                    ]}
                    value={activeBrand ?? ''}
                    onChange={(brand) => setBrand(brand || null)}
                    accessibilityLabel={t('discover.screen.brandsFilter')}
                    testID="discover-brands"
                  />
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
            </Sheet>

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

            {/* --- Les rayons : chacun sa rangée de photos ------------------------------ */}
            {shelves.length > 0 ? (
              <View style={{ gap: spacing.lg, marginHorizontal: -spacing.lg }} testID="discover-shelves">
                {shelves.map((item) => (
                  <PlaceShelf
                    key={item.key}
                    title={shelfLabel(item.key)}
                    places={item.places}
                    onOpen={open}
                    onAll={() => openShelf(item.key)}
                    allLabel={t('discover.shelves.allA11y', { shelf: shelfLabel(item.key), count: item.total })}
                    testID={`shelf-${item.key}`}
                  />
                ))}
              </View>
            ) : null}
            {shelf ? (
              <Button title={t('discover.shelves.back')} variant="secondary" size="sm" icon="chevron-back" onPress={() => openShelf(null)} testID="shelf-back" />
            ) : null}

            {/* --- Suggestions : un rayon ou un thème en entier, ou la carte ------------- */}
            {shelves.length > 0 ? null : (
            <View style={{ gap: spacing.sm }}>
              <View style={styles.between}>
                <Text variant="title2" accessibilityRole="header" testID="discover-suggestions-title">
                  {shelf ? shelfLabel(shelf) : t('discover.screen.suggestions')}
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
                  radiusKm={reachKm}
                  places={ranked}
                  about={`${filter} ${activeBrand ?? ''}`}
                  height={400}
                  onOpen={open}
                  onPlan={setMapPlan}
                  testID="discover-map"
                />
              ) : null}
              {shown.map(placeCard)}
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
            )}

            <CatalogStatus stay={stayCatalog} when="pending" compact />
            <OsmCard center={anchor} radiusKm={radiusKm} snow={resort !== null || ctx.trip.type === 'ski' || filter === 'snow'} />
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
  ) : (
    <EmptyState
      icon="compass-outline"
      title={t('discover.screen.noCityTitle')}
      message={`${t('discover.screen.noCityHint')}\n\n${t('discover.screen.noAnchor')}`}
      testID="discover-no-anchor"
    />
  );

  // --- Agenda : ce qui ne dure pas (fêtes, festivals, matchs, boutiques éphémères) --------------
  const hasAgenda = (city && seasonal.during.length + seasonal.later.length > 0) || (stay && placeName) || stayCatalog.focus;
  const agenda = hasAgenda ? (
    <>
      {city ? <SeasonalEventsBlock mode="during" items={seasonal.during} cityName={city.name} tripId={tripId} meId={me.id} /> : null}
      <StayShortcuts tripId={tripId} stay={stayCatalog} show="matches" />
      {/* Ce qui change chaque semaine : une recherche web, rien d'inventé. */}
      {stay && placeName ? (
        <LiveSearchCard placeName={placeName} stayStart={stay.start} onMatches={() => router.push(matchesPath(tripId))} />
      ) : null}
      {excursionsRow}
      {city ? <SeasonalEventsBlock mode="later" items={seasonal.later} cityName={city.name} tripId={tripId} meId={me.id} /> : null}
    </>
  ) : (
    <EmptyState icon="calendar-outline" title={t('discover.panels.agendaEmpty')} message={t('discover.panels.agendaEmptyHint')} testID="discover-agenda-empty" />
  );

  // --- Pratique : la vie sur place ---------------------------------------------------------------
  const network = cityNetworkOf(placeName ?? '');
  const practical = (
    <>
      {resort ? <SkiResortCard resort={resort} stayStart={stay?.start ?? null} /> : null}
      <StayHomeCard ctx={ctx} />
      <StayShortcuts tripId={tripId} stay={stayCatalog} show="daily" withPet={companions.includes('pet')} />
      <Card padding="none">
        <ListRow
          title={t('discover.panels.transport')}
          subtitle={t('discover.panels.transportHint')}
          left={<Icon name="navigate-outline" tone="primary" />}
          onPress={() => router.push(`/trip/${tripId}/transport`)}
          chevron
          testID="discover-transport"
        />
        {network ? (
          <ListRow
            title={t(isLive(network) ? 'live.entryTitle' : 'linePlan.title')}
            subtitle={isLive(network) ? t('live.cityTitle', { city: network.city }) : t('linePlan.cityIn3d', { city: network.city })}
            left={<Icon name={isLive(network) ? 'bus-outline' : 'git-branch-outline'} tone="primary" />}
            onPress={() => router.push(`/trip/${tripId}/live?network=${network.id}`)}
            chevron
            testID="discover-live"
          />
        ) : null}
      </Card>
      <CatalogStatus stay={stayCatalog} when="pending" />
      <CatalogStatus stay={stayCatalog} when="ready" />
    </>
  );

  const wishes = (
    <>
      {groupCards}
      {swipeCard}
    </>
  );

  // Des rendez-vous tombent pendant le séjour : leur nombre sur l'onglet Agenda.
  const panels = PANELS.map((option) => (option.value === 'agenda' && city ? { ...option, badge: seasonal.during.length } : option));

  return (
    <Screen
      scroll
      scrollKey={panel}
      edges={['top']}
      header={
        <View style={{ paddingBottom: spacing.sm }}>
          <ScreenHeader
            title={t('discover.title')}
            subtitle={subtitle}
            right={
              <>
                {panel === 'ideas' && anchor ? (
                  <IconButton
                    icon={view === 'map' ? 'list-outline' : 'map-outline'}
                    onPress={() => setView(view === 'map' ? 'list' : 'map')}
                    accessibilityLabel={t(view === 'map' ? 'discover.screen.viewList' : 'discover.screen.viewMap')}
                    testID="discover-view"
                  />
                ) : null}
                <CurrentUserChip />
              </>
            }
          />
          <SubTabs options={panels} value={panel} onChange={setPanel} accessibilityLabel={t('discover.panels.label')} testID="discover-panels" />
        </View>
      }
      testID="discover-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }} testID={`discover-panel-${panel}`}>
        <StopSwitcher trip={ctx.trip} />
        {slotTarget ? (
          <View style={[styles.budgetRow, { gap: spacing.sm }]} testID="discover-slot-target">
            <Icon name="calendar-outline" size={18} tone="primary" />
            <Text variant="footnote" weight="semibold" tone="primary" style={styles.flex}>
              {slotTargetLabel(slotTarget)}
            </Text>
            <IconButton icon="close" onPress={clearSlotTarget} accessibilityLabel={t('wishes.organizeScreen.forSlotClear')} testID="discover-slot-target-clear" />
          </View>
        ) : null}
        {panel === 'ideas' ? ideas : panel === 'agenda' ? agenda : panel === 'practical' ? practical : wishes}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  budgetRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
});
