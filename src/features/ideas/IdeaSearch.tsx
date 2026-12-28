import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { ALL_COUNTRIES } from '@/data/destinations';
import { searchCountries } from '@/domain/ideas';
import { regionBeside, type Town } from '@/domain/towns';
import { t } from '@/i18n';
import { townArt } from '@/services/townArt';
import { useTownSearch } from '@/services/towns';
import { Icon, IconButton, Text, TextField, useTheme } from '@/ui';

import { cityPath, countryLabel, countryPath } from './ideaPaths';
import { PhotoRow } from './PhotoRow';

const NAMES = Object.fromEntries(Object.entries(ALL_COUNTRIES).map(([code, { name }]) => [code, name]));

/** « Une ville, un pays… » : on tape, on touche, on y est. */
export function IdeaSearchField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return (
    <TextField
      value={value}
      onChangeText={onChange}
      placeholder={t('ideas.search')}
      accessibilityLabel={t('ideas.search')}
      autoCorrect={false}
      autoCapitalize="words"
      returnKeyType="search"
      maxLength={80}
      left={<Icon name="search" size={18} tone="secondary" />}
      right={value ? <IconButton icon="close-circle" tone="tertiary" onPress={() => onChange('')} accessibilityLabel={t('ideas.searchClear')} testID="ideas-search-clear" /> : undefined}
      testID="ideas-search"
    />
  );
}

/** Ce qui correspond : les pays d'abord, puis les villes, les plus grandes en tête. */
export function IdeaResults({ text, codes }: { text: string; codes: readonly string[] }) {
  const { spacing } = useTheme();
  const { exact, suggestions } = useTownSearch(text, true);
  const countries = useMemo(() => searchCountries(text, NAMES, codes), [text, codes]);
  const towns = useMemo<Town[]>(() => (exact ? [exact, ...suggestions] : suggestions).slice(0, 8), [exact, suggestions]);
  if (countries.length + towns.length === 0) {
    return (
      <Text tone="secondary" align="center" style={{ paddingVertical: spacing.xl }} testID="ideas-search-empty">
        {t('ideas.nothing')}
      </Text>
    );
  }
  return (
    <View style={{ gap: spacing.sm }} testID="ideas-results">
      {countries.map((code) => (
        <PhotoRow key={code} title={countryLabel(code)} subtitle={t('ideas.countries')} source={null} icon="flag-outline" onPress={() => router.push(countryPath(code))} testID={`ideas-country-${code}`} />
      ))}
      {towns.map((town, index) => (
        <PhotoRow
          key={`${town.key}-${town.region}-${index}`}
          title={town.name}
          subtitle={[regionBeside(town.name, town.region), countryLabel(town.country)].filter(Boolean).join(' · ')}
          source={townArt(town.name, town.country)}
          icon="location-outline"
          onPress={() => router.push(cityPath(town))}
          testID={`ideas-town-${index}`}
        />
      ))}
    </View>
  );
}
