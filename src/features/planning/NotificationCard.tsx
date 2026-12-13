import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import type { NotificationPermission } from '@/services/notifications';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

export interface NotificationCardProps {
  /** Autorisation actuelle (jamais `'granted'` : la carte n'est alors pas affichée). */
  permission: Exclude<NotificationPermission, 'granted'>;
  busy: boolean;
  /** Demande l'autorisation au système. */
  onEnable: () => void;
  /** Ouvre les Réglages du téléphone (autorisation déjà refusée). */
  onOpenSettings: () => void;
}

/**
 * Encart en haut du planning tant que les rappels ne peuvent pas sonner :
 * - jamais demandé : explication + « Activer les rappels » ;
 * - refusé : comment les réactiver dans les Réglages de l'iPhone ;
 * - navigateur : simple note discrète.
 */
export function NotificationCard({ permission, busy, onEnable, onOpenSettings }: NotificationCardProps) {
  const { colors, radius, spacing } = useTheme();

  if (permission === 'unavailable') {
    return (
      <View style={[styles.note, { gap: spacing.sm, paddingVertical: spacing.sm }]} testID="planning-notif-unavailable">
        <Icon name="information-circle-outline" size={16} tone="secondary" style={styles.noteIcon} />
        <Text variant="footnote" tone="secondary" style={styles.flex}>
          {t('planning.notif.webNote')}
        </Text>
      </View>
    );
  }

  const denied = permission === 'denied';
  return (
    <Card elevated={false} padding="md" testID={denied ? 'planning-notif-denied' : 'planning-notif-ask'}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View
          style={[
            styles.bubble,
            { backgroundColor: denied ? colors.warningSoft : colors.primarySoft, borderRadius: radius.md },
          ]}>
          <Icon name={denied ? 'notifications-off-outline' : 'notifications-outline'} size={22} tone={denied ? 'warning' : 'primary'} />
        </View>
        <View style={[styles.flex, { gap: spacing.xs }]}>
          <Text variant="headline">{denied ? t('planning.notif.deniedTitle') : t('planning.notif.askTitle')}</Text>
          <Text variant="subhead" tone="secondary">
            {denied ? t('planning.notif.deniedMessage') : t('planning.notif.askMessage')}
          </Text>
        </View>
      </View>
      <Button
        title={denied ? t('common.openSettings') : t('planning.notif.enable')}
        icon={denied ? 'settings-outline' : 'notifications'}
        variant={denied ? 'secondary' : 'primary'}
        onPress={denied ? onOpenSettings : onEnable}
        loading={busy}
        fullWidth
        style={{ marginTop: spacing.md }}
        testID={denied ? 'planning-notif-settings' : 'planning-notif-enable'}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  bubble: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
  noteIcon: { marginTop: 1 },
});
