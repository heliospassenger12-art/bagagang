import { router, type Href } from 'expo-router';
import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { journeyPhase, type Journey, type JourneyVehicle } from '@/domain/journey';
import { draftJourney, journeyOf, type JourneyDraft } from '@/domain/journeyPlan';
import { myTransports, type MyTransport } from '@/domain/myTransports';
import { journeyIn } from '@/domain/onTheWay';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useSubgroups } from '@/features/planning/subgroupDisplay';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { shareJourney, stopJourney } from '@/services/journeys';
import { useToast } from '@/ui';

import { journeySharePath } from './journeyDisplay';
import { readingBook } from './placeBook';
import { useRadarFiles } from './useRadarFiles';

/** Un de mes transports, prêt à être montré, ou déjà montré. */
export interface MyRide {
  transport: MyTransport;
  vehicle: JourneyVehicle;
  /** Ce que le gang verrait, ou voit déjà ; `null` : une ville n'est pas reconnue, il faut la préciser. */
  journey: Journey | null;
  shown: boolean;
}

/** Le numéro du vol ou du train ne part jamais sans que la personne l'ait choisi, dans le formulaire. */
export const withoutNumber = (draft: JourneyDraft): Journey | null => journeyOf({ ...draft, number: '' });

/** Mes transports à venir ; `null` : on lit encore les billets. Les grands fichiers ne sont chargés que s'il y a un billet à lire. */
export function useMyRides({ tripId, trip, me }: Pick<TripContext, 'tripId' | 'trip' | 'me'>, now: number): MyRide[] | null {
  const events = useRows('planEvents', (event) => event.tripId === tripId, [tripId]);
  const tickets = useRows('tickets', (ticket) => ticket.tripId === tripId && ticket.ownerId === me.id, [tripId, me.id]);
  const messages = useRows('messages', (message) => message.tripId === tripId && message.senderId === me.id && journeyIn(message) !== null, [tripId, me.id]);
  const subgroups = useSubgroups(tripId);
  const transports = useMemo(() => myTransports({ events, tickets, messages, trip, me: me.id, subgroups, now }), [events, tickets, messages, trip, me.id, subgroups, now]);
  const toRead = transports.some(({ source, shown }) => source && !shown);
  const files = useRadarFiles(toRead);
  return useMemo(() => {
    if (toRead && !files) return null;
    const book = files && readingBook(trip, files);
    return transports.flatMap(({ ...transport }): MyRide[] => {
      const { shown, source } = transport;
      if (shown) {
        const { journey } = shown.attachment;
        return journeyPhase(journey, now) === 'over' ? [] : [{ transport, vehicle: journey.vehicle, journey, shown: true }];
      }
      const draft = source && book ? draftJourney(source, book) : null;
      const journey = draft && withoutNumber(draft);
      // « Aller à l'aéroport » n'est pas un voyage : une voiture n'est proposée que d'une ville à une autre.
      if (!draft || (draft.vehicle === 'car' && !journey) || (journey && journeyPhase(journey, now) === 'over')) return [];
      return [{ transport, vehicle: draft.vehicle, journey, shown: false }];
    });
  }, [transports, toRead, files, trip, now]);
}

/** Montrer un trajet, ou ne plus le montrer : ce que fait l'interrupteur, partout pareil. */
export function useShowRide(tripId: ID, meId: ID) {
  const toast = useToast();
  const attempt = async (work: () => Promise<unknown>, said: string, icon: 'eye' | 'eye-off'): Promise<boolean> => {
    try {
      await work();
      haptics.success();
      toast.show(said, { tone: 'success', icon });
      return true;
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('journey.form.over'), 'not-found': t('journey.form.gone') }), { tone: 'danger' });
      return false;
    }
  };
  return {
    /** `null` : une ville manque, on ouvre l'écran où la préciser. */
    show: async ({ eventId, ticketId }: Pick<MyTransport, 'eventId' | 'ticketId'>, journey: Journey | null): Promise<boolean> => {
      if (!journey) {
        router.push(journeySharePath(tripId, { eventId, ticketId }) as Href);
        return false;
      }
      return attempt(() => shareJourney(tripId, { journey, eventId, ticketId }, meId), t('journey.own.shared'), 'eye');
    },
    hide: (messageId: ID): Promise<boolean> => attempt(() => stopJourney(messageId, meId), t('journey.own.stopped'), 'eye-off'),
  };
}
