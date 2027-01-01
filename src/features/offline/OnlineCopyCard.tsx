import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useIsTripOnline } from '@/data/syncState';
import type { ID } from '@/domain/types';
import { useFilesReach } from '@/features/common/useSharedFiles';
import { canKeepCopy, KeepCopySheet } from '@/features/home/KeepCopySheet';
import { t } from '@/i18n';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

/** Où est ce voyage : aussi en ligne (chiffré), ou seulement sur ce téléphone. On dit franchement ce que cela implique. */
export function OnlineCopyCard({ tripId }: { tripId: ID }) {
  const { colors, spacing } = useTheme();
  const [copying, setCopying] = useState(false);
  const online = useIsTripOnline(tripId);
  const reach = useFilesReach(tripId);
  const title = t(online ? 'offline.copy.online' : 'offline.copy.here');
  const body = online
    ? `${t('offline.copy.onlineBody')}${Platform.OS === 'web' ? ` ${t(reach === 'stays' ? 'offline.copy.siteStays' : 'offline.copy.siteFiles')}` : ''}`
    : t('offline.copy.hereBody');
  return (
    <Card elevated={false} testID="offline-copy" style={online ? undefined : { backgroundColor: colors.warningSoft }}>
      <View accessible accessibilityRole="text" accessibilityLabel={`${title}. ${body}`} style={[styles.row, { gap: spacing.md }]}>
        <Icon name={online ? 'cloud-done-outline' : 'phone-portrait-outline'} size={22} tone={online ? 'tertiary' : 'default'} style={styles.icon} />
        <View style={[styles.texts, { gap: spacing.sm }]}>
          <Text variant="headline" tone={online ? 'secondary' : 'default'}>
            {title}
          </Text>
          <Text variant="footnote" tone={online ? 'secondary' : 'default'}>
            {body}
          </Text>
        </View>
      </View>
      {online || !canKeepCopy() ? null : (
        <>
          <Button title={t('home.copy.title')} icon="download-outline" onPress={() => setCopying(true)} fullWidth style={{ marginTop: spacing.md }} testID="offline-keep-copy" />
          <KeepCopySheet visible={copying} onClose={() => setCopying(false)} />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { marginTop: 1 },
  texts: { flex: 1 },
});
