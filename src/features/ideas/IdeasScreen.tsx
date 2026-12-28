import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { countriesOf } from '@/domain/ideas';
import { CONTINENTS, TOP_KINDS, type Continent, type TopKind } from '@/domain/tops';
import { lookOf } from '@/features/inspiration/envieLook';
import { KindTile } from '@/features/tops/TopKindTile';
import { t } from '@/i18n';
import { useCountries, useZoneIdeas } from '@/services/ideas';
import { Chip, EmptyState, InfoButton, Screen, ScreenHeader, useTheme } from '@/ui';

import { ideaInfo, photoSource, zoneLabel } from './ideaDisplay';
import { countryLabel, countryPath, zoneListPath } from './ideaPaths';
import { IdeaRail } from './IdeaRail';
import { IdeaResults, IdeaSearchField } from './IdeaSearch';
import { PhotoCard } from './PhotoCard';
import { Rail } from './Rail';
import { useIdeaSheet } from './useIdeaSheet';

const ZONES: readonly (Continent | null)[] = [null, ...CONTINENTS];
/** Les tops qui font rêver d'abord ; les autres sont derrière « Tout voir ». */
const TOPS: readonly TopKind[] = ['beach', 'nationalpark', 'castle', 'waterfall', 'village', 'hike', 'volcano', 'island', 'park', 'unesco', 'coaster', 'canyon'];
/** L'endroit regardé reste le même quand on revient. */
let lastZone: Continent | null = null;
const NO_CODES: readonly string[] = [];

/** « Je cherche des idées » : une recherche, un continent, puis des rangées de photos. Tout mène à un voyage. */
export function IdeasScreen() {
  const { colors, spacing } = useTheme();
  const [typed, setTyped] = useState('');
  const [zone, setZone] = useState<Continent | null>(lastZone);
  const { data: page, failed, retry } = useZoneIdeas(zone);
  const { data: tiles } = useCountries();
  const { open, sheet } = useIdeaSheet();
  const countries = useMemo(() => (tiles ? countriesOf(tiles, zone).slice(0, 14) : []), [tiles, zone]);
  const codes = useMemo(() => tiles?.map((tile) => tile.code) ?? NO_CODES, [tiles]);
  const searching = typed.trim().length > 1;

  return (
    <Screen
      scroll
      padded={false}
      scrollKey={searching ? 'search' : (zone ?? 'world')}
      header={
        <View style={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
          <ScreenHeader title={t('ideas.title')} back right={<InfoButton title={t('ideas.title')} lines={ideaInfo()} testID="ideas-info" />} />
          <IdeaSearchField value={typed} onChange={setTyped} />
        </View>
      }
      testID="ideas-screen">
      {searching ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}>
          <IdeaResults text={typed} codes={codes} />
        </View>
      ) : (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xxl }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }} accessibilityLabel={t('tops.where')}>
            {ZONES.map((one) => (
              <Chip
                key={one ?? 'world'}
                label={zoneLabel(one)}
                selected={one === zone}
                onPress={() => {
                  lastZone = one;
                  setZone(one);
                }}
                testID={`ideas-zone-${one ?? 'world'}`}
              />
            ))}
          </ScrollView>
          {page ? (
            <>
              <IdeaRail title={t('ideas.sights')} ideas={page.sights} onOpen={open} all={zoneListPath(zone, 'sights')} testID="ideas-sights" />
              <IdeaRail title={t('ideas.odd')} ideas={page.odd} onOpen={open} all={zoneListPath(zone, 'odd')} testID="ideas-odd" />
            </>
          ) : failed ? (
            <EmptyState icon="cloud-offline-outline" title={t('ideas.offline')} actionLabel={t('ideas.retry')} onAction={retry} testID="ideas-offline" />
          ) : (
            <ActivityIndicator style={styles.waiting} color={colors.primary} accessibilityLabel={t('ideas.loading')} />
          )}
          {countries.length > 0 ? (
            <Rail title={t('ideas.countries')} onAll={() => router.push('/ideas/countries')} testID="ideas-countries">
              {countries.map((tile) => (
                <PhotoCard
                  key={tile.code}
                  title={countryLabel(tile.code)}
                  source={photoSource(tile.photo)}
                  icon="flag-outline"
                  width={150}
                  height={150}
                  onPress={() => router.push(countryPath(tile.code))}
                  testID={`ideas-land-${tile.code}`}
                />
              ))}
            </Rail>
          ) : null}
          <Rail title={t('ideas.tops')} onAll={() => router.push('/tops')} testID="ideas-tops">
            {TOPS.filter((kind) => TOP_KINDS.includes(kind)).map((kind) => (
              <KindTile key={kind} kind={kind} style={styles.top} />
            ))}
          </Rail>
          <Rail title={t('ideas.themes')} onAll={() => router.push('/inspiration')} testID="ideas-themes">
            {INSPIRATION.map((theme) => (
              <PhotoCard
                key={theme.key}
                title={theme.title}
                source={lookOf(theme.key).poster}
                icon="compass-outline"
                width={140}
                height={200}
                onPress={() => router.push(`/inspiration/${theme.key}`)}
                testID={`ideas-theme-${theme.key}`}
              />
            ))}
          </Rail>
        </View>
      )}
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  waiting: { height: 200 },
  top: { width: 170, flexGrow: 0, height: 120 },
});
