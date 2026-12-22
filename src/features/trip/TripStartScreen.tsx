import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows, useTable } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { useSyncState } from '@/data/syncState';
import { InvitePanel } from '@/features/account/InvitePanel';
import { PlannedGuestsCard } from '@/features/trip/PlannedGuestsCard';
import { errorMessage } from '@/features/common/errorMessage';
import { EntryDocsSheet, useEntryInfo } from '@/features/entry';
import { t } from '@/i18n';
import { addIdeas } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { simulatedMembersOf } from '@/services/onlineTrips';
import { updateTrip } from '@/services/trips';
import { Button, Chip, Icon, Screen, ScreenHeader, Text, TextField, useTheme, useToast } from '@/ui';
import { CatalogAutoStart } from '@/features/stay/CatalogCard';

import { ParticipantsEditor } from './ParticipantsEditor';
import { resolveParticipants } from './resolveParticipants';
import { StartStepIntro } from './StartStepIntro';
import { tripStartPath } from './tripStartPath';
import { TripUnavailable } from './TripUnavailable';
import type { ParticipantDraft } from './tripFormModel';

/**
 * Premier voyage guidé, après « Nouveau voyage » (étape 1) : `?step=2` « Qui vient ? »,
 * `?step=3` « Une première envie ? ». Chaque étape se passe ; la dernière mène au voyage.
 */
export function TripStartScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ step?: string | string[]; papers?: string | string[] }>();
  const raw = Array.isArray(params.step) ? params.step[0] : params.step;
  const papers = (Array.isArray(params.papers) ? params.papers[0] : params.papers) === '1';
  if (!ctx) return <TripUnavailable />;
  // `key` : changer d'identité (« Je suis… ») repart d'un écran vierge.
  if (raw === '3') {
    return (
      <>
        <WishStep key={ctx.me.id} ctx={ctx} />
        <CatalogAutoStart ctx={ctx} />
      </>
    );
  }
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

/** Étape 2 : avec un compte, le lien d'invitation ; sans compte, des prénoms pour essayer. */
function WhoStep({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { spacing } = useTheme();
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

  const next = () => router.replace(tripStartPath(tripId, 3));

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
      next();
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error, { invalid: t('trip.form.errors.accounts') }), { tone: 'danger' });
    }
  };

  return (
    <StepScreen
      title={trip.name}
      onSkip={next}
      testID="trip-start-who"
      footer={<Button title={t('trip.start.next')} onPress={() => void save()} loading={saving} size="lg" fullWidth testID="trip-start-next" />}>
      <StartStepIntro step={2} title={t('trip.start.whoTitle')} body={canInvite ? t('trip.start.whoBody') : undefined} />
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
    </StepScreen>
  );
}

/** Étape 3 : une première envie, écrite ou choisie parmi quelques exemples. */
function WishStep({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  // Mes envies suivent le partage de mes goûts : privées tant que je ne les partage pas.
  const myRows = useRows('tripInterests', (row) => row.tripId === tripId && row.ownerId === me.id, [tripId, me.id]);
  const shared = (myRows[0]?.visibility ?? 'private') !== 'private';
  const examples = useMemo(() => t('trip.start.examples').split(',').map((word) => word.trim()).filter(Boolean), []);

  const toggle = (word: string) =>
    setPicked((current) => (current.includes(word) ? current.filter((item) => item !== word) : [...current, word]));

  const finish = async () => {
    if (saving) return;
    const text = [draft, ...picked].map((line) => line.trim()).filter(Boolean).join('\n');
    if (text === '') return goToTrip(tripId);
    setSaving(true);
    try {
      await addIdeas(tripId, text, me.id);
      haptics.success();
      toast.show(t('trip.start.wishAdded'), { tone: 'success' });
      goToTrip(tripId);
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <StepScreen
      title={trip.name}
      onSkip={() => goToTrip(tripId)}
      testID="trip-start-wish"
      footer={<Button title={t('trip.start.finish')} onPress={() => void finish()} loading={saving} size="lg" fullWidth testID="trip-start-finish" />}>
      <StartStepIntro step={3} title={t('trip.start.wishTitle')} body={t('trip.start.wishBody')} />
      <TextField
        label={t('trip.start.wishLabel')}
        placeholder={t('trip.start.wishPlaceholder')}
        value={draft}
        onChangeText={setDraft}
        maxLength={80}
        returnKeyType="done"
        testID="trip-start-wish-input"
      />
      <View style={[styles.chips, { gap: spacing.sm }]}>
        {examples.map((word) => (
          <Chip
            key={word}
            label={word}
            selected={picked.includes(word)}
            onPress={() => toggle(word)}
            accessibilityLabel={t('trip.start.exampleA11y', { name: word })}
            testID={`trip-start-example-${word}`}
          />
        ))}
      </View>
      <View style={[styles.inline, { gap: spacing.xs }]}>
        <Icon name={shared ? 'people-outline' : 'lock-closed-outline'} size={16} tone="secondary" />
        <Text variant="footnote" tone="secondary" style={styles.flex}>
          {shared ? t('trip.start.wishShared') : t('trip.start.wishPrivate')}
        </Text>
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
