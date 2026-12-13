import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { a11yState, Icon, SoonBadge, Text, useTheme, type IconName } from '@/ui';

export interface SoonRowProps {
  icon: IconName;
  title: string;
  /** Une phrase : pourquoi ce n'est pas encore possible, et quoi faire en attendant. */
  description: string;
  /** Raccourci utile en attendant (facultatif), affiché sous l'explication. */
  children?: ReactNode;
  testID?: string;
}

/**
 * Fonction annoncée mais pas encore disponible (elle demande un compte
 * développeur ou un service en ligne) : un bouton grisé avec l'étiquette « Bientôt ».
 */
export function SoonRow({ icon, title, description, children, testID }: SoonRowProps) {
  const { spacing } = useTheme();

  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.xs }} testID={testID}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('share.soon.a11y', { title })}
        {...a11yState({ disabled: true })}
        style={[styles.row, { gap: spacing.md }]}>
        <Icon name={icon} size={22} tone="tertiary" />
        <Text variant="body" tone="secondary" style={styles.title}>
          {title}
        </Text>
        <SoonBadge />
      </View>
      <View style={[styles.details, { gap: spacing.sm, paddingLeft: 22 + spacing.md }]}>
        <Text variant="footnote" tone="secondary">
          {description}
        </Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  title: { flex: 1 },
  details: { alignItems: 'flex-start' },
});
