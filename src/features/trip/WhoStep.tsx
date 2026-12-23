import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows, useTable } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSyncState } from '@/data/syncState';
import { MAX_PLANNED_GUESTS, plannedGuestsOf } from '@/domain/plannedGuests';
import { InvitePanel } from '@/features/account/InvitePanel';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { simulatedMembersOf } from '@/services/onlineTrips';
import { setPlannedGuests, updateTrip } from '@/services/trips';
import { createSimulatedUser } from '@/services/users';
import { Button, Chip, Text, TextField, useTheme, useToast } from '@/ui';

import { CompanionCounters } from './CompanionCounters';
import { StepScreen } from './StepScreen';
import { TravelersStage, type StagePerson } from './TravelersStage';
import { addParticipant, splitNames, suggestedTravelers, type ParticipantDraft } from './tripFormModel';

export interface WhoStepProps {
  ctx: TripContext;
  caption: string;
  /** Un lien d'invitation a été créé pendant cette création : on n'est plus « en solo ». */
  invited: boolean;
  onInvited: () => void;
  onBack: () => void;
  /** `solo` : la personne a dit partir seule (« Passer » ne le dit pas). */
  onNext: (solo: boolean) => void;
}

/**
 * Question 2, « Qui vient ? » : chaque personne ajoutée devient un voyageur dessiné, puis « Avec vous » (bébé,
 * enfant, animal). Tout est enregistré AU FUR ET À MESURE : revenir, passer ou fermer l'app ne perd rien.
 * Avec un compte : personnes prévues et lien d'invitation. Sans compte : voyageurs simulés, pour essayer.
 */
