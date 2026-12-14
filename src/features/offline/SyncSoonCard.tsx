import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Card, Icon, SoonBadge, Text, useTheme } from '@/ui';

/**
 * « Synchronisation entre téléphones et sauvegarde en ligne » : impossible sans compte ni serveur.
 * On l'annonce (« Bientôt ») et on dit franchement ce que cela implique aujourd'hui.
 */
export function SyncSoonCard() {
  const { spacing } = useTheme();
  return (
    <Card elevated={false} testID="offline-sync-soon">
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${t('offline.sync.title')}. ${t('common.soon')}. ${t('offline.sync.body')}`}
        style={[styles.row, { gap: spacing.md }]}>
        <Icon name="cloud-upload-outline" size={22} tone="tertiary" style={styles.icon} />
        <View style={[styles.texts, { gap: spacing.sm }]}>
          <Text variant="headline" tone="secondary">
            {t('offline.sync.title')}
          </Text>
          <SoonBadge style={styles.badge} />
          <Text variant="footnote" tone="secondary">
            {t('offline.sync.body')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { marginTop: 1 },
  texts: { flex: 1 },
  badge: { alignSelf: 'flex-start' },
});
