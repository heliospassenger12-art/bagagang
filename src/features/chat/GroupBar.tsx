import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useSyncState } from '@/data/syncState';
import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, Icon, IconButton, PressableScale, Text, useTheme } from '@/ui';

/** Sous le titre du chat : qui est là (visages et prénoms), « Où est le gang ? » et « Inviter ». */
export function GroupBar({ tripId, members, meId }: { tripId: ID; members: readonly User[]; meId: ID }) {
  const { colors, spacing } = useTheme();
  /** Tant que la base en ligne ne sait pas ranger les positions, l'entrée reste cachée. */
  const positions = useSyncState((state) => state.positionsReady);
  const names = members.map((user) => (user.id === meId ? t('common.you') : user.name)).join(', ');
  return (
    <View style={[styles.row, { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomColor: colors.border }]} testID="chat-group">
      <AvatarStack users={members} size={30} max={5} ringColor={colors.background} />
      <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
        {names}
      </Text>
      {positions ? <IconButton icon="location-outline" tone="primary" onPress={() => router.push(`/trip/${tripId}/where` as Href)} accessibilityLabel={t('position.entry')} testID="chat-where" /> : null}
      <PressableScale
        onPress={() => router.push(`/trip/${tripId}/invite`)}
        haptic="selection"
        accessibilityRole="button"
        accessibilityLabel={t('account.invite.entryA11y')}
        style={[styles.invite, { backgroundColor: colors.primarySoft, paddingHorizontal: spacing.md, gap: spacing.xs }]}
        testID="chat-invite">
        <Icon name="person-add" size={16} tone="primary" />
        <Text variant="footnote" weight="semibold" tone="primary">
          {t('chat.invite')}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1, minWidth: 0 },
  invite: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderRadius: 22 },
});
