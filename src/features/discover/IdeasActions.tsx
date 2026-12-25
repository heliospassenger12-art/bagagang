import { StyleSheet, View } from 'react-native';

import { t, tn } from '@/i18n';
import { Badge, Icon, PressableScale, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

import { ChipScroller } from './ChipScroller';

export interface IdeasActionsProps {
  /** « Ça vous tente ? » ; absent en vue carte ou sans lieu à proposer. */
  onSwipe?: () => void;
  /** Le thème montré (« Goûts du groupe ») : la pastille l'écrit et ouvre la liste. */
  theme: { label: string; icon?: IconName };
  onThemes: () => void;
  onFilters: () => void;
  /** Nombre de filtres qui ne sont pas à leur valeur de départ ; rien à zéro. */
  activeFilters: number;
  /** D'où part la recherche (« Centre de Lyon · 3 km »). */
  summary: string;
  /** « À une journée » ; absent quand aucun grand parc n'est à portée. */
  onFarParks?: () => void;
}

/** En haut d'« Idées » : UNE seule rangée de pastilles, puis les photos. Thèmes et filtres s'ouvrent en feuille. */
export function IdeasActions({ onSwipe, theme, onThemes, onFilters, activeFilters, summary, onFarParks }: IdeasActionsProps) {
  const { spacing } = useTheme();
  const filters = activeFilters > 0 ? `${t('discover.screen.filters')}, ${tn('discover.screen.filtersActive', activeFilters)}` : t('discover.screen.filters');
  return (
    <View style={{ gap: spacing.xs }}>
      <ChipScroller accessibilityLabel={t('discover.screen.actions')} testID="discover-actions">
        {onSwipe ? (
          <ActionPill
            label={t('discover.swipe.entryTitle')}
            icon="heart"
            tone="accent"
            solid
            onPress={onSwipe}
            accessibilityLabel={`${t('discover.swipe.entryTitle')}. ${t('discover.swipe.entryHint')}`}
            testID="discover-swipe"
          />
        ) : null}
        <ActionPill
          label={theme.label}
          icon={theme.icon ?? 'apps-outline'}
          more
          onPress={onThemes}
          accessibilityLabel={`${t('discover.screen.themesFilter')} : ${theme.label}`}
          testID="discover-themes"
        />
        <ActionPill
          label={t('discover.screen.filters')}
          icon="options-outline"
          count={activeFilters}
          onPress={onFilters}
          accessibilityLabel={`${filters}. ${summary}`}
          testID="discover-filters"
        />
        {onFarParks ? (
          <ActionPill
            label={t('discover.farParks.short')}
            icon="balloon-outline"
            onPress={onFarParks}
            accessibilityLabel={t('discover.farParks.title')}
            testID="far-parks-toggle"
          />
        ) : null}
      </ChipScroller>
      {activeFilters > 0 ? (
        <Text variant="footnote" tone="secondary" numberOfLines={1} testID="discover-filter-summary">
          {summary}
        </Text>
      ) : null}
    </View>
  );
}

interface ActionPillProps {
  label: string;
  icon: IconName;
  tone?: Tone;
  /** Couleur pleine : l'action principale de la rangée. */
  solid?: boolean;
  /** Petite flèche : la pastille ouvre un choix. */
  more?: boolean;
  count?: number;
  onPress: () => void;
  accessibilityLabel: string;
  testID: string;
}

function ActionPill({ label, icon, tone = 'primary', solid = false, more = false, count = 0, onPress, accessibilityLabel, testID }: ActionPillProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const palette = tonePalette(theme, tone);
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      scaleTo={0.95}
      // 40 pt de haut : la zone tactile est étendue à 44 pt (la rangée garde 2 pt de marge en haut et en bas).
      hitSlop={{ top: 2, bottom: 2 }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.pill,
        {
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          gap: spacing.xs,
          backgroundColor: solid ? palette.solid : colors.surface,
          borderColor: solid ? palette.solid : colors.border,
        },
      ]}
      testID={testID}>
      <Icon name={icon} size={18} color={solid ? palette.onSolid : palette.fg} />
      <Text variant="subhead" weight={solid ? 'bold' : 'medium'} numberOfLines={1} maxFontSizeMultiplier={1.3} style={solid ? { color: palette.onSolid } : null}>
        {label}
      </Text>
      {more ? <Icon name="chevron-down" size={14} tone="secondary" /> : null}
      {count > 0 ? <Badge count={count} tone="primary" style={styles.badge} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth * 2 },
  badge: { alignSelf: 'center' },
});
