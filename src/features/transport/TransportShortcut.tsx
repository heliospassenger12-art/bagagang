import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { wantsTransportIdeas } from '@/domain/transport';
import type { Trip } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { transportPath } from './transportDisplay';

export interface TransportShortcutProps {
  trip: Trip;
}

/**
 * Raccourci « Comment se déplacer ici ? » de la page du voyage. Masqué quand le voyage est réglé
 * sur « Nous avons notre propre véhicule » : rien ne doit gêner l'expérience.
 */
export function TransportShortcut({ trip }: TransportShortcutProps) {
  const { colors, spacing, radius } = useTheme();
  if (!wantsTransportIdeas(trip)) return null;
  return (
    <Card
      onPress={() => router.push(transportPath(trip.id))}
      accessibilityLabel={t('transport.entryA11y')}
      testID="open-transport">
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name="navigate-outline" size={24} tone="primary" />
        </View>
        <View style={styles.flex}>
          <Text variant="headline">{t('transport.title')}</Text>
          <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
            {t('transport.entryHint')}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} tone="tertiary" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
