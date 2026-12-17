import { router } from 'expo-router';
import { View } from 'react-native';

import { AIRPORTS } from '@/data/airports';
import { departureAirportOf } from '@/domain/airportAccess';
import type { ID, PlanEvent } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setTravelDefaults } from '@/services/profile';
import { Button, Card, Divider, Icon, ListRow, useTheme, useToast } from '@/ui';

export interface AirportAccessCardProps {
  tripId: ID;
  event: PlanEvent;
  /** Identité affichée : sa fiche dit si elle a demandé à ne plus voir la carte. */
  meId: ID;
}

export function airportAccessPath(tripId: ID, eventId: ID): string {
  return `/trip/${tripId}/planning/access/${eventId}`;
}

/**
 * Sur la fiche d'un vol : entrée vers « Aller à l'aéroport » ; sur celle d'un bateau : « Aller au port ».
 * « Je connais le trajet » la masque sur tous les vols et bateaux (réglage privé de la fiche, à réactiver dans « Mon profil »).
 */
export function AirportAccessCard({ tripId, event, meId }: AirportAccessCardProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const profile = useMyProfile(meId);
  if ((event.type !== 'flight' && event.type !== 'boat') || profile?.airportAccessOff) return null;
  const isPort = event.type === 'boat';
  const airport = isPort ? null : departureAirportOf(event, AIRPORTS);
  const name = airport?.name ?? event.location ?? '';

  const skip = async () => {
    try {
      await setTravelDefaults(meId, { airportAccessOff: true }, meId);
      haptics.light();
      toast.show(t('airport.skipped'), { icon: 'eye-off-outline' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <Card padding="sm" testID="airport-access">
      <ListRow
        title={isPort ? t('airport.port.cardTitle') : t('airport.cardTitle')}
        subtitle={isPort ? t('airport.port.cardHint') : t('airport.cardHint')}
        left={<Icon name="car-outline" size={22} tone="primary" />}
        onPress={() => router.push(airportAccessPath(tripId, event.id))}
        chevron
        accessibilityLabel={t(isPort ? 'airport.port.cardA11y' : 'airport.cardA11y', { airport: name })}
        testID="airport-access-card"
      />
      <Divider />
      <View style={{ alignItems: 'flex-end', paddingTop: spacing.xs }}>
        <Button
          title={t('airport.skip')}
          variant="ghost"
          size="sm"
          icon="checkmark-done-outline"
          onPress={() => void skip()}
          accessibilityLabel={t('airport.skipA11y')}
          testID="airport-access-skip"
        />
      </View>
    </Card>
  );
}
