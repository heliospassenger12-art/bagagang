import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import { formatDateRange } from '@/domain/dates';
import { routeLabel } from '@/domain/roadTrip';
import { errorMessage } from '@/features/common/errorMessage';
import { CatalogAutoStart } from '@/features/stay/CatalogCard';
import { updateTrip } from '@/services/trips';
import { useToast } from '@/ui';

import { BudgetStep } from './BudgetStep';
import { NewTripForm } from './NewTripForm';
import { TripLaunch } from './TripLaunch';
import { TripUnavailable } from './TripUnavailable';
import { tripToStartValues, type TripFormValues } from './tripFormModel';
import { usePrepProgress } from './usePrepProgress';
import { WhoStep } from './WhoStep';

type Step = 'where' | 'who' | 'budget';

/** Suite de la création : « Qui vient ? », « Quel budget ? », la valise, puis la page du voyage. */
export function TripStartScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : changer d'identité (« Je suis… ») repart d'un écran vierge.
  return (
    <>
      <StartSteps key={ctx.me.id} ctx={ctx} />
      {/* Le voyage vient d'être créé : le catalogue du séjour commence à se télécharger. */}
      <CatalogAutoStart ctx={ctx} />
    </>
  );
}

function StartSteps({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  // La question affichée est dans l'adresse : recharger la page y revient.
  const params = useLocalSearchParams<{ step?: string }>();
  const step: Step = params.step === 'where' || params.step === 'budget' ? params.step : 'who';
  const show = (next: Step) => router.setParams({ step: next });
  const [invited, setInvited] = useState(false);
  const [solo, setSolo] = useState(false);
  const [launching, setLaunching] = useState(false);
  const reduced = useReducedMotion();
  const { progress, memory } = usePrepProgress(ctx);

  const openTrip = () => router.replace(`/trip/${tripId}`);
  const finish = () => {
    // Le fil a déjà été ouvert pour ce voyage : la valise a eu son moment.
    if (memory) return openTrip();
    // Ce qui est fait à la création se colle sur la valise ICI : la page Voyage ne le refête pas.
    session.startPrep(tripId, me.id, progress);
    // « Je pars en solo » : l'étape Gang est réglée, on ne repose pas la question.
    if (solo && progress.states.gang === 'todo') session.setPrepSkipped(tripId, me.id, 'gang', true);
    if (reduced) openTrip();
    else setLaunching(true);
  };

  if (launching) return <TripLaunch ctx={ctx} onDone={openTrip} />;
  if (step === 'where') return <WhereStep ctx={ctx} onNext={() => show('who')} />;
  const caption = `${routeLabel(trip.destination)} · ${formatDateRange(trip.startDate, trip.endDate)}`;
  if (step === 'budget') return <BudgetStep ctx={ctx} caption={caption} onBack={() => show('who')} onNext={finish} />;
  return (
    <WhoStep
      ctx={ctx}
      caption={caption}
      invited={invited}
      onInvited={() => setInvited(true)}
      onBack={() => show('where')}
      onNext={(alone) => {
        setSolo(alone);
        show('budget');
      }}
    />
  );
}

/** Retour à « Où et quand ? » : même écran, déjà rempli. Le voyage existe, il est modifié. */
function WhereStep({ ctx, onNext }: { ctx: TripContext; onNext: () => void }) {
  const { trip, members, me } = ctx;
  const toast = useToast();
  // Figées à l'ouverture : la saisie en cours ne doit pas être écrasée.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialValues = useMemo(() => tripToStartValues(trip, members), [trip.id]);
  // Une réservation importée a pu créer une dépense : la devise du voyage est alors figée.
  const currencyLocked = useRows('expenses', (expense) => expense.tripId === trip.id, [trip.id]).length > 0;
  const submit = async (values: TripFormValues) => {
    try {
      await updateTrip(
        trip.id,
        {
          name: values.name,
          destination: values.destination,
          startDate: values.startDate ?? trip.startDate,
          endDate: values.endDate ?? trip.endDate,
          type: values.type,
          coverKey: values.coverKey,
          timezone: values.timezone,
          ...(currencyLocked ? {} : { baseCurrency: values.baseCurrency }),
        },
        me.id,
      );
      onNext();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  // La croix ramène à l'accueil : le voyage y est déjà, rien n'est perdu.
  return <NewTripForm initialValues={initialValues} onClose={() => router.dismissTo('/')} onSubmit={submit} />;
}
