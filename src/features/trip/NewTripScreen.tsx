import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useTable } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import { useCurrentUser } from '@/data/hooks';
import { defaultTripCurrency } from '@/domain/profile';
import { errorMessage } from '@/features/common/errorMessage';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { t } from '@/i18n';
import { deviceCurrency } from '@/services/device';
import { haptics } from '@/services/haptics';
import { setTripMobility } from '@/services/transport';
import { deleteFile } from '@/services/files';
import { createTrip } from '@/services/trips';
import { IconButton, ScreenHeader, useToast } from '@/ui';

import { ImportBookingBlock } from './ImportBookingBlock';
import { pendingTickets, type PendingImport } from './importBookingModel';
import { resolveParticipants } from './resolveParticipants';
import { saveImport } from './saveImport';
import { TripForm } from './TripForm';
import { tripStartPath } from './tripStartPath';
import { TripUnavailable } from './TripUnavailable';
import { defaultTripValues, type TripFormValues } from './tripFormModel';

function close() {
  // Ouvert directement (lien, navigateur) : il n'y a pas d'écran derrière, on revient à l'accueil.
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Écran « Nouveau voyage », présenté comme une fenêtre qui monte du bas. */
export function NewTripScreen() {
  const toast = useToast();
  const me = useCurrentUser();
  const usersById = useTable('users');
  const knownUsers = useMemo(() => Object.values(usersById), [usersById]);
  // Valeurs de départ calculées une seule fois : elles ne doivent pas changer pendant la saisie.
  const profile = useMyProfile(me?.id);
  const signedIn = useSyncState((state) => state.accountUserId !== null);
  // « Créer un voyage » (Mes idées de voyage) : la destination arrive déjà remplie, elle reste modifiable.
  // `import=1` : « J'ai déjà réservé », la fenêtre d'import s'ouvre d'emblée.
  const { destination: wantedDestination, import: wantsImport } = useLocalSearchParams<{ destination?: string; import?: string }>();
  const initialValues = useMemo(
    () => {
      if (!me) return null;
      const values = defaultTripValues(me, knownUsers, defaultTripCurrency(profile, deviceCurrency()), !signedIn);
      const destination = typeof wantedDestination === 'string' ? wantedDestination.trim().slice(0, 400) : '';
      return destination ? { ...values, destination } : values;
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
      haptics.success();
      // `replace` : le formulaire disparaît, « retour » depuis le voyage ramène à « Mes voyages ».
      // Ensuite « Qui vient ? » (se passe), puis le voyage.
      router.replace(tripStartPath(trip.id, { papers: true }));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    // Sur iPhone, cette fenêtre ne couvre pas tout l'écran : elle a besoin de ses propres marges de sécurité.
    <SafeAreaProvider>
      <TripForm
        header={
          <ScreenHeader
            title={t('trip.form.newTitle')}
            right={<IconButton icon="close" onPress={close} accessibilityLabel={t('common.close')} testID="trip-form-close" />}
          />
        }
        initialValues={initialValues}
        knownUsers={knownUsers}
        currentUserId={me.id}
        lockedUserIds={[me.id]}
        compact
        autoFocus={!initialValues.destination && wantsImport !== '1'}
        extra={({ values, fill }) => (
          <ImportBookingBlock values={values} fill={fill} pending={pending} onChange={setPending} autoOpen={wantsImport === '1'} />
        )}
        submitLabel={t('trip.form.create')}
        onSubmit={submit}
      />
    </SafeAreaProvider>
  );
}
