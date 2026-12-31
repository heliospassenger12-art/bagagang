import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { installGuide } from '@/services/webApp';
import { Card, Icon, Text, useTheme } from '@/ui';

/**
 * Mention rassurante ET exacte : les souvenirs sont sur ce téléphone (donc disponibles sans réseau
 * et après la fin du voyage), mais ils ne sont pas encore sauvegardés en ligne.
 */
export function MemoriesNote() {
  const { colors, spacing } = useTheme();
  /** Safari efface un site après sept jours de navigation sans y toucher, sauf s'il est posé sur l'écran d'accueil. */
  const [fragile] = useState(() => installGuide() === 'iphone');
  const caveat = fragile ? 'caveatSafari' : Platform.OS === 'web' ? 'caveatSite' : 'caveat';
  return (
    <Card elevated={false} padding="md" testID="memories-note">
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.bubble, { backgroundColor: colors.successSoft }]}>
          <Icon name="phone-portrait-outline" size={20} tone="success" />
        </View>
        <View style={[styles.texts, { gap: spacing.xs }]}>
          <Text variant="subhead" weight="semibold" accessibilityRole="header">
            {t('memories.note.title')}
          </Text>
          <Text variant="footnote" tone="secondary">
            {t('memories.note.body')}
          </Text>
          <Text variant="footnote" tone="secondary">
            {t(`memories.note.${caveat}`)}
          </Text>
          <View style={[styles.row, { gap: spacing.xs + 2, marginTop: spacing.xs }]}>
            <Icon name="lock-closed-outline" size={14} tone="tertiary" style={styles.lock} />
            <Text variant="footnote" tone="tertiary" style={styles.texts}>
              {t('memories.note.private')}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  texts: { flex: 1 },
  bubble: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  lock: { marginTop: 2 },
});
