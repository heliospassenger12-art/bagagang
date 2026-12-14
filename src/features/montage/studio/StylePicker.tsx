import { StyleSheet, View } from 'react-native';

import { MONTAGE_STYLES_ORDER } from '@/domain/montageEdit';
import type { MontageStyleId } from '@/domain/types';
import { a11yState, Icon, PressableScale, Text, useTheme } from '@/ui';

import { STYLE_ICONS, styleColors, styleHint, styleName } from './studioText';

export interface StylePickerProps {
  value: MontageStyleId | null;
  onChange: (id: MontageStyleId) => void;
}

/** Les quatre styles prêts à l'emploi, en grandes cartes : un toucher règle tout le film. */
export function StylePicker({ value, onChange }: StylePickerProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={[styles.grid, { gap: spacing.sm }]} accessibilityRole="radiogroup">
      {MONTAGE_STYLES_ORDER.map((id) => {
        const selected = value === id;
        const tint = styleColors(id, colors);
        return (
          <PressableScale
            key={id}
            onPress={() => onChange(id)}
            haptic="selection"
            scaleTo={0.96}
            accessibilityRole="radio"
            accessibilityLabel={`${styleName(id)} : ${styleHint(id)}`}
            {...a11yState({ checked: selected })}
            testID={`montage-style-${id}`}
            style={[
              styles.card,
              {
                borderRadius: radius.lg,
                padding: spacing.md,
                gap: spacing.sm,
                backgroundColor: selected ? tint.soft : colors.surface,
                borderColor: selected ? tint.strong : colors.border,
              },
            ]}>
            <View style={styles.top}>
              <View style={[styles.bubble, { backgroundColor: selected ? tint.strong : tint.soft }]}>
                <Icon name={STYLE_ICONS[id]} size={22} color={selected ? colors.onPrimary : tint.strong} />
              </View>
              {selected ? <Icon name="checkmark-circle" size={22} color={tint.strong} /> : null}
            </View>
            <Text variant="headline">{styleName(id)}</Text>
            <Text variant="footnote" tone="secondary" numberOfLines={3}>
              {styleHint(id)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { flexBasis: '47%', flexGrow: 1, borderWidth: 1.5, minHeight: 132 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bubble: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
