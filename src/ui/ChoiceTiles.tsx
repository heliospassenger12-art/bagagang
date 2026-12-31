import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { a11yState } from './a11y';
import { Icon, type IconName } from './Icon';
import { iconColors } from './iconColors';
import { solid } from './IconTile';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface ChoiceTileOption<T extends string> {
  value: T;
  label: string;
  icon: IconName;
  testID?: string;
}

export interface ChoiceTilesProps<T extends string> {
  options: readonly ChoiceTileOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  testID?: string;
}

const GAP = 8;

/** Combien par ligne : des lignes pleines, et des noms qui tiennent sur un petit iPhone. */
function columnsFor(count: number): number {
  if (count <= 4) return count;
  if (count === 5 || count === 6 || count === 9) return 3;
  return 4;
}

/**
 * Un choix parmi quelques sortes (type d'événement, de voyage, de dépense…) : de grosses touches,
 * chacune sa couleur. Celle qui est choisie se remplit entièrement.
 */
export function ChoiceTiles<T extends string>({ options, value, onChange, accessibilityLabel, testID }: ChoiceTilesProps<T>) {
  const { colors, radius } = useTheme();
  const columns = columnsFor(options.length);
  const rows: ReactNode[] = [];
  for (let start = 0; start < options.length; start += columns) {
    rows.push(
      <View key={start} style={styles.row}>
        {options.slice(start, start + columns).map((option) => {
          const { fill, ink } = iconColors(option.icon);
          const selected = option.value === value;
          return (
            <PressableScale
              key={option.value}
              onPress={() => onChange(option.value)}
              haptic="selection"
              scaleTo={0.95}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              {...a11yState({ selected, checked: selected })}
              style={[styles.tile, { borderRadius: radius.lg, backgroundColor: selected ? fill : colors.surface, borderColor: selected ? fill : colors.border }]}
              testID={option.testID}>
              <View style={[styles.icon, { backgroundColor: selected ? '#FFFFFF38' : fill }]}>
                <Icon name={solid(option.icon)} size={20} color={ink} />
              </View>
              <Text variant="caption" weight="bold" align="center" numberOfLines={2} maxFontSizeMultiplier={1.2} style={selected ? { color: ink } : null}>
                {option.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>,
    );
  }
  return (
    <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} testID={testID}>
      {rows}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
  tile: { flex: 1, minWidth: 0, minHeight: 78, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 4, borderWidth: 1 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