export function WhoStep({ ctx, caption, invited, onInvited, onBack, onNext }: WhoStepProps) {
  const { trip, tripId, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const accountUserId = useSyncState((state) => state.accountUserId);
  const usersById = useTable('users');
  const canInvite = accountUserId === me.id && simulatedMembersOf(tripId).length === 0;
  const isCreator = trip.createdBy === me.id;
  const guests = plannedGuestsOf(trip);

  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  // Comme « Modifier le voyage » : une personne citée dans une dépense COMMUNE reste dans le voyage.
  const expenses = useRows('expenses', (expense) => expense.tripId === tripId && expense.visibility === 'group', [tripId]);
  const inExpenses = useMemo(() => new Set(expenses.flatMap((expense) => [expense.paidBy, ...expense.shares.map((share) => share.userId)])), [expenses]);

  // Personnes déjà ajoutées à un autre voyage : proposées en un geste (sans compte seulement).
  const trips = useTable('trips');
  const suggestions = useMemo(() => {
    if (canInvite) return [];
    const met = new Set(Object.values(trips).flatMap((other) => (other.memberIds.includes(me.id) ? other.memberIds : [])));
    return suggestedTravelers(toDrafts(members), Object.values(usersById).filter((user) => met.has(user.id))).slice(0, 6);
  }, [canInvite, trips, me.id, members, usersById]);

  /** Un enregistrement à la fois. `false` : refusé, rien n'a changé. */
  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try {
      await action();
      haptics.selection();
      return true;
    } catch (failure) {
      toast.show(errorMessage(failure, { invalid: t('trip.form.errors.accounts') }), { tone: 'danger' });
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const add = async (names: readonly string[]): Promise<boolean> => {
    if (names.length === 0) {
      setError(t('trip.form.errors.participantEmpty'));
      return false;
    }
    let people: ParticipantDraft[] = [...toDrafts(members), ...guests.map((guest) => ({ key: guest.id, userId: null, name: guest.name }))];
    for (const name of names) {
      const result = addParticipant(people, name, canInvite ? [] : Object.values(usersById));
      if (!result.ok) {
        setError(t('trip.form.errors.participantDuplicate', { name }));
        return false;
      }
      people = result.participants;
    }
    const saved = await run(async () => {
      if (canInvite) return setPlannedGuests(tripId, [...guests.map((guest) => guest.name), ...names], me.id);
      const memberIds = [...trip.memberIds];
      for (const person of people.slice(members.length + guests.length)) memberIds.push(person.userId ?? (await createSimulatedUser(person.name)).id);
      return updateTrip(tripId, { memberIds }, me.id);
    });
    if (saved) {
      setDraft('');
      setError(undefined);
    }
    return saved;
  };

  // Un prénom tapé mais pas encore ajouté compte aussi : on ne le perd pas en continuant.
  const leave = async (go: () => void) => {
    if (running.current) return;
    if (splitNames(draft).length > 0 && !(await add(splitNames(draft)))) return;
    go();
  };

  const people: StagePerson[] = [
    ...members.map((user) => ({
      key: user.id,
      name: user.name,
      testID: `participant-${user.name}`,
      onRemove:
        isCreator && user.isSimulated && user.id !== me.id && !inExpenses.has(user.id)
          ? () => void run(() => updateTrip(tripId, { memberIds: trip.memberIds.filter((id) => id !== user.id) }, me.id))
          : undefined,
    })),
    ...guests.map((guest) => ({
      key: guest.id,
      name: guest.name,
      testID: `planned-guest-${guest.name}`,
      onRemove: isCreator
        ? () => void run(() => setPlannedGuests(tripId, guests.filter((other) => other.id !== guest.id).map((other) => other.name), me.id))
        : undefined,
    })),
  ];
  const alone = people.length < 2 && !invited && draft.trim() === '';
  const canAdd = canInvite ? isCreator && guests.length < MAX_PLANNED_GUESTS : true;

  return (
    <StepScreen
      step={2}
      title={t('trip.start.whoTitle')}
      caption={caption}
      onBack={() => void leave(onBack)}
      onSkip={alone ? () => onNext(false) : undefined}
      testID="trip-start-who"
      footer={
        <Button
          title={t(alone ? 'trip.start.solo' : 'trip.start.next')}
          variant="accent"
          onPress={() => void leave(() => onNext(alone))}
          size="lg"
          fullWidth
          testID="trip-start-next"
        />
      }>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: spacing.xl }}>
        <View style={{ gap: spacing.md }}>
          <TravelersStage people={people} />
          {canAdd && !adding ? (
            <Button title={t('trip.start.addPerson')} icon="person-add-outline" variant="tonal" size="lg" fullWidth onPress={() => setAdding(true)} testID="trip-start-add" />
          ) : null}
          {canAdd && adding ? (
            <View style={{ gap: spacing.sm }}>
              <View style={[styles.addRow, { gap: spacing.sm }]}>
                <TextField
                  value={draft}
                  onChangeText={(text) => {
                    setDraft(text);
                    setError(undefined);
                  }}
                  label={t('trip.planned.addLabel')}
                  placeholder={t('trip.planned.placeholder')}
                  error={error}
                  maxLength={400}
                  autoFocus
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                  // Valider au clavier ajoute la personne sans fermer le clavier : pratique pour en saisir plusieurs.
                  submitBehavior="submit"
                  onSubmitEditing={() => void add(splitNames(draft))}
                  containerStyle={styles.flex}
                  testID={canInvite ? 'planned-guest-input' : 'participant-name'}
                />
                <Button
                  title={t('trip.planned.add')}
                  variant="tonal"
                  onPress={() => void add(splitNames(draft))}
                  loading={busy}
                  style={styles.addButton}
                  testID={canInvite ? 'planned-guest-add' : 'participant-add'}
                />
              </View>
              {suggestions.length > 0 ? (
                <View style={[styles.wrap, { gap: spacing.sm }]}>
                  {suggestions.map((user) => (
                    <Chip key={user.id} label={user.name} icon="add" onPress={() => void add([user.name])} accessibilityLabel={t('trip.form.addKnown', { name: user.name })} />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
          {canInvite ? (
            <InvitePanel ctx={ctx} quiet onCreated={onInvited} />
          ) : adding ? (
            <Text variant="footnote" tone="secondary" testID="trip-start-local">
              {t('trip.start.whoLocal')}
            </Text>
          ) : null}
        </View>
        {/* Bébé, enfant, animal : pour les valises et les idées (reste sur ce téléphone). */}
        <CompanionCounters tripId={tripId} meId={me.id} />
      </View>
    </StepScreen>
  );
}

function toDrafts(users: TripContext['members']): ParticipantDraft[] {
  return users.map((user) => ({ key: user.id, userId: user.id, name: user.name }));
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  // Le bouton s'aligne sur le champ (48 pt), sous le libellé (≈ 26 pt).
  addButton: { marginTop: 26, alignSelf: 'flex-start' },
});
