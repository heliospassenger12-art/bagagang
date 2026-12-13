import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

export interface ReplyQuoteProps {
  /** Auteur du message cité ; ignoré si le message a été supprimé. */
  authorName: string;
  /** Extrait du message cité, ou `null` s'il a été supprimé depuis. */
  snippet: string | null;
  /** Citation posée dans une de MES bulles (fond de couleur) : texte clair. */
  onPrimary: boolean;
}

/** Rappel du message auquel on répond, en haut d'une bulle : trait de couleur, auteur, extrait. */
export function ReplyQuote({ authorName, snippet, onPrimary }: ReplyQuoteProps) {
  const { colors, spacing, radius } = useTheme();
  const ink = onPrimary ? colors.onPrimary : colors.primary;
  return (
    <View
      testID="chat-reply-quote"
      style={[
        styles.box,
        {
          borderLeftColor: ink,
          borderRadius: radius.sm,
          backgroundColor: onPrimary ? undefined : colors.surfaceAlt,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
          marginBottom: spacing.xs,
        },
      ]}>
      {/* Dans une bulle de couleur, un voile léger de la couleur du texte reste lisible en clair comme en sombre. */}
      {onPrimary ? (
        <View style={[StyleSheet.absoluteFill, styles.veil, { backgroundColor: colors.onPrimary }]} />
      ) : null}
      {snippet === null ? (
        <Text variant="footnote" tone={onPrimary ? 'onPrimary' : 'tertiary'} style={styles.italic}>
          {t('chat.bubble.deletedQuote')}
        </Text>
      ) : (
        <>
          <Text variant="caption" weight="bold" tone={onPrimary ? 'onPrimary' : 'primary'} numberOfLines={1}>
            {authorName}
          </Text>
          <Text variant="footnote" tone={onPrimary ? 'onPrimary' : 'secondary'} numberOfLines={2}>
            {snippet}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderLeftWidth: 3, alignSelf: 'stretch', overflow: 'hidden' },
  veil: { opacity: 0.14 },
  italic: { fontStyle: 'italic' },
});
