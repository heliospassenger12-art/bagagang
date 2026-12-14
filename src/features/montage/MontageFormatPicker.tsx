import { Pressable, StyleSheet, View } from 'react-native';

import { MONTAGE_FORMATS, formatRatio } from '@/domain/montage';
import type { MontageFormat } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Text, useTheme } from '@/ui';

import { formatHint, formatLabel } from './montageText';

/** Taille maximale du petit dessin de proportion. */
const PICTO = 36;

export interface MontageFormatPickerProps {
  value: MontageFormat;
  onChange: (format: MontageFormat) => void;
  disabled?: boolean;
}

function pictogramSize(format: MontageFormat): { width: number; height: number } {
  const ratio = formatRatio(format);
  return ratio >= 1
    ? { width: PICTO, height: Math.round(PICTO / ratio) }
    : { width: Math.round(PICTO * ratio), height: PICTO };
}

/** Les trois formats du film, côte à côte : un dessin de la proportion, son nom et son usage. */
export function MontageFormatPicker({ value, onChange, disabled = false }: MontageFormatPickerProps) {
  const { colors, spacing, radius } = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={[styles.row, { gap: spacing.sm }]}>
      {MONTAGE_FORMATS.map((format) => {
        const selected = format === value;
        const ink = selected ? colors.primary : colors.textSecondary;
        const label = formatLabel(format);
        const hint = formatHint(format);
        return (
          <Pressable
            key={format}
            onPress={() => {
              if (selected) return;
              haptics.selection();
              onChange(format);
            }}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityLabel={t('montage.formats.a11y', { ratio: format, label, hint })}
            {...a11yState({ selected, checked: selected, disabled })}
            testID={`montage-format-${format}`}
            style={({ pressed }) => [
              styles.card,
              {
                gap: spacing.xs,
                paddingVertical: spacing.md,
                paddingHorizontal: spacing.sm,
                borderRadius: radius.lg,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : pressed ? colors.pressed : colors.surface,
              },
            ]}>
            <View style={styles.picto}>
              <View
                style={[
                  pictogramSize(format),
                  styles.pictoShape,
                  { borderColor: ink, backgroundColor: selected ? colors.surface : colors.surfaceAlt },
                ]}
              />
            </View>
            <Text variant="subhead" weight="semibold" tone={selected ? 'primary' : 'default'} align="center" numberOfLines={1}>
              {label}
            </Text>
            <Text variant="caption" tone="secondary" align="center" numberOfLines={1}>
              {format}
            </Text>
            <Text variant="caption" tone="secondary" align="center" numberOfLines={2}>
              {hint}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  card: { flex: 1, minHeight: 116, alignItems: 'center', borderWidth: 1.5 },
  picto: { width: PICTO, height: PICTO, alignItems: 'center', justifyContent: 'center' },
  pictoShape: { borderWidth: 2, borderRadius: 4 },
});
