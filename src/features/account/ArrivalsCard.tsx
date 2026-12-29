import { router } from 'expo-router';
import { View } from 'react-native';

import { useRows } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import { t } from '@/i18n';
import { acknowledgeArrival } from '@/services/onlineTrips';
import { Avatar, Button, Card, Text, useTheme } from '@/ui';

/**
 * « Léa a rejoint Lisbonne » : montré à chaque participant, pour repérer un inconnu entré avec un lien égaré.
 * Le créateur peut le retirer depuis le groupe. Sans `tripId` : tous mes voyages (accueil).
 */
export function ArrivalsCard({ tripId }: { tripId?: string }) {
  const { spacing } = useTheme();
  const me = useSyncState((state) => state.accountUserId);
  const arrivals = useSyncState((state) => state.arrivals);
  const keyWaitsFor = useSyncState((state) => state.keyWaitsFor);
  const users = useRows('users', () => true, []);
  const trips = useRows('trips', () => true, []);

  const shown = arrivals.flatMap((one) => {
    const user = users.find((row) => row.id === one.userId);
    const trip = trips.find((row) => row.id === one.tripId);
    return user && trip && (!tripId || tripId === one.tripId) ? [{ ...one, user, trip }] : [];
  });
  // Un départ, et une personne qui n'a pas encore rouvert l'app : le créateur sait qui relancer (dans le voyage seulement).
  const waits = (tripId && keyWaitsFor[tripId]) || [];
  const names = waits.map((id) => users.find((row) => row.id === id)?.name).filter(Boolean).join(', ');
  if (!me || (shown.length === 0 && !names)) return null;
  return (
    <>
      {names ? (
        <Card testID="key-waits" style={{ gap: spacing.xs }}>
          <Text variant="headline">{t('account.arrivals.waitTitle')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('account.arrivals.wait', { names })}
          </Text>
        </Card>
      ) : null}
      {shown.map(({ user, trip }) => (
        <Card key={`${trip.id}:${user.id}`} testID="arrival" style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Avatar name={user.name} color={user.color} avatar={user.avatar} size={36} />
            <View style={{ flex: 1 }}>
              <Text variant="headline">{t('account.arrivals.joined', { name: user.name, trip: trip.name })}</Text>
              <Text variant="footnote" tone="secondary">
                {t('account.arrivals.hint')}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title={t('account.arrivals.ok')} size="sm" onPress={() => acknowledgeArrival(trip.id, user.id)} testID="arrival-ok" />
            <Button title={t('account.arrivals.see')} size="sm" variant="ghost" onPress={() => router.push(`/trip/${trip.id}/edit`)} testID="arrival-see" />
          </View>
        </Card>
      ))}
    </>
  );
}
