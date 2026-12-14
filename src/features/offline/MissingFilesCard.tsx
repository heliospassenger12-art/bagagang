import { StyleSheet, View } from 'react-native';

import type { OfflineFileRef } from '@/domain/offline';
import { t, tn } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { missingFileLabel } from './offlineText';

export interface MissingFilesCardProps {
  files: readonly OfflineFileRef[];
}

/** Au-delà, on résume (« et 4 autres fichiers ») pour ne pas noyer l'écran. */
const MAX_SHOWN = 8;

/** Fichiers notés dans le voyage mais introuvables sur le téléphone, avec quoi faire. */
export function MissingFilesCard({ files }: MissingFilesCardProps) {
  const { colors, spacing } = useTheme();
  if (files.length === 0) return null;
  const shown = files.slice(0, MAX_SHOWN);
  const rest = files.length - shown.length;

  return (
    <Card testID="offline-missing" style={{ borderColor: colors.warning, borderWidth: StyleSheet.hairlineWidth }}>
      <View style={[styles.head, { gap: spacing.sm }]}>
        <Icon name="alert-circle" size={22} tone="warning" />
        <Text variant="headline" accessibilityRole="header" style={styles.flex}>
          {`${t('offline.missing.title')} · ${files.length}`}
        </Text>
      </View>
      <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.sm }}>
        {t('offline.missing.body')}
      </Text>
      <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
        {shown.map((file) => (
          <View key={`${file.category}-${file.path}`} style={[styles.line, { gap: spacing.sm }]}>
            <Icon name="document-outline" size={16} tone="secondary" />
            <Text variant="subhead" style={styles.flex}>
              {missingFileLabel(file)}
            </Text>
          </View>
        ))}
        {rest > 0 ? (
          <Text variant="footnote" tone="secondary">
            {tn('offline.missing.more', rest)}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'flex-start' },
});
