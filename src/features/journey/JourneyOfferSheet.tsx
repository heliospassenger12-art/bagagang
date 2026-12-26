import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { sunAt } from '@/earth/sun';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Sheet, Text, useTheme } from '@/ui';

import { journeyPath, journeySharePath, rideTitle } from './journeyDisplay';
import { SkyScene } from './SkyScene';
import { useMyRides, useShowRide } from './useMyRides';

const SCENE = 170;

/**
 * Juste après avoir enregistré un billet de transport : « Montrer votre vol au gang ? ». Une seule fois, jamais redemandé
 * pour ce billet. Rien n'est montré sans ce toucher.
 */
export function JourneyOfferSheet({ ctx, ticketId, onDone }: { ctx: TripContext; ticketId: ID; onDone: () => void }) {
  const { tripId, me } = ctx;
  const { radius, spacing } = useTheme();
  const [now] = useState(() => Date.now());
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const ticket = useRow('tickets', ticketId);
  const rides = useMyRides(ctx, now);
  const { show } = useShowRide(tripId, me.id);
  const found = rides?.find(({ transport }) => transport.ticketId === ticketId) ?? null;
  // Retenu à l'ouverture : une fois montré, le trajet change de forme, pas la feuille qui se ferme.
  const [ride, setRide] = useState(found);
  if (!ride && found && !found.shown) setRide(found);
  const sun = useMemo(() => {
    const { journey, transport } = ride ?? {};
    const at = Date.parse(journey?.departsAt ?? transport?.source?.startsAt ?? '') || now;
    return sunAt(journey?.from.longitude ?? 6, journey?.from.latitude ?? 47, at).height;
  }, [ride, now]);

  const leave = (path: string | null) => {
    setNext(path);
    setClosed(true);
  };
  const yes = async () => {
    if (!ride || busy) return;
    if (!ride.journey) {
      leave(journeySharePath(tripId, ride.transport));
      return;
    }
    setBusy(true);
    const done = await show(ride.transport, ride.journey);
    setBusy(false);
    leave(done ? journeyPath(tripId) : null);
  };

  if (!ticket || !ride) return null;
  return (
    <Sheet
      visible={!closed}
      onClose={() => leave(null)}
      onClosed={() => {
        onDone();
        if (next) router.push(next as Href);
      }}
      title={t(`journey.offer.title.${ride.vehicle}`)}
      footer={
        <View style={{ gap: spacing.xs }}>
          <Button title={t(ride.journey ? 'journey.offer.yes' : 'journey.offer.choose')} icon={ride.journey ? 'eye-outline' : 'location-outline'} variant="accent" size="lg" fullWidth loading={busy} onPress={() => void yes()} testID="journey-offer-yes" />
          <Button title={t('journey.offer.no')} variant="ghost" fullWidth onPress={() => leave(null)} testID="journey-offer-no" />
        </View>
      }
      testID="journey-offer">
      <View style={{ gap: spacing.md }}>
        <View style={[styles.scene, { borderRadius: radius.lg }]}>
          <SkyScene vehicle={ride.vehicle} sun={sun} height={SCENE} />
        </View>
        {ride.journey ? (
          <Text variant="headline" align="center">
            {rideTitle(ride.journey)}
          </Text>
        ) : null}
        <Text variant="subhead" tone="secondary" align="center">
          {t(`journey.own.hint.${ride.vehicle}`)}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ scene: { overflow: 'hidden' } });
