import { View } from 'react-native';

import { useSyncState } from '@/data/syncState';
import { deviceTimeZone, formatTime } from '@/domain/dates';
import { t, tn } from '@/i18n';
import { Icon, Text, useTheme, type IconName } from '@/ui';

const ICONS: Record<string, IconName> = {
  idle: 'cloud-done-outline',
  syncing: 'sync-outline',
  error: 'cloud-offline-outline',
  off: 'cloud-offline-outline',
};

/** « À jour », « Synchronisation… », « 2 changements à envoyer »… en une ligne. */
export function SyncStatusLine() {
  const { spacing } = useTheme();
  const status = useSyncState((state) => state.status);
  const pending = useSyncState((state) => state.outbox.length);
  const lastSyncAt = useSyncState((state) => state.lastSyncAt);
  const label = pending > 0 && status !== 'syncing' ? tn('account.status.pending', pending) : t(`account.status.${status}`);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }} testID="sync-status">
      <Icon name={ICONS[status] ?? 'cloud-outline'} size={18} tone={status === 'error' ? 'warning' : 'secondary'} />
      <Text variant="footnote" tone="secondary" style={{ flexShrink: 1 }}>
        {label}
        {lastSyncAt && status !== 'syncing'
          ? ` · ${t('account.status.lastSync', { time: formatTime(lastSyncAt, deviceTimeZone()) })}`
          : ''}
      </Text>
    </View>
  );
}
