import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { Trip, User } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

export interface OwnVehicleNoticeProps {
  trip: Trip;
  me: User;
  creatorName: string;
}

/**
 * Voyage réglé sur « Nous avons notre propre véhicule » : rien n'est proposé.
 * Seul le créateur du voyage voit le bouton pour changer ce réglage.
 */
export function OwnVehicleNotice({ trip, me, creatorName }: OwnVehicleNoticeProps) {
  const { colors, spacing, radius } = useTheme();
  const isCreator = me.id === trip.createdBy;
  return (
    <Card testID="transport-own-vehicle">
      <View style={[styles.icon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg }]}>
        <Icon name="car-outline" size={28} tone="secondary" />
      </View>
      <Text variant="headline" style={{ marginTop: spacing.md }} accessibilityRole="header">
        {t('transport.own.title')}
      </Text>
      <Text variant="callout" tone="secondary" style={{ marginTop: spacing.xs }}>
        {t('transport.own.body')}
      </Text>
      {isCreator ? (
        <Button
          title={t('transport.own.change')}
          onPress={() => router.push(`/trip/${trip.id}/edit`)}
          variant="secondary"
          icon="create-outline"
          fullWidth
          style={{ marginTop: spacing.lg }}
          testID="transport-own-change"
        />
      ) : (
        <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.md }}>
          {t('transport.own.creatorOnly', { name: creatorName })}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  icon: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
});
