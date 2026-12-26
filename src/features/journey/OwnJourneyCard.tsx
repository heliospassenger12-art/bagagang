import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { journeyPhase, VEHICLE_OF_EVENT } from '@/domain/journey';
import { draftJourney, type PlanSource } from '@/domain/journeyPlan';
import { journeyIn, myJourney } from '@/domain/onTheWay';
import type { ID, Trip, User } from '@/domain/types';
import { useNow, useWatching } from '@/features/live/useLiveTransit';
import { t } from '@/i18n';
import { Card, Divider, SwitchRow, useTheme } from '@/ui';

import { journeyPath } from './journeyDisplay';
import { MyRideActions } from './MyRideActions';
import { readingBook } from './placeBook';
import { RideLine } from './RideLine';
import { useRadarFiles } from './useRadarFiles';
import { useShowRide, withoutNumber } from './useMyRides';

export interface OwnJourneyCardProps {
  trip: Trip;
  me: User;
  /** Ce qu'on lit du billet ou de l'événement ; `null` : pas de date, rien à montrer. */
  source: PlanSource | null;
  eventId?: ID | null;
  ticketId?: ID | null;
}

/**
 * Sur la fiche de MON billet : « Montrer mon trajet au gang », éteint d'office. Allumé, il montre ce que voit le gang, et
 * permet de dire un retard ou l'arrivée.
 */
export function OwnJourneyCard({ trip, me, source, eventId = null, ticketId = null }: OwnJourneyCardProps) {
  const { spacing } = useTheme();
  const { looking } = useWatching();
  const now = useNow(30_000, looking);
  const messages = useRows('messages', (message) => message.tripId === trip.id && message.senderId === me.id && journeyIn(message) !== null, [trip.id, me.id]);
  const mine = myJourney(messages, me.id, [eventId, ticketId]);
  const shown = mine && journeyPhase(mine.attachment.journey, now) !== 'over' ? mine : null;
  const vehicle = source && VEHICLE_OF_EVENT[source.type];
  // Les deux grands fichiers ne servent qu'à lire les villes d'un billet pas encore montré.
  const files = useRadarFiles(!!vehicle && !shown && Date.parse(source.startsAt) > now - 24 * 3_600_000);
  const { show, hide } = useShowRide(trip.id, me.id);
  if (!source || !vehicle) return null;

  const draft = files && !shown ? draftJourney(source, readingBook(trip, files)) : null;
  const journey = draft && withoutNumber(draft);
  // Déjà arrivé depuis trois heures : il n'y a plus rien à montrer.
  const start = Date.parse(source.startsAt);
  const past = journey ? journeyPhase(journey, now) === 'over' : Math.max(Date.parse(source.endsAt ?? '') || 0, start + 3_600_000) < now - 3 * 3_600_000;
  if (!shown && past) return null;
  // « Aller à l'aéroport » n'est pas un voyage : une voiture n'est proposée que d'une ville à une autre.
  if (!shown && vehicle === 'car' && !journey) return null;

  const see = () => router.push(journeyPath(trip.id, shown?.id) as Href);
  return (
    <Card padding="none" elevated={false} style={styles.card} testID="own-journey">
      <SwitchRow
        icon={shown ? 'eye-outline' : 'eye-off-outline'}
        label={t('journey.own.title')}
        description={t(`journey.own.hint.${shown?.attachment.journey.vehicle ?? vehicle}`)}
        value={!!shown}
        onValueChange={() => void (shown ? hide(shown.id) : show({ eventId, ticketId }, journey))}
        testID="own-journey-switch"
      />
      {shown ? (
        <>
          <Divider />
          <View style={{ padding: spacing.lg, gap: spacing.md }}>
            <RideLine journey={shown.attachment.journey} now={now} color={me.color} />
            <MyRideActions mine={{ id: shown.id, journey: shown.attachment.journey }} tripId={trip.id} meId={me.id} now={now} onSee={see} brief />
          </View>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { overflow: 'hidden' } });
