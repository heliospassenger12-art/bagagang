import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useTable } from '@/data/db';
import { ALL_COUNTRIES, knownDestination } from '@/data/destinations';
import { useCurrentUser } from '@/data/hooks';
import { addDays } from '@/domain/dates';
import { destinationDefaults } from '@/domain/destinations';
import { defaultTripCurrency } from '@/domain/profile';
import { errorMessage } from '@/features/common/errorMessage';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { preparedText, stageNote } from '@/features/trails/useTrailTrip';
import { t } from '@/i18n';
import { deviceCurrency } from '@/services/device';
import { haptics } from '@/services/haptics';
import { setTripMobility } from '@/services/transport';
import { deleteFile } from '@/services/files';
import { prepareTrailTrip, trailDraftFor, setTrailDraft, tripTypeOf } from '@/services/trailTrip';
import { createTrip } from '@/services/trips';
import { COVER_BY_TRIP_TYPE, useToast } from '@/ui';

import { ImportBookingBlock } from './ImportBookingBlock';
import { pendingTickets, type PendingImport } from './importBookingModel';
import { resolveParticipants } from './resolveParticipants';
import { saveImport } from './saveImport';
import { NewTripForm } from './NewTripForm';
import { tripStartPath } from './tripStartPath';
import { TripUnavailable } from './TripUnavailable';
import { defaultTripValues, type TripFormValues } from './tripFormModel';

function close() {
  // Ouvert directement (lien, navigateur) : il n'y a pas d'écran derrière, on revient à l'accueil.
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** « Nouveau voyage », question 1 sur 3 (« Où et quand ? »). Le voyage est créé ici ; la suite est dans `TripStartScreen`. */
export function NewTripScreen() {
  const toast = useToast();
  const me = useCurrentUser();
  const usersById = useTable('users');
  const knownUsers = useMemo(() => Object.values(usersById), [usersById]);
  // Valeurs de départ calculées une seule fois : elles ne doivent pas changer pendant la saisie.
  const profile = useMyProfile(me?.id);
  // « Créer un voyage » (Mes idées de voyage) : la destination arrive déjà remplie, elle reste modifiable.
  const { destination: wantedDestination } = useLocalSearchParams<{ destination?: string }>();
  const initialValues = useMemo(
    () => {
      if (!me) return null;
      // Seul au départ, avec ou sans compte : les autres s'ajoutent à la question suivante, « Qui vient ? ».
      const values = defaultTripValues(me, knownUsers, defaultTripCurrency(profile, deviceCurrency()), false);
      const destination = typeof wantedDestination === 'string' ? wantedDestination.trim().slice(0, 400) : '';
      if (!destination) return values;
      // Déjà écrite en arrivant (idée, globe) : son heure et sa monnaie suivent tout de suite, comme à la saisie.
      const known = knownDestination(destination);
      const { timezone, currency } = known ? destinationDefaults(known, ALL_COUNTRIES) : { timezone: null, currency: null };
      // Venu d'un sentier : le type du voyage, et ses dates si le départ est choisi.
      const trail = trailDraftFor(destination);
      const type = trail ? tripTypeOf(trail.kind) : values.type;
      const dates = trail?.startDate ? { startDate: trail.startDate, endDate: addDays(trail.startDate, Math.max(1, trail.stages.length) - 1) } : null;
      const name = trail?.kind === 'trek' ? trail.name : values.name;
      return { ...values, name, type, ...(trail ? { coverKey: COVER_BY_TRIP_TYPE[type] } : null), ...dates, destination, ...(timezone ? { timezone } : null), ...(currency ? { baseCurrency: currency } : null) };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [me?.id],
  );

  // « Déjà réservé ? Importer » : enregistré seulement avec le voyage.
  const [pending, setPendingState] = useState<PendingImport | null>(null);
  const pendingRef = useRef<PendingImport | null>(null);
  const setPending = (next: PendingImport | null) => {
    // Import retiré : ses billets copiés ne servent plus.
    const kept = new Set(pendingTickets(next).map((ticket) => ticket.document.file));
    for (const ticket of pendingTickets(pendingRef.current)) {
      if (!kept.has(ticket.document.file)) void deleteFile(ticket.document.file);
    }
    pendingRef.current = next;
    setPendingState(next);
  };
  // Fenêtre fermée sans créer le voyage : on ne laisse pas traîner les copies des billets.
  useEffect(
    () => () => {
      for (const ticket of pendingTickets(pendingRef.current)) void deleteFile(ticket.document.file);
    },
    [],
  );

  if (!me || !initialValues) return <TripUnavailable />;

  const submit = async (values: TripFormValues) => {
    try {
      const memberIds = await resolveParticipants(values.participants);
      const trip = await createTrip(
        {
          name: values.name,
          destination: values.destination,
          startDate: values.startDate ?? '',
          endDate: values.endDate ?? '',
          oneWay: values.oneWay,
          type: values.type,
          coverKey: values.coverKey,
          baseCurrency: values.baseCurrency,
          timezone: values.timezone,
          memberIds,
        },
        me.id,
      );
      // « Propre véhicule » : réglage à part (seul le créateur le choisit, ici c'est `me`).
      if (values.mobility !== 'ideas') await setTripMobility(trip.id, values.mobility, me.id);
      const imported = pendingRef.current;
      if (imported) {
        // Les billets appartiennent désormais au voyage : plus rien à effacer en partant.
        pendingRef.current = null;
        try {
          const { failed } = await saveImport(trip.id, imported, trip.baseCurrency, me.id);
          if (failed) toast.show(t('trip.import.failed'), { tone: 'danger' });
        } catch (error) {
          console.warn('[import] réservation non ajoutée', error);
          toast.show(t('trip.import.failed'), { tone: 'danger' });
        }
      }
      const trail = typeof wantedDestination === 'string' ? trailDraftFor(wantedDestination.trim()) : null;
      if (trail) {
        setTrailDraft(null);
        try {
          const { left } = await prepareTrailTrip(trip, trail, stageNote, me.id);
          toast.show(preparedText(left), { tone: 'success' });
        } catch (error) {
          console.warn('[sentiers] préparation non ajoutée', error);
          toast.show(t('trails.prepareFailed'), { tone: 'danger' });
        }
      }
      haptics.selection();
      // `replace` : le formulaire disparaît, « retour » depuis le voyage ramène à « Mes voyages ».
      // Suite : « Qui vient ? », « Quel budget ? », puis le voyage.
      router.replace(tripStartPath(trip.id));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    // Sur iPhone, cette fenêtre ne couvre pas tout l'écran : elle a besoin de ses propres marges de sécurité.
    <SafeAreaProvider>
      <NewTripForm
        onClose={close}
        initialValues={initialValues}
        autoFocus={!initialValues.destination}
        extra={({ values, fill }) => (
          <ImportBookingBlock values={values} fill={fill} pending={pending} onChange={setPending} />
        )}
        onSubmit={submit}
      />
    </SafeAreaProvider>
  );
}
