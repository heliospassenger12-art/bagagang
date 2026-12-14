import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { discoverPath } from './discoverDisplay';

/** Raccourci « Activités proches de la vôtre » sur la page du voyage. */
export function DiscoverEntry({ tripId }: { tripId: ID }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Card onPress={() => router.push(discoverPath(tripId))} accessibilityLabel={t('discover.entryA11y')} testID="open-discover">
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
          <Icon name="compass-outline" size={26} tone="accent" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline">{t('discover.entryTitle')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('discover.entryHint')}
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
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
