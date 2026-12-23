import { ScrollView, StyleSheet } from 'react-native';

import { a11yState } from './a11y';
import type { IconName } from './Icon';
import { PopIcon } from './PopIcon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { tonePalette, type Tone } from './tones';

export interface CategoryTileOption<T extends string> {
  value: T;
  label: string;
  /** Version au trait (`…-outline`) : la tuile choisie affiche d'office la version pleine. */
  icon: IconName;
  /** Couleur de la tuile (par défaut `primary`). */
  tone?: Tone;
  testID?: string;
}

export interface CategoryTilesProps<T extends string> {
  options: readonly CategoryTileOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Décrit le groupe pour VoiceOver, ex. « Thèmes ». */
  accessibilityLabel: string;
  testID?: string;
}

const MAX_FONT_SCALE = 1.3;

/**
 * Choix d'une catégorie parmi beaucoup : UNE rangée de pastilles sobres qui défile, de bord à bord. Fond
 * neutre, seule l'icône porte la couleur ; la pastille choisie passe en couleur pleine. Volontairement plus
 * discret que `SubTabs`, placé juste au-dessus : deux barres très colorées se feraient concurrence.
 */
export function CategoryTiles<T extends string>({ options, value, onChange, accessibilityLabel, testID }: CategoryTilesProps<T>) {
  const { spacing } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={accessibilityLabel}
      style={{ marginHorizontal: -spacing.lg }}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
      testID={testID}>
      {options.map((option) => (
        <CategoryTile
          key={option.value}
          option={option}
          selected={option.value === value}
          onPress={() => {
            if (option.value !== value) onChange(option.value);
          }}
        />
      ))}
    </ScrollView>
  );
}

interface CategoryTileProps {
  option: CategoryTileOption<string>;
  selected: boolean;
  onPress: () => void;
}

function CategoryTile({ option, selected, onPress }: CategoryTileProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const palette = tonePalette(theme, option.tone ?? 'primary');
  const chosen = tonePalette(theme, 'primary');
  return (
    <PressableScale
      onPress={onPress}
      haptic={selected ? undefined : 'selection'}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      {...a11yState({ selected })}
      style={[
        styles.tile,
        {
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          gap: spacing.xs,
          backgroundColor: selected ? chosen.solid : colors.surface,
          borderColor: selected ? chosen.solid : colors.border,
        },
      ]}
      testID={option.testID}>
      <PopIcon name={option.icon} selected={selected} size={20} color={selected ? chosen.onSolid : palette.fg} />
      <Text
        variant="subhead"
        weight={selected ? 'bold' : 'medium'}
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={selected ? { color: chosen.onSolid } : null}>
        {option.label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth * 2 },
});
