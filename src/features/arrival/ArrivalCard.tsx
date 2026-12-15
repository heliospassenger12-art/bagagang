import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { offersArrivalHelp } from '@/domain/arrival';
import type { ID, PlanEvent } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

export interface ArrivalCardProps {
  tripId: ID;
  event: PlanEvent;
}

export function arrivalHelpPath(tripId: ID, eventId: ID): string {
  return `/trip/${tripId}/planning/arrival/${eventId}`;
}

/**
 * « Je suis arrivé » sur la fiche d'un vol, d'un train ou d'un bateau : « On se débrouille » range
 * la carte (rien n'est enregistré), « Aide-moi » ouvre l'aide à l'arrivée.
 */
export function ArrivalCard({ tripId, event }: ArrivalCardProps) {
  const { spacing } = useTheme();
  const [selfManaged, setSelfManaged] = useState(false);
  if (!offersArrivalHelp(event.type)) return null;
  const open = () => router.push(arrivalHelpPath(tripId, event.id));

  if (selfManaged) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }} testID="arrival-card-self">
        <Text variant="footnote" tone="secondary" style={{ flexShrink: 1 }}>
          {t('arrival.selfManaged')}
        </Text>
        <Button title={t('arrival.helpAnyway')} variant="ghost" size="sm" onPress={open} testID="arrival-help-anyway" />
      </View>
    );
  }

  return (
    <Card padding="md" testID="arrival-card">
      <View style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name="flag-outline" size={22} tone="accent" />
          <View style={{ flexShrink: 1 }}>
            <Text variant="headline">{t('arrival.title')}</Text>
            <Text variant="footnote" tone="secondary">
              {t('arrival.cardHint')}
            </Text>
          </View>
        </View>
        <View style={{ gap: spacing.sm }}>
          <Button
            title={t('arrival.help')}
            icon="help-buoy-outline"
            onPress={open}
            accessibilityLabel={t('arrival.helpA11y')}
            fullWidth
            testID="arrival-help"
          />
          <Button
            title={t('arrival.selfManage')}
            variant="secondary"
            onPress={() => {
              haptics.light();
              setSelfManaged(true);
            }}
            fullWidth
            testID="arrival-self"
          />
        </View>
      </View>
    </Card>
  );
}
