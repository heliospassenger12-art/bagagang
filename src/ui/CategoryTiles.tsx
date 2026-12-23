import { useRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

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

/** Sur un iPhone de 390 pt, la quatrième tuile dépasse : on voit que la rangée défile. */
const TILE_WIDTH = 92;
const MAX_FONT_SCALE = 1.3;

/**
 * Choix d'une catégorie parmi beaucoup : des tuiles colorées (icône au-dessus du nom) sur deux rangées qui
 * défilent ensemble, de bord à bord. Même langage visuel que `SubTabs`, réservé aux sous-onglets d'un écran.
 */
export function CategoryTiles<T extends string>({ options, value, onChange, accessibilityLabel, testID }: CategoryTilesProps<T>) {
  const { spacing } = useTheme();
  const { fontScale } = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);

  const gap = spacing.sm;
  // La tuile s'élargit avec le texte agrandi, pour ne pas couper les noms.
  const width = Math.round(TILE_WIDTH * Math.min(MAX_FONT_SCALE, Math.max(1, fontScale)));
  const perRow = Math.ceil(options.length / 2);
  const rows = [options.slice(0, perRow), options.slice(perRow)];

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={accessibilityLabel}
      style={{ marginHorizontal: -spacing.lg }}
      contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap }]}
      testID={testID}>
      {rows.map((row, index) => (
        <View key={index} style={[styles.row, { gap }]}>
          {row.map((option, column) => (
            <CategoryTile
              key={option.value}
              option={option}
              selected={option.value === value}
              width={width}
              onPress={() => {
                if (option.value === value) return;
                // Une tuile à moitié sortie revient à l'écran, avec sa voisine de gauche.
                scroller.current?.scrollTo({ x: Math.max(0, (column - 1) * (width + gap)), animated: true });
                onChange(option.value);
              }}
            />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

interface CategoryTileProps {
  option: CategoryTileOption<string>;
  selected: boolean;
  width: number;
  onPress: () => void;
}

function CategoryTile({ option, selected, width, onPress }: CategoryTileProps) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  const palette = tonePalette(theme, option.tone ?? 'primary');
  return (
    <PressableScale
      onPress={onPress}
      haptic={selected ? undefined : 'selection'}
      scaleTo={0.93}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      {...a11yState({ selected })}
      style={[
        styles.tile,
        {
          width,
          borderRadius: radius.xl,
          paddingHorizontal: spacing.xs,
          backgroundColor: selected ? palette.solid : palette.soft,
        },
      ]}
      testID={option.testID}>
      <PopIcon name={option.icon} selected={selected} size={24} color={selected ? palette.onSolid : palette.fg} />
      <Text
        variant="footnote"
        weight={selected ? 'bold' : 'semibold'}
        align="center"
        numberOfLines={2}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[styles.label, selected ? { color: palette.onSolid } : null]}>
        {option.label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: 'column' },
  row: { flexDirection: 'row' },
  tile: { minHeight: 74, paddingVertical: 6, gap: 2, alignItems: 'center', justifyContent: 'center' },
  label: { lineHeight: 16 },
});
