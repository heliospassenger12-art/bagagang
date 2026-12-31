import { useState } from 'react';
import { View } from 'react-native';

import { useRows } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import type { Trip, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { acknowledgeArrival } from '@/services/onlineTrips';
import { removeMember } from '@/services/trips';
import { Avatar, Button, Card, confirm, Text, useTheme, useToast } from '@/ui';

/**
 * « Léa a rejoint Lisbonne. Vous connaissez cette personne ? » : montré à chaque participant, pour repérer un inconnu entré avec un lien
 * égaré. « Non » : qui a créé le voyage la retire ici même, les autres savent à qui le dire. Sans `tripId` : tous mes voyages (accueil).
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
    return user && trip && (!tripId || tripId === one.tripId) ? [{ user, trip }] : [];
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
        <Arrival key={`${trip.id}:${user.id}`} user={user} trip={trip} creator={users.find((row) => row.id === trip.createdBy)} me={me} />
      ))}
    </>
  );
}

function Arrival({ user, trip, creator, me }: { user: User; trip: Trip; creator: User | undefined; me: string }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [unknown, setUnknown] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = user.name;

  const refuse = async () => {
    if (trip.createdBy !== me) {
      setUnknown(true);
      return;
    }
    const yes = await confirm({
      title: t('account.arrivals.removeTitle', { name }),
      message: t('account.arrivals.removeMessage', { trip: trip.name }),
      confirmLabel: t('account.arrivals.remove'),
      destructive: true,
    });
    if (!yes) return;
    setBusy(true);
    try {
      await removeMember(trip.id, user.id, me);
      toast.show(t('account.arrivals.removed', { name }), { tone: 'success' });
      acknowledgeArrival(trip.id, user.id);
    } catch (failure) {
      setBusy(false);
      toast.show(errorMessage(failure, { invalid: t('account.arrivals.removeExpenses') }), { tone: 'danger' });
    }
  };

  return (
    <Card testID="arrival" style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Avatar name={name} color={user.color} avatar={user.avatar} size={36} />
        <View style={{ flex: 1 }}>
          <Text variant="headline">{t('account.arrivals.joined', { name, trip: trip.name })}</Text>
          <Text variant="footnote" tone="secondary" testID="arrival-hint">
            {!unknown
              ? t('account.arrivals.hint')
              : creator
                ? t('account.arrivals.tellCreator', { creator: creator.name, name })
                : t('account.arrivals.tellSomeone', { name })}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={t(unknown ? 'account.arrivals.told' : 'account.arrivals.ok')} size="sm" onPress={() => acknowledgeArrival(trip.id, user.id)} testID="arrival-ok" />
        {unknown ? null : <Button title={t('account.arrivals.no')} size="sm" variant="ghost" onPress={() => void refuse()} loading={busy} testID="arrival-no" />}
      </View>
    </Card>
  );
}
