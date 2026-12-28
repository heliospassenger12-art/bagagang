import { router } from 'expo-router';
import { FlatList, View } from 'react-native';

import type { Idea, IdeaCity } from '@/domain/ideas';
import { regionBeside } from '@/domain/towns';
import { KIND_ICONS } from '@/features/discover/discoverDisplay';
import { t } from '@/i18n';
import { townArt } from '@/services/townArt';
import { EmptyState, useTheme } from '@/ui';

import { ideaWhere, photoSource, placeKind } from './ideaDisplay';
import { cityPath } from './ideaPaths';
import { PhotoRow } from './PhotoRow';

export interface IdeaListProps<T extends Idea = Idea> {
  ideas: readonly T[];
  onOpen: (idea: T) => void;
  inCountry?: boolean;
  /** Numérotée : seulement quand l'ordre est celui de la renommée. */
  ranked?: boolean;
}

/** Tous les lieux d'une page, l'un sous l'autre. */
export function IdeaList({ ideas, onOpen, inCountry = false, ranked = false }: IdeaListProps) {
  const { spacing } = useTheme();
  return (
    <FlatList
      data={ideas}
      keyExtractor={(idea) => idea.place.id}
      renderItem={({ item, index }) => (
        <PhotoRow
          title={item.place.name}
          subtitle={[placeKind(item.place), ideaWhere(item, inCountry)].filter(Boolean).join(' · ')}
          note={item.place.odd || undefined}
          source={photoSource(item.photo, 250)}
          icon={KIND_ICONS[item.place.kind]}
          rank={ranked ? index + 1 : undefined}
          onPress={() => onOpen(item)}
          testID={`idea-${index}`}
        />
      )}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      ListEmptyComponent={<EmptyState icon="compass-outline" title={t('ideas.empty')} />}
      initialNumToRender={10}
      windowSize={7}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}
    />
  );
}

/** Toutes les grandes villes d'un pays, les plus peuplées d'abord. */
export function CityList({ cities }: { cities: readonly IdeaCity[] }) {
  const { spacing } = useTheme();
  return (
    <FlatList
      data={cities}
      keyExtractor={(city) => `${city.name}-${city.region}-${city.point.latitude}`}
      renderItem={({ item, index }) => (
        <PhotoRow
          title={item.name}
          subtitle={regionBeside(item.name, item.region)}
          source={townArt(item.name, item.country)}
          icon="business-outline"
          rank={index + 1}
          onPress={() => router.push(cityPath(item))}
          testID={`idea-city-${index}`}
        />
      )}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      initialNumToRender={10}
      windowSize={7}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}
    />
  );
}
