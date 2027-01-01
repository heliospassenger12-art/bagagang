import { ScrollView, StyleSheet } from 'react-native';

import type { ExploreKey } from '@/domain/families';
import { t } from '@/i18n';
import { a11yState, elevation, Icon, PressableScale, Text, useTheme } from '@/ui';

import { FAMILY_LOOKS, familyLabel } from './explore';

export interface FamilyPillsProps {
  families: readonly ExploreKey[];
  /** `null` : « Tout ». */
  value: ExploreKey | null;
  onChange: (key: ExploreKey | null) => void;
  /** Montre une pastille « tout » en tête, avec ce mot. */
  anyLabel?: string;
  /** Le nom écrit pour une de ces pastilles, quand ce n'est pas celui de sa famille. */
  named?: { key: ExploreKey; name?: string };
  testID: string;
}

/** Une rangée de familles à toucher, d'un bord à l'autre de l'écran. */
export function FamilyPills({ families, value, onChange, anyLabel, named, testID }: FamilyPillsProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const options = [...(anyLabel ? [{ key: null, icon: null, label: anyLabel }] : []), ...families.map((key) => ({ key, icon: FAMILY_LOOKS[key].icon, label: (key === named?.key && named.name) || familyLabel(key) }))];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={t('discover.explore.families')}
      style={styles.fixed}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingVertical: 4, gap: spacing.sm }}
      testID={testID}>
      {options.map(({ key, icon, label }) => {
        const selected = key === value;
        return (
          <PressableScale
            key={key ?? 'any'}
            haptic="selection"
            onPress={() => onChange(key)}
            accessibilityRole="button"
            accessibilityLabel={label}
            {...a11yState({ selected })}
            style={[elevation(theme, 'sm'), styles.pill, { backgroundColor: selected ? colors.primary : colors.surface, borderRadius: radius.pill, gap: 6 }]}
            testID={`${testID}-${key ?? 'any'}`}>
            {icon ? <Icon name={icon} size={16} tone={selected ? 'onPrimary' : 'default'} /> : null}
            <Text variant="subhead" weight="semibold" tone={selected ? 'onPrimary' : 'default'} maxFontSizeMultiplier={1.3}>
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fixed: { flexGrow: 0 },
  pill: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
});
