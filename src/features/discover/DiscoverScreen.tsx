import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { searchRanked } from '@/domain/families';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';
import { CatalogStatus } from '@/features/stay/CatalogStatus';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { BrandTitle, Button, Card, elevation, EmptyState, Icon, ListRow, PressableScale, Screen, Text, useBarColor, useSafeInsets, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

import { placePath, swipePath } from './discoverDisplay';
import { ExplorerMap } from './ExplorerMap';
import { familyPath, searchWords } from './explore';
import { FamilyTile } from './FamilyTile';
import { FarParksSheet } from './FarParksSheet';
import { OsmCard } from './OsmCard';
import { PlaceCard } from './PlaceCard';
import { PlaceSearchField } from './PlaceSearchField';
import { RoundIcon, WishesHeart } from './RoundIcon';
import { SlotTargetBanner } from './SlotTargetBanner';
import { useExplorer } from './useExplorer';

const MOST_FOUND = 30;

/**
 * Onglet « Explorer » : une question, « Envie de quoi à Annecy ? », et de grandes images à toucher. « Surprends-moi ! » donne les idées
 * une par une (`SwipeScreen`), le bouton carte montre la même chose sur la ville en 3D (`ExplorerMap`), le cœur garde les envies.
 */
export function DiscoverScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable edges={['top']} />;
  // `key` : changer d'identité repart des goûts de la nouvelle personne.
  return <DiscoverContent key={ctx.me.id} ctx={ctx} />;
}

function DiscoverContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me, usersById, trip } = ctx;
  const theme = useTheme();
  const { radius, spacing } = theme;
  const explorer = useExplorer(ctx);
  const { anchor, ranked, tiles, stayCatalog, farParks, wishCount, peopleWithThemes, data } = explorer;
  const [onMap, setOnMap] = useState(false);
  const [query, setQuery] = useState('');
  const [parks, setParks] = useState(false);
  const insets = useSafeInsets();
  const focused = useIsFocused();
  const mapShown = onMap && anchor !== null;
  useBarColor(focused && !mapShown ? brand.colors.lagon : null);
  const searching = query.trim().length > 1;
  const found = useMemo(() => (searching ? searchRanked(ranked, query, searchWords).slice(0, MOST_FOUND) : []), [searching, ranked, query]);

  const open = (placeId: string) => router.push(placePath(tripId, placeId));
  const leaveMap = () => {
    setOnMap(false);
    setQuery('');
  };
  if (onMap && anchor) return <ExplorerMap ctx={ctx} explorer={explorer} query={query} onQuery={setQuery} onTiles={leaveMap} />;

  const place = data.placeName ?? '';
  const title = place && place.length <= 22 ? t('discover.explore.question', { city: place }) : t('discover.explore.questionHere');
  const eventCount = data.city ? data.seasonal.during.length : 0;

  const results =
    found.length === 0 ? (
      <Text tone="secondary" align="center" style={{ paddingVertical: spacing.xl }} testID="explore-nothing">
        {t('discover.explore.nothing')}
      </Text>
    ) : (
      found.map((entry) => (
        <PlaceCard key={entry.place.id} ranked={entry} usersById={usersById} meId={me.id} peopleWithThemes={peopleWithThemes} compact onPress={() => open(entry.place.id)} testID={`discover-place-${entry.place.id}`} />
      ))
    );

  const surprise = (
      <PressableScale
        haptic="light"
        onPress={() => router.push(swipePath(tripId))}
        accessibilityRole="button"
        accessibilityLabel={`${t('discover.explore.surprise')} ${t('discover.explore.surpriseHint')}`}
        style={[styles.surprise, elevation(theme, 'md'), { backgroundColor: brand.colors.soleil, borderRadius: radius.xl, paddingHorizontal: spacing.lg, gap: spacing.md }]}
        testID="discover-swipe">
        <Icon name="shuffle" size={34} color={brand.colors.nuit} />
        <View style={styles.flex}>
          <BrandTitle size={22} color={brand.colors.nuit}>
            {t('discover.explore.surprise')}
          </BrandTitle>
          <Text variant="footnote" weight="medium" style={{ color: brand.colors.nuit }}>
            {t('discover.explore.surpriseHint')}
          </Text>
        </View>
      </PressableScale>
  );

  const home = (
    <>
      {tiles.length > 0 ? (
        <View style={[styles.grid, { gap: spacing.md }]} testID="explore-tiles-grid">
          {tiles.map((family) => (
            <FamilyTile key={family} family={family} count={family === 'events' ? eventCount : 0} onPress={() => router.push(familyPath(tripId, family))} />
          ))}
          {/* Un nombre impair : la dernière image garde sa taille au lieu de s'étirer. */}
          {tiles.length % 2 === 1 ? <View style={styles.hole} /> : null}
        </View>
      ) : null}
      {ranked.length === 0 ? (
        <EmptyState
          icon="compass-outline"
          title={t('discover.screen.noCityTitle')}
          message={anchor ? t('discover.screen.noCityHint') : `${t('discover.screen.noCityHint')}\n\n${t('discover.screen.noAnchor')}`}
          testID="discover-empty"
        />
      ) : null}
      {ranked.length === 0 && anchor ? <OsmCard center={anchor} radiusKm={data.radiusKm} snow={data.resort !== null || trip.type === 'ski'} /> : null}
      <CatalogStatus stay={stayCatalog} when="pending" compact />
      {farParks.length > 0 ? (
        <Card padding="none">
          <ListRow title={t('discover.farParks.title')} subtitle={t('discover.farParks.hint')} left={<Icon name="car-outline" tone="primary" />} onPress={() => setParks(true)} chevron testID="far-parks-toggle" />
        </Card>
      ) : null}
      <Button title={t('partners.rules.link')} variant="ghost" size="sm" icon="information-circle-outline" onPress={() => router.push('/suggestions')} testID="discover-rules" />
    </>
  );

  return (
    <Screen scroll padded={false} edges={[]} testID="discover-screen">
      {focused ? <StatusBar style="light" /> : null}
      {/* Le haut de la page est aux couleurs de la marque, comme l'accueil. */}
      <View style={[styles.top, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: insets.top + spacing.md, paddingBottom: spacing.lg }]}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <BrandTitle size={30} color={brand.colors.sable}>
              {title}
            </BrandTitle>
          </View>
          {anchor ? <RoundIcon icon="map-outline" onPress={() => setOnMap(true)} accessibilityLabel={t('discover.explore.toMap')} testID="explore-map-open" /> : null}
          <WishesHeart tripId={tripId} count={wishCount} />
        </View>
        <PlaceSearchField value={query} onChange={setQuery} />
        {searching ? null : surprise}
      </View>
      <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl }}>
        <StopSwitcher trip={trip} />
        <SlotTargetBanner tripId={tripId} userId={me.id} />
        {searching ? results : home}
      </View>
      <FarParksSheet visible={parks} onClose={() => setParks(false)} items={farParks} onOpen={open} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  surprise: { minHeight: 78, flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  hole: { flexBasis: '47%', flexGrow: 1 },
});
