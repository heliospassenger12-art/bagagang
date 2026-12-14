import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { sortedSends } from '@/domain/postcardDelivery';
import type { PostcardSend } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Divider, Icon, IconButton, Text, useTheme } from '@/ui';

import { sendLine, type SendLine } from './deliveryLabels';

export interface SendHistoryProps {
  sends: readonly PostcardSend[] | null | undefined;
  /** Retirer une ligne (la fiche demande confirmation). */
  onRemove: (send: PostcardSend, line: SendLine) => void;
}

/**
 * Historique des envois d'une carte, du plus récent au plus ancien : « Envoyée à Mamie · par
 * message · 12 janv. 2027 ». Visible de l'auteur seulement ; on n'y trouve jamais de numéro.
 */
export function SendHistory({ sends, onRemove }: SendHistoryProps) {
  const { spacing } = useTheme();
  const lines = useMemo(() => sortedSends(sends).map((send) => ({ send, line: sendLine(send) })), [sends]);

  if (lines.length === 0) {
    return (
      <Text variant="footnote" tone="secondary" testID="postcard-history-empty">
        {t('postcards.history.empty')} {t('postcards.history.privacy')}
      </Text>
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <Card padding="none" testID="postcard-history">
        {lines.map(({ send, line }, index) => (
          <View key={send.id}>
            {index > 0 ? <Divider /> : null}
            <View style={[styles.row, { gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.sm }]} testID={`postcard-send-row-${index}`}>
              <Icon name={line.icon} size={22} tone="secondary" />
              <View style={styles.texts} accessible accessibilityRole="text" accessibilityLabel={line.full}>
                <Text variant="body" numberOfLines={2}>
                  {line.title}
                </Text>
                {line.detail ? (
                  <Text variant="footnote" tone="secondary" numberOfLines={1}>
                    {line.detail}
                  </Text>
                ) : null}
              </View>
              <IconButton
                icon="close"
                tone="secondary"
                onPress={() => onRemove(send, line)}
                accessibilityLabel={t('postcards.history.remove', { line: line.full })}
                testID={`postcard-send-remove-${index}`}
              />
            </View>
          </View>
        ))}
      </Card>
      <Text variant="caption" tone="secondary">
        {t('postcards.history.privacy')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  texts: { flex: 1, gap: 2, paddingVertical: 8 },
});
