import { router } from 'expo-router';
import { useMemo } from 'react';

import { useRows, useTable } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setTripMobility } from '@/services/transport';
import { deleteTrip, updateTrip } from '@/services/trips';
import { Button, ScreenHeader, confirm, useToast } from '@/ui';

import { CompanionCounters } from './CompanionCounters';
import { resolveParticipants } from './resolveParticipants';
import { TripForm } from './TripForm';
import { tripDeleteMessage } from './tripDeleteMessage';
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
  // Dès qu'une dépense existe, la devise est figée. Les personnes citées dans les comptes du groupe restent
  // dans le voyage ; une dépense perso (privée) ne bloque personne et ne doit pas se deviner ici.
  const expenses = useRows('expenses', (expense) => expense.tripId === tripId, [tripId]);
  const usersInExpenses = useMemo(() => {
    const ids = new Set<string>();
    for (const expense of expenses) {
      if (expense.visibility !== 'group') continue;
      ids.add(expense.paidBy);
      expense.shares.forEach((share) => ids.add(share.userId));
    }
    return Array.from(ids);
  }, [expenses]);

  // Cartes postales et montages cités dans la confirmation de suppression.
  const tripPostcards = useRows('postcards', (row) => row.tripId === tripId, [tripId]);
  const tripMontages = useRows('montages', (row) => row.tripId === tripId, [tripId]);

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
      // « Comment vous déplacez-vous ? » : réservé au créateur du voyage (le service le revérifie).
      if (values.mobility !== (trip.mobility ?? 'ideas') && me.id === trip.createdBy) {
        await setTripMobility(trip.id, values.mobility, me.id);
      }
      haptics.success();
      toast.show(t('trip.form.saved'), { tone: 'success' });
      if (router.canGoBack()) router.back();
      else router.replace(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('trip.form.errors.accounts') }), { tone: 'danger' });
    }
  };

  // Supprimer : rangé ici, tout en bas, loin des gestes de tous les jours (créateur seulement).
  const removeTrip = async () => {
    const confirmed = await confirm({
      title: t('trip.overview.deleteConfirmTitle', { name: trip.name }),
      message: tripDeleteMessage(trip, me.id, { postcards: tripPostcards, montages: tripMontages }),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      // On quitte d'abord les écrans du voyage : ils ne doivent pas afficher « voyage introuvable ».
      router.dismissTo('/');
      await deleteTrip(trip.id, me.id);
      haptics.success();
      toast.show(t('trip.overview.deleted'), { tone: 'success' });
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
      // Seul le créateur retire quelqu'un : pour les autres, les participants actuels sont figés (on peut en ajouter).
      lockedUserIds={
        me.id === trip.createdBy ? [trip.createdBy, me.id, ...usersInExpenses] : context.members.map((user) => user.id)
      }
      currencyLocked={expenses.length > 0}
      participantsHint={
        me.id !== trip.createdBy
          ? t('trip.form.participantsCreatorHint')
          : usersInExpenses.length > 0
            ? t('trip.form.participantsExpensesHint')
            : undefined
      }
      mobilityLocked={me.id !== trip.createdBy}
      creatorName={context.usersById[trip.createdBy]?.name}
      bottom={
        <>
          <CompanionCounters trip={trip} meId={me.id} titled testID="edit-companions" />
          {me.id === trip.createdBy ? (
            <Button title={t('trip.overview.delete')} onPress={() => void removeTrip()} variant="ghost" icon="trash-outline" fullWidth testID="trip-delete" />
          ) : null}
        </>
      }
      submitLabel={t('trip.form.save')}
      onSubmit={submit}
    />
  );
}
