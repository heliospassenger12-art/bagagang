import { router } from 'expo-router';
import { useMemo, useState } from 'react';

import { useRows, useTable } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { useIsTripOnline } from '@/data/syncState';
import { errorMessage } from '@/features/common/errorMessage';
import { undoable } from '@/features/common/undoToast';
import { leaveUnsaved } from '@/features/common/useUnsavedGuard';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { withUndo } from '@/services/undo';
import { leaveTrip } from '@/services/onlineTrips';
import { setTripMobility } from '@/services/transport';
import { deleteTrip, updateTrip } from '@/services/trips';
import { Button, ScreenHeader, useToast } from '@/ui';

import { askToShift } from './askToShift';
import { CompanionCounters } from './CompanionCounters';
import { confirmTripDelete, confirmTripLeave, tripLeaveError } from './confirmTripDelete';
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
  const online = useIsTripOnline(tripId);
  const [leaving, setLeaving] = useState(false);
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
          oneWay: values.oneWay,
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
      const shifted = await askToShift({ id: trip.id, startDate: trip.startDate }, values.startDate ?? trip.startDate, me.id);
      haptics.success();
      toast.show(shifted ?? t('trip.form.saved'), { tone: 'success' });
      leaveUnsaved();
      if (router.canGoBack()) router.back();
      else router.replace(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('trip.form.errors.accounts') }), { tone: 'danger' });
    }
  };

  // Supprimer : rangé ici, tout en bas, loin des gestes de tous les jours (créateur seulement).
  const removeTrip = async () => {
    const confirmed = await confirmTripDelete(trip, me.id);
    if (!confirmed) return;
    try {
      // On quitte d'abord les écrans du voyage : ils ne doivent pas afficher « voyage introuvable ».
      leaveUnsaved();
      router.dismissTo('/');
      const undo = await withUndo(trip.id, () => deleteTrip(trip.id, me.id));
      haptics.success();
      toast.show(t('trip.overview.deleted'), undoable(undo, { tone: 'success' }));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  // Voyage rejoint : on ne le supprime pas, on le quitte.
  const leave = async () => {
    if (leaving || !(await confirmTripLeave(trip, me.id))) return;
    setLeaving(true);
    try {
      await leaveTrip(trip.id, me.id);
      leaveUnsaved();
      router.dismissTo('/');
      haptics.success();
      toast.show(t('trip.overview.left'), { tone: 'success' });
    } catch (error) {
      setLeaving(false);
      toast.show(tripLeaveError(error), { tone: 'danger' });
    }
  };

  return (
    <TripForm
      header={<ScreenHeader look="trip" sticker="worldGlobe" title={t('trip.form.editTitle')} subtitle={trip.name} back />}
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
      onInvite={context.members.some((user) => user.isSimulated) ? undefined : () => router.push(`/trip/${trip.id}/invite`)}
      mobilityLocked={me.id !== trip.createdBy}
      creatorName={context.usersById[trip.createdBy]?.name}
      bottom={
        <>
          <CompanionCounters trip={trip} meId={me.id} titled testID="edit-companions" />
          {me.id === trip.createdBy ? (
            <Button title={t('trip.overview.delete')} onPress={() => void removeTrip()} variant="ghost" icon="trash-outline" fullWidth testID="trip-delete" />
          ) : online ? (
            <Button title={t('trip.overview.leave')} onPress={() => void leave()} loading={leaving} variant="ghost" icon="exit-outline" fullWidth testID="trip-leave" />
          ) : null}
        </>
      }
      submitLabel={t('trip.form.save')}
      onSubmit={submit}
    />
  );
}
