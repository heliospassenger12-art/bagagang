import { router, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

/** Combien de visages tiennent à côté des deux boutons. */
const facesFor = (width: number): number => (width < 380 ? 2 : width < 410 ? 3 : 5);

/** Sous le titre du chat : qui est là, « Où est le gang ? » (à partir de deux) et « Inviter ». */
export function GroupBar({ tripId, members, meId }: { tripId: ID; members: readonly User[]; meId: ID }) {
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const together = members.length > 1;
  return (
    <View style={[styles.row, { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomColor: colors.border }]} testID="chat-group">
      <AvatarStack users={members} size={30} max={facesFor(width)} ringColor={colors.background} />
      <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.rest}>
        {together ? null : members.map((user) => (user.id === meId ? t('common.you') : user.name)).join(', ')}
      </Text>
      {together ? <Pill icon="location" title={t('position.title')} label={t('position.entry')} onPress={() => router.push(`/trip/${tripId}/where` as Href)} testID="chat-where" /> : null}
      <Pill icon="person-add" title={t('chat.invite')} label={t('account.invite.entryA11y')} onPress={() => router.push(`/trip/${tripId}/invite`)} testID="chat-invite" />
    </View>
  );
}

function Pill({ icon, title, label, onPress, testID }: { icon: IconName; title: string; label: string; onPress: () => void; testID: string }) {
  const { colors, spacing } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.pill, { backgroundColor: colors.primarySoft, paddingHorizontal: spacing.md, gap: spacing.xs }]}
      testID={testID}>
      <Icon name={icon} size={16} tone="primary" />
      <Text variant="footnote" weight="semibold" tone="primary">
        {title}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  rest: { flex: 1, minWidth: 0 },
  pill: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderRadius: 22 },
});
