import { Image, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import type { CoverKey } from '@/domain/types';
import { t } from '@/i18n';
import { a11yState, COVER_KEYS, COVERS, Icon, PressableScale, Text, useTheme } from '@/ui';

export interface CoverPickerProps {
  value: CoverKey;
  onChange: (cover: CoverKey) => void;
  /** Image à montrer pour chaque choix (celle de la destination, pour un voyage). */
  /** Côté des images. */
  size?: number;
  art?: (cover: CoverKey) => ImageSourcePropType;
}

/** Choix de l'illustration du voyage parmi celles embarquées dans l'app. */
export function CoverPicker({ value, onChange, art, size = 76 }: CoverPickerProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <View style={{ gap: spacing.xs + 2 }}>
      <Text variant="subhead" weight="medium" tone="secondary">
        {t('trip.form.cover')}
      </Text>
      {/* Marges négatives : la rangée défile jusqu'aux bords de l'écran, sans couper la dernière vignette. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -spacing.lg }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: 2 }}
        accessibilityRole="radiogroup">
        {COVER_KEYS.map((key) => {
          const selected = key === value;
          return (
            <PressableScale
              key={key}
              onPress={() => onChange(key)}
              haptic="selection"
              accessibilityRole="radio"
              accessibilityLabel={t('trip.form.coverLabel', { name: t(`trip.form.covers.${key}`) })}
              {...a11yState({ checked: selected })}
              testID={`cover-${key}`}
              style={[
                styles.item,
                {
                  width: size,
                  height: size,
                  borderRadius: radius.md,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}>
              <Image source={art ? art(key) : COVERS[key]} resizeMode="cover" style={[styles.image, { borderRadius: radius.md - 3 }]} />
              {selected ? (
                <View style={[styles.check, { backgroundColor: colors.primary }]}>
                  <Icon name="checkmark" size={14} color={colors.onPrimary} />
                </View>
              ) : null}
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { borderWidth: 3, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  check: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
