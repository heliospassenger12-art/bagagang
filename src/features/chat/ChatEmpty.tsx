import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, Button, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

const STARTERS: { key: 'departure' | 'bookings' | 'food'; icon: IconName }[] = [
  { key: 'departure', icon: 'time-outline' },
  { key: 'bookings', icon: 'bed-outline' },
  { key: 'food', icon: 'restaurant-outline' },
];

export interface ChatEmptyProps {
  tripId: ID;
  members: readonly User[];
  /** Place la phrase dans le champ, prête à être relue : rien ne part tout seul. */
  onStart: (text: string) => void;
}

/** Chat encore vide : les visages du groupe et trois phrases pour commencer ; seul dans le voyage, on invite. */
export function ChatEmpty({ tripId, members, onStart }: ChatEmptyProps) {
  const { colors, spacing, radius } = useTheme();
  const alone = members.length < 2;
  return (
    <ScrollView
      contentContainerStyle={[styles.content, { padding: spacing.xl, gap: spacing.lg }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      testID="chat-empty">
      <AvatarStack users={members} size={64} max={4} ringColor={colors.background} style={styles.center} />
      <View style={{ gap: spacing.xs }}>
        <Text variant="title" align="center" accessibilityRole="header">
          {t(alone ? 'chat.empty.aloneTitle' : 'chat.empty.title')}
        </Text>
        <Text variant="callout" tone="secondary" align="center">
          {t(alone ? 'chat.empty.aloneMessage' : 'chat.empty.message')}
        </Text>
      </View>
      {alone ? (
        <Button
          title={t('chat.empty.invite')}
          icon="person-add"
          size="lg"
          onPress={() => router.push(`/trip/${tripId}/invite`)}
          style={styles.center}
          testID="chat-empty-invite"
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {STARTERS.map(({ key, icon }) => {
            const text = t(`chat.empty.starters.${key}`);
            return (
              <PressableScale
                key={key}
                onPress={() => onStart(text)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={text}
                style={[styles.starter, { gap: spacing.md, paddingHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl }]}
                testID={`chat-starter-${key}`}>
                <Icon name={icon} size={20} tone="primary" />
                <Text variant="callout" style={styles.flex}>
                  {text}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center' },
  center: { alignSelf: 'center' },
  starter: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  flex: { flex: 1 },
});
