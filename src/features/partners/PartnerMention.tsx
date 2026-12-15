import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Badge, Icon, Text, useTheme } from '@/ui';

export interface PartnerMentionProps {
  /** `link` : lien de réservation rémunéré ; `featured` : lieu qui paie pour l'encart mis en avant. */
  kind: 'link' | 'featured';
  /** Nom du partenaire (site de réservation ou raison sociale du lieu). */
  name: string;
  testID?: string;
}

/**
 * Mention « Partenaire » obligatoire, affichée JUSTE À CÔTÉ de ce qu'elle concerne, avec une phrase
 * qui dit clairement qu'il y a une rémunération, et un lien vers la page qui explique le classement.
 */
export function PartnerMention({ kind, name, testID }: PartnerMentionProps) {
  const { spacing } = useTheme();
  const title = kind === 'link' ? t('partners.mention.link', { name }) : t('partners.mention.featuredBy', { name });
  const hint = kind === 'link' ? t('partners.mention.linkHint', { name }) : t('partners.mention.featuredHint', { name });
  return (
    <View style={{ gap: spacing.xs }} testID={testID}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Badge text={t('partners.mention.label')} tone="warning" />
        <Text variant="footnote" weight="semibold" style={styles.flex}>
          {title}
        </Text>
      </View>
      <Text variant="caption" tone="secondary">
        {hint}
      </Text>
      <Pressable
        onPress={() => router.push('/suggestions')}
        accessibilityRole="link"
        accessibilityLabel={t('partners.rules.title')}
        hitSlop={12}
        style={[styles.row, { gap: spacing.xs }]}>
        <Icon name="information-circle-outline" size={16} tone="primary" />
        <Text variant="caption" tone="primary" weight="semibold">
          {t('partners.mention.more')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
