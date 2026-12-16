import { StyleSheet, View } from 'react-native';

import { useIsTripOnline } from '@/data/syncState';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, SoonBadge, Text, useTheme } from '@/ui';

/**
 * Bandeau des fonctions pas encore partagées entre téléphones (cartes postales, montages).
 * Affiché seulement dans un voyage en ligne, pour ne pas laisser croire que les autres les voient.
 */
export function LocalOnlyNote({ tripId }: { tripId: ID }) {
  const online = useIsTripOnline(tripId);
  const { colors, spacing, radius } = useTheme();
  if (!online) return null;
  return (
    <View
      style={[styles.row, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm }]}
      accessible
      accessibilityLabel={`${t('account.localOnly.text')} ${t('account.localOnly.soon')}`}
      testID="local-only-note">
      <Icon name="phone-portrait-outline" tone="secondary" />
      <Text variant="footnote" tone="secondary" style={styles.grow}>
        {t('account.localOnly.text')}
      </Text>
      <SoonBadge />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
