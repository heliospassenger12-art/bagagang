import { Pressable, StyleSheet, View } from 'react-native';

import { SOCIAL_FORMATS, type SocialFormat, type SocialFormatId } from '@/domain/social';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, Text, useTheme } from '@/ui';

/** Taille maximale du petit dessin de proportion. */
const PICTO = 34;

export interface FormatPickerProps {
  value: SocialFormatId;
  onChange: (id: SocialFormatId) => void;
  disabled?: boolean;
}

/** Dimensions du rectangle qui illustre la proportion (le plus grand côté vaut `PICTO`). */
function pictogramSize(format: SocialFormat): { width: number; height: number } {
  const ratio = format.ratio ?? 1;
  return ratio >= 1
    ? { width: PICTO, height: Math.round(PICTO / ratio) }
    : { width: Math.round(PICTO * ratio), height: PICTO };
}

/** Les quatre formats proposés, en grille 2 × 2 : un dessin de la proportion, le nom et l'usage. */
export function FormatPicker({ value, onChange, disabled = false }: FormatPickerProps) {
  const { colors, spacing, radius } = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={[styles.grid, { gap: spacing.sm }]}>
      {SOCIAL_FORMATS.map((format) => {
        const selected = format.id === value;
        const ink = selected ? colors.primary : colors.textSecondary;
        return (
          <Pressable
            key={format.id}
            onPress={() => {
              if (selected) return;
              haptics.selection();
              onChange(format.id);
            }}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityLabel={t('share.format.a11y', { label: format.label, hint: format.hint })}
            {...a11yState({ selected, checked: selected, disabled })}
            testID={`share-format-${format.id}`}
            style={({ pressed }) => [
              styles.card,
              {
                gap: spacing.sm,
                padding: spacing.md,
                borderRadius: radius.lg,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : pressed ? colors.pressed : colors.surface,
              },
            ]}>
            <View style={styles.picto}>
              {format.ratio === null ? (
                <Icon name="image-outline" size={28} color={ink} />
              ) : (
                <View
                  style={[
                    pictogramSize(format),
                    styles.pictoShape,
                    { borderColor: ink, backgroundColor: selected ? colors.surface : colors.surfaceAlt },
                  ]}
                />
              )}
            </View>
            <View style={styles.texts}>
              <Text variant="subhead" weight="semibold" tone={selected ? 'primary' : 'default'} numberOfLines={2}>
                {format.label}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={3}>
                {format.hint}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  picto: { width: PICTO, height: PICTO, alignItems: 'center', justifyContent: 'center' },
  pictoShape: { borderWidth: 2, borderRadius: 4 },
  texts: { flex: 1 },
});
