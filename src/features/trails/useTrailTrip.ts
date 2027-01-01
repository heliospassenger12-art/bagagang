import { router } from 'expo-router';
import { useState } from 'react';

import { useTripContext, type TripContext } from '@/data/hooks';
import { ideaDestination } from '@/domain/ideas';
import type { Stage } from '@/domain/trails';
import type { ISODate } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { countryLabel } from '@/features/ideas/ideaPaths';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { prepareTrailTrip, setTrailDraft, type TrailDraft } from '@/services/trailTrip';
import { useToast } from '@/ui';

import { kmPlain, metersText, plain, timeText } from './trailLook';

/** La note d'une étape au programme : ses chiffres, où dormir. */
export function stageNote({ km, up, down, minutes, from, to }: Stage): string {
  if (from === to) return t('trails.restBody', { height: metersText(to.altitude) });
  const beds = to.beds.map((bed) => t(`trails.beds.${bed}`)).join(', ');
  return [t('trails.stageNote', { km: kmPlain(km), up: plain(up), down: plain(down), time: timeText(minutes) }), beds ? t('trails.night', { place: `${to.name} (${beds})` }) : ''].filter(Boolean).join('\n');
}

export const preparedText = (left: number) => (left ? tn('trails.preparedLeft', left) : t('trails.prepared'));

/** Du sentier au voyage : un nouveau (sac et étapes s'ajoutent à sa création), ou celui d'où l'on vient. */
export function useTrailTrip(): { ctx: TripContext | null; busy: boolean; create: (town: string, country: string, plan: Omit<TrailDraft, 'destination' | 'startDate'> & { startDate?: ISODate | null }) => void; add: (plan: Omit<TrailDraft, 'destination' | 'startDate'>) => void } {
  const ctx = useTripContext();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return {
    ctx,
    busy,
    create: (town, country, plan) => {
      const destination = ideaDestination(town, countryLabel(country));
      setTrailDraft({ startDate: null, ...plan, destination });
      router.push(`/trip/new?destination=${encodeURIComponent(destination)}`);
    },
    add: (plan) => {
      if (!ctx || busy) return;
      setBusy(true);
      void prepareTrailTrip(ctx.trip, { ...plan, destination: ctx.trip.destination, startDate: ctx.trip.startDate }, stageNote, ctx.me.id)
        .then(({ left }) => {
          haptics.success();
          toast.show(preparedText(left), { tone: 'success' });
          router.push(`/trip/${ctx.tripId}/planning`);
        })
        .catch((error: unknown) => toast.show(errorMessage(error), { tone: 'danger' }))
        .finally(() => setBusy(false));
    },
  };
}
