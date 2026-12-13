import { router } from 'expo-router';
import { useMemo } from 'react';

import { useTable } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { updateTrip } from '@/services/trips';
import { ScreenHeader, useToast } from '@/ui';

import { resolveParticipants } from './resolveParticipants';
import { TripForm } from './TripForm';
import { TripUnavailable } from './TripUnavailable';
import { tripToValues, type TripFormValues } from './tripFormModel';

/** Écran « Modifier le voyage » : mêmes champs que la création, plus la gestion des participants. */
export function EditTripScreen() {
  const toast = useToast();
  const context = useTripContext();
  const usersById = useTable('users');
  const knownUsers = useMemo(() => Object.values(usersById), [usersById]);
  const tripId = context?.tripId;
  // Valeurs de départ figées à l'ouverture : la saisie en cours ne doit pas être écrasée.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialValues = useMemo(() => (context ? tripToValues(context.trip, context.members) : null), [tripId]);

  if (!context || !initialValues) return <TripUnavailable />;
  const { trip, me } = context;

  const submit = async (values: TripFormValues) => {
    try {
      const memberIds = await resolveParticipants(values.participants);
      await updateTrip(
        trip.id,
        {
          name: values.name,
          destination: values.destination,
          startDate: values.startDate ?? trip.startDate,
          endDate: values.endDate ?? trip.endDate,
          type: values.type,
          coverKey: values.coverKey,
          baseCurrency: values.baseCurrency,
          timezone: values.timezone,
          memberIds,
        },
        me.id,
      );
      haptics.success();
      toast.show(t('trip.form.saved'), { tone: 'success' });
      if (router.canGoBack()) router.back();
      else router.replace(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <TripForm
      header={<ScreenHeader title={t('trip.form.editTitle')} subtitle={trip.name} back />}
      initialValues={initialValues}
      knownUsers={knownUsers}
      currentUserId={me.id}
      // Le créateur reste toujours dans le voyage, et on ne se retire pas soi-même par erreur.
      lockedUserIds={[trip.createdBy, me.id]}
      submitLabel={t('trip.form.save')}
      onSubmit={submit}
    />
  );
}
