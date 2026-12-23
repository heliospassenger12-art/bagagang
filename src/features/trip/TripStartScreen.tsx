import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { useRows, useTable } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { useSyncState } from '@/data/syncState';
import { InvitePanel } from '@/features/account/InvitePanel';
import { BudgetEditor } from '@/features/discover/BudgetEditor';
import { CompanionChips } from '@/features/trip/CompanionChips';
import { PlannedGuestsCard } from '@/features/trip/PlannedGuestsCard';
import { errorMessage } from '@/features/common/errorMessage';
import { EntryDocsSheet, useEntryInfo } from '@/features/entry';
import { t } from '@/i18n';
import type { TripBudget } from '@/domain/types';
import { setMyBudget } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { simulatedMembersOf } from '@/services/onlineTrips';
import { updateTrip } from '@/services/trips';
import { BrandTitle, Button, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';
import { CatalogAutoStart } from '@/features/stay/CatalogCard';

import { ParticipantsEditor } from './ParticipantsEditor';
import { resolveParticipants } from './resolveParticipants';
import { TripUnavailable } from './TripUnavailable';
import type { ParticipantDraft } from './tripFormModel';

/** Juste après « Nouveau voyage » : « Qui vient ? », qui se passe, puis le voyage. */
export function TripStartScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ papers?: string | string[] }>();
  const papers = (Array.isArray(params.papers) ? params.papers[0] : params.papers) === '1';
  if (!ctx) return <TripUnavailable />;
  // `key` : changer d'identité (« Je suis… ») repart d'un écran vierge.
  return (
    <>
      <WhoStep key={ctx.me.id} ctx={ctx} />
      {/* Le voyage vient d'être créé : le catalogue du séjour commence à se télécharger. */}
      <CatalogAutoStart ctx={ctx} />
      {papers ? <EntryDocsPopup destination={ctx.trip.destination} /> : null}
    </>
  );
}

/** Destination validée : les papiers d'entrée du pays s'affichent une fois (rien si le pays n'est pas connu). */
function EntryDocsPopup({ destination }: { destination: string }) {
  const info = useEntryInfo(destination);
  const [visible, setVisible] = useState(true);
  if (!info) return null;
  return <EntryDocsSheet visible={visible} onClose={() => setVisible(false)} info={info} showWhereLater />;
}

function goToTrip(tripId: string) {
  router.replace(`/trip/${tripId}`);
}

function StepScreen({
  title,
  onSkip,
  footer,
  children,
  testID,
}: {
  title: string;
  onSkip: () => void;
  footer: ReactNode;
  children: ReactNode;
  testID: string;
}) {
  const { spacing } = useTheme();
  return (
    <Screen
      scroll
      keyboardAvoiding
      header={
        <ScreenHeader
          title={title}
          right={<Button title={t('trip.start.skip')} variant="ghost" size="sm" onPress={onSkip} testID="trip-start-skip" />}
        />
      }
      footer={footer}
      testID={testID}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>{children}</View>
    </Screen>
  );
}

/** Avec un compte, le lien d'invitation ; sans compte, des prénoms pour essayer. */
function WhoStep({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const accountUserId = useSyncState((state) => state.accountUserId);
  const usersById = useTable('users');
  const knownUsers = useMemo(() => Object.values(usersById), [usersById]);
  const canInvite = accountUserId === me.id && simulatedMembersOf(tripId).length === 0;
  const [participants, setParticipants] = useState<ParticipantDraft[]>(() =>
    members.map((user) => ({ key: user.id, userId: user.id, name: user.name })),
  );
  const [saving, setSaving] = useState(false);
  // Comme « Modifier le voyage » : une personne citée dans une dépense COMMUNE reste dans le voyage.
  const expenses = useRows('expenses', (expense) => expense.tripId === tripId, [tripId]);
  const locked = useMemo(() => {
    const ids = new Set<string>([me.id, trip.createdBy]);
    for (const expense of expenses) {
      if (expense.visibility !== 'group') continue;
      ids.add(expense.paidBy);
      expense.shares.forEach((share) => ids.add(share.userId));
    }
    return Array.from(ids);
  }, [expenses, me.id, trip.createdBy]);

  // Budget réglé au curseur : gardé en quittant l'écran (« Voir mon voyage » ou « Passer »), sans bouton à part.
  const budgetDraft = useRef<TripBudget | null>(null);
  const next = async () => {
    const budget = budgetDraft.current;
    if (budget) {
      try {
        await setMyBudget(tripId, budget, me.id);
        budgetDraft.current = null;
      } catch (error) {
        // Le voyage s'ouvre quand même : le budget se règle aussi dans « Mes goûts ».
        toast.show(errorMessage(error, { invalid: t('budget.invalid') }), { tone: 'danger' });
      }
    }
    goToTrip(tripId);
  };

  const save = async () => {
    if (saving) return;
    const before = members.map((user) => user.id).join(',');
    const changed = participants.map((draft) => draft.userId ?? draft.key).join(',') !== before;
    if (canInvite || !changed) return next();
    setSaving(true);
    try {
      const memberIds = await resolveParticipants(participants);
      await updateTrip(tripId, { memberIds }, me.id);
      haptics.success();
      await next();
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error, { invalid: t('trip.form.errors.accounts') }), { tone: 'danger' });
    }
  };

  return (
    <StepScreen
      title={trip.name}
      onSkip={() => void next()}
      testID="trip-start-who"
      footer={<Button title={t('trip.start.next')} onPress={() => void save()} loading={saving} size="lg" fullWidth testID="trip-start-next" />}>
      <View style={{ gap: spacing.xs }}>
        <BrandTitle size={30} color={colors.text}>
          {t('trip.start.whoTitle')}
        </BrandTitle>
        {canInvite ? (
          <Text variant="callout" tone="secondary">
            {t('trip.start.whoBody')}
          </Text>
        ) : null}
      </View>
      {canInvite ? (
        <>
          <InvitePanel ctx={ctx} />
          <PlannedGuestsCard ctx={ctx} />
        </>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <ParticipantsEditor
            participants={participants}
            onChange={setParticipants}
            knownUsers={knownUsers}
            currentUserId={me.id}
            lockedUserIds={locked}
          />
          <Text variant="footnote" tone="secondary" testID="trip-start-local">
            {t('trip.start.whoLocal')}
          </Text>
        </View>
      )}
      {/* Bébé, enfant, animal : pour les valises et les idées (reste sur ce téléphone). */}
      <CompanionChips tripId={tripId} meId={me.id} />
      {/* Le budget se donne dès la création : il sert ensuite aux idées et à la proposition de séjour. */}
      <BudgetEditor ctx={ctx} onDraft={(budget) => (budgetDraft.current = budget)} />
    </StepScreen>
  );
}
