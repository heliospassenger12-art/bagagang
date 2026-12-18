import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { QUICK_REACTIONS } from '@/domain/chat';
import type { ChatMessage, ID } from '@/domain/types';
import { t } from '@/i18n';
import { a11yState, Icon, ListRow, Sheet, Text, useTheme, type IconName } from '@/ui';

export interface MessageActionsSheetProps {
  visible: boolean;
  /** Message concerné (gardé pendant l'animation de fermeture). */
  message: ChatMessage | null;
  /** Le message est celui de l'identité affichée : on peut le supprimer et voir qui l'a lu. */
  mine: boolean;
  currentUserId: ID;
  /** Ligne d'information sur mes messages : « Lu par Léa, Malik », « Pas encore lu »… */
  receiptLine: string | null;
  receiptIcon: IconName;
  onClose: () => void;
  onReact: (message: ChatMessage, emoji: string) => void;
  onReply: (message: ChatMessage) => void;
  onCopy: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  /** Message d'un autre : « Signaler » (voyage en ligne seulement) et « Bloquer ». */
  canReport: boolean;
  /** Prénom de l'auteur, pour « Bloquer Léa ». */
  authorName: string;
  onReport: (message: ChatMessage) => void;
  onBlock: (message: ChatMessage) => void;
}

/**
 * Menu d'un message (appui long) : réactions rapides, puis Répondre, Copier,
 * Supprimer (le sien) ou Signaler et Bloquer (celui d'un autre). L'action choisie n'est lancée qu'une fois la feuille fermée :
 * sur iPhone, un toast ou une alerte affichés pendant qu'elle est ouverte
 * resteraient cachés dessous.
 */
export function MessageActionsSheet({
  visible,
  message,
  mine,
  currentUserId,
  receiptLine,
  receiptIcon,
  onClose,
  onReact,
  onReply,
  onCopy,
  onDelete,
  canReport,
  authorName,
  onReport,
  onBlock,
}: MessageActionsSheetProps) {
  const { colors, spacing } = useTheme();
  const pending = useRef<(() => void) | null>(null);

  const choose = (action: () => void) => {
    pending.current = action;
    onClose();
  };
  const runPending = () => {
    const run = pending.current;
    pending.current = null;
    run?.();
  };

  const hasText = !!message && message.text.trim() !== '';

  return (
    <Sheet visible={visible} onClose={onClose} title={t('chat.actions.title')} padded={false} onClosed={runPending} testID="chat-actions-sheet">
      {message ? (
        <View style={{ paddingBottom: spacing.sm }}>
          <View
            style={[styles.reactions, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}
            accessibilityLabel={t('chat.reaction.row')}>
            {QUICK_REACTIONS.map((emoji) => {
              const selected = (message.reactions[emoji] ?? []).includes(currentUserId);
              return (
                <Pressable
                  key={emoji}
                  onPress={() => choose(() => onReact(message, emoji))}
                  accessibilityRole="button"
                  accessibilityLabel={t('chat.reaction.add', { emoji })}
                  {...a11yState({ selected })}
                  testID={`chat-quick-reaction-${emoji}`}
                  style={[
                    styles.emoji,
                    { backgroundColor: selected ? colors.primarySoft : colors.surfaceAlt },
                    selected ? { borderColor: colors.primary, borderWidth: 1 } : null,
                  ]}>
                  <Text variant="title2">{emoji}</Text>
                </Pressable>
              );
            })}
          </View>

          {mine && receiptLine ? (
            <View
              style={[styles.receipt, { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }]}
              testID="chat-read-by">
              <Icon name={receiptIcon} size={18} tone="secondary" />
              <Text variant="footnote" tone="secondary" style={styles.receiptText}>
                {receiptLine}
              </Text>
            </View>
          ) : null}

          <ListRow
            title={t('chat.actions.reply')}
            left={<Icon name="arrow-undo-outline" size={22} tone="secondary" />}
            onPress={() => choose(() => onReply(message))}
            testID="chat-action-reply"
          />
          {hasText ? (
            <ListRow
              title={t('chat.actions.copy')}
              left={<Icon name="copy-outline" size={22} tone="secondary" />}
              onPress={() => choose(() => onCopy(message))}
              testID="chat-action-copy"
            />
          ) : null}
          {mine ? (
            <ListRow
              title={t('chat.actions.delete')}
              destructive
              left={<Icon name="trash-outline" size={22} tone="danger" />}
              onPress={() => choose(() => onDelete(message))}
              testID="chat-action-delete"
            />
          ) : null}
          {!mine && canReport ? (
            <ListRow
              title={t('chat.actions.report')}
              destructive
              left={<Icon name="flag-outline" size={22} tone="danger" />}
              onPress={() => choose(() => onReport(message))}
              testID="chat-action-report"
            />
          ) : null}
          {!mine ? (
            <ListRow
              title={t('chat.actions.block', { name: authorName })}
              destructive
              left={<Icon name="hand-left-outline" size={22} tone="danger" />}
              onPress={() => choose(() => onBlock(message))}
              testID="chat-action-block"
            />
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reactions: { flexDirection: 'row', justifyContent: 'space-between' },
  emoji: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  receipt: { flexDirection: 'row', alignItems: 'center' },
  receiptText: { flex: 1 },
});
