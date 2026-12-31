import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, SectionList, View } from 'react-native';

import { flagOf } from '@/domain/flag';
import type { CountryTile } from '@/domain/ideas';
import { CONTINENTS } from '@/domain/tops';
import { t, tn } from '@/i18n';
import { useCountries } from '@/services/ideas';
import { EmptyState, Screen, ScreenHeader, Text, useTheme } from '@/ui';

import { photoSource, zoneLabel } from './ideaDisplay';
import { countryLabel, countryPath } from './ideaPaths';
import { IdeaResults, IdeaSearchField } from './IdeaSearch';
import { PhotoRow } from './PhotoRow';

/** Tous les pays, rangés par continent puis par ordre alphabétique. */
export function CountriesScreen() {
  const { colors, spacing } = useTheme();
  const [typed, setTyped] = useState('');
  const { data: tiles, failed, retry } = useCountries();
  const sections = useMemo(
    () =>
      CONTINENTS.map((continent) => ({
        title: zoneLabel(continent),
        data: (tiles ?? []).filter((tile) => tile.continent === continent).sort((a, b) => countryLabel(a.code).localeCompare(countryLabel(b.code), 'fr')),
      })),
    [tiles],
  );
  const codes = useMemo(() => tiles?.map((tile) => tile.code) ?? [], [tiles]);
  const renderItem = ({ item }: { item: CountryTile }) => (
    <PhotoRow title={countryLabel(item.code)} subtitle="" source={photoSource(item.photo, 250)} icon="flag-outline" emoji={flagOf(item.code)} onPress={() => router.push(countryPath(item.code))} testID={`ideas-country-${item.code}`} />
  );
  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader look="countries" sticker="worldGlobe" title={t('ideas.allCountries')} subtitle={tiles ? tn('ideas.countryCount', tiles.length) : undefined} back>
          <IdeaSearchField value={typed} onChange={setTyped} />
        </ScreenHeader>
      }
      testID="ideas-countries-screen">
      {typed.trim().length > 1 ? (
        <View style={{ paddingHorizontal: spacing.lg }}>
          <IdeaResults text={typed} codes={codes} />
        </View>
      ) : tiles ? (
        <SectionList
          sections={sections}
          keyExtractor={(tile) => tile.code}
          renderItem={renderItem}
          renderSectionHeader={({ section }) => (
            <Text variant="title2" accessibilityRole="header" style={{ backgroundColor: colors.background, paddingVertical: spacing.sm }}>
              {section.title}
            </Text>
          )}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          initialNumToRender={12}
          windowSize={7}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
        />
      ) : failed ? (
        <EmptyState sticker="beacon" title={t('ideas.offline')} actionLabel={t('ideas.retry')} onAction={retry} testID="ideas-offline" />
      ) : (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('ideas.loading')} />
      )}
    </Screen>
  );
}
