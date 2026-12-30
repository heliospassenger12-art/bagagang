import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { syncState, useSyncState } from '@/data/syncState';
import { db } from '@/data/db';
import { formatTripDates, OPEN_END } from '@/domain/oneWay';
import { routeLabel } from '@/domain/roadTrip';
import type { ISODate } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { joinTripWithCode, previewInvite } from '@/services/onlineTrips';
import type { InvitePreview } from '@/services/sync/remote';
import { Button, Card, Chip, EmptyState, Screen, ScreenHeader, Text, TextField, useTheme, useToast } from '@/ui';

import { useNameGate } from './useNameGate';

/** « Rejoindre un voyage » : on tape (ou on reçoit par lien) le code d'un ami. */
export function JoinTripScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { spacing } = useTheme();
  const toast = useToast();
  const accountUserId = useSyncState((state) => state.accountUserId);
  const deviceUserId = useSession((state) => state.deviceUserId);
  const pendingCode = useSyncState((state) => state.pendingInviteCode);
  const [input, setInput] = useState(
    typeof params.code === 'string' && params.code ? params.code : (pendingCode ?? ''),
  );
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const stranded = useSyncState((state) => state.strandedTripIds);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const { withName, sheet } = useNameGate(useCurrentUser());
  // « C'est moi » parmi les personnes prévues (`null` : pas dans la liste).
  const [guestId, setGuestId] = useState<string | null>(null);

  const header = <ScreenHeader title={t('account.join.title')} back />;

  if (!accountUserId || accountUserId !== deviceUserId) {
    return (
      <Screen header={header} testID="join">
        <EmptyState
          icon="person-circle-outline"
          title={t('account.join.entry')}
          message={t('account.join.needAccount')}
          actionLabel={t('account.join.signIn')}
          onAction={() => router.push('/account')}
        />
      </Screen>
    );
  }
  const me = accountUserId;

  const messages = { invalid: t('account.join.invalidCode'), 'not-found': t('account.join.notFound') };
  /** Trop de mauvais codes : le serveur fait patienter, on le dit clairement. */
  const explain = (failure: unknown) =>
    failure instanceof Error && failure.message.includes('too-many')
      ? t('account.errors.tooMany')
      : errorMessage(failure, messages);

  const check = async () => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    setPreview(null);
    setGuestId(null);
    try {
      setPreview(await previewInvite(input, me));
    } catch (failure) {
      setError(explain(failure));
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const tripId = await joinTripWithCode(input, me, guestId);
      syncState.set({ pendingInviteCode: null, pendingInviteKey: null });
      toast.show(t('account.join.joined'), { tone: 'success' });
      router.replace(`/trip/${tripId}`);
    } catch (failure) {
      toast.show(explain(failure), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  // Son propre lien, ou un voyage déjà rejoint : rien à rejoindre.
  const already = preview !== null && !stranded.includes(preview.trip_id) && !!db.get('trips', preview.trip_id)?.memberIds.includes(me);

  const openTrip = () => {
    if (!preview) return;
    syncState.set({ pendingInviteCode: null, pendingInviteKey: null });
    router.replace(`/trip/${preview.trip_id}`);
  };

  return (
    <Screen scroll keyboardAvoiding header={header} testID="join">
      <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
        <TextField
          label={t('account.join.codeLabel')}
          value={input}
          onChangeText={(text) => {
            setInput(text);
            setPreview(null);
          }}
          placeholder={t('account.join.codePlaceholder')}
          error={error}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => void check()}
          testID="join-code"
        />
        {preview ? (
          <>
            <Card testID="join-preview">
              <View style={{ gap: spacing.xs }}>
                <Text variant="headline">
                  {preview.name}
                </Text>
                {preview.destination ? <Text tone="secondary">{routeLabel(preview.destination)}</Text> : null}
                <Text variant="footnote" tone="secondary">
                  {formatTripDates({ startDate: preview.start_date as ISODate, endDate: preview.end_date as ISODate, oneWay: preview.end_date === OPEN_END })}
                  {' · '}
                  {tn('account.join.participants', preview.member_count)}
                </Text>
              </View>
            </Card>
            {!already && (preview.planned_guests ?? []).length > 0 ? (
              <View style={{ gap: spacing.sm }} testID="join-who">
                <Text variant="headline">{t('account.join.whoTitle')}</Text>
                <Text variant="footnote" tone="secondary">
                  {t('account.join.whoHint')}
                </Text>
                <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {(preview.planned_guests ?? []).map((guest) => (
                    <Chip
                      key={guest.id}
                      label={guest.name}
                      selected={guestId === guest.id}
                      onPress={() => setGuestId(guestId === guest.id ? null : guest.id)}
                      testID={`join-guest-${guest.name}`}
                    />
                  ))}
                  <Chip
                    label={t('account.join.notListed')}
                    selected={guestId === null}
                    onPress={() => setGuestId(null)}
                    testID="join-guest-none"
                  />
                </View>
              </View>
            ) : null}
            {already ? <Text testID="join-already">{t('account.join.already')}</Text> : null}
            <Button
              title={t(already ? 'account.join.open' : 'account.join.join')}
              icon="enter-outline"
              onPress={already ? openTrip : () => withName(() => void join())}
              loading={busy}
              fullWidth
              testID="join-confirm"
            />
          </>
        ) : (
          <Button
            title={t('account.join.check')}
            icon="search-outline"
            onPress={() => void check()}
            loading={busy}
            disabled={input.trim().length === 0}
            fullWidth
            testID="join-check"
          />
        )}
      </View>
      {sheet}
    </Screen>
  );
}
