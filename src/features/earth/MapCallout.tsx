import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { elevation, Icon, IconButton, PressableScale, Text, useTheme, type IconName } from '@/ui';

export interface MapCalloutProps {
  /** Photo, numéro ou icône. */
  left?: ReactNode;
  title: string;
  subtitle?: string;
  /** Ouvre la fiche. Sans lui, la bulle ne fait qu'informer. */
  onPress?: () => void;
  /** Ce que fait le toucher : un chevron ouvre une fiche, une flèche l'itinéraire. */
  icon?: IconName;
  onClose?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

/** La bulle en bas d'une carte : ce qu'on vient de toucher, et le chemin vers sa fiche. */
export function MapCallout({ left, title, subtitle, onPress, icon = 'chevron-forward', onClose, accessibilityLabel, testID }: MapCalloutProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <View style={[styles.row, elevation(theme, 'md'), { backgroundColor: colors.surface, borderRadius: radius.lg, paddingRight: onClose ? spacing.xs : 0 }]}>
      <PressableScale
        onPress={onPress}
        disabled={!onPress}
        disabledOpacity={1}
        haptic="selection"
        accessibilityRole={onPress ? 'button' : 'text'}
        accessibilityLabel={accessibilityLabel ?? [title, subtitle].filter(Boolean).join(', ')}
        style={[styles.row, styles.flex, { gap: spacing.md, padding: spacing.sm }]}
        testID={testID}>
        {left}
        <View style={[styles.flex, left ? null : { paddingLeft: spacing.sm }]}>
          <Text variant="headline" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onPress ? <Icon name={icon} size={20} tone={icon === 'chevron-forward' ? 'tertiary' : 'primary'} /> : null}
      </PressableScale>
      {onClose ? <IconButton icon="close" size="sm" onPress={onClose} accessibilityLabel={t('common.close')} testID={testID && `${testID}-close`} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  flex: { flex: 1 },
});
