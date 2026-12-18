import { Pressable, StyleSheet } from 'react-native';

import type { ChatMessage } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

export interface BlockedMessageProps {
  message: ChatMessage;
  senderName: string;
  /** Toucher la ligne propose de débloquer la personne. */
  onPress: (message: ChatMessage) => void;
}

/** À la place du message d'une personne bloquée : une ligne discrète, sans le contenu. */
export function BlockedMessage({ message, senderName, onPress }: BlockedMessageProps) {
  const { spacing } = useTheme();
  return (
    <Pressable
      onPress={() => onPress(message)}
      accessibilityRole="button"
      accessibilityLabel={t('chat.moderation.hiddenA11y', { name: senderName })}
      style={[styles.row, { gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}
      testID="chat-blocked-message">
      <Icon name="eye-off-outline" size={16} tone="tertiary" />
      <Text variant="footnote" tone="tertiary" style={styles.text}>
        {t('chat.moderation.hidden', { name: senderName })}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  text: { fontStyle: 'italic', flexShrink: 1 },
});
