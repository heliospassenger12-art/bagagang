import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { db } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { useSyncState } from '@/data/syncState';
import { readInviteCard, type InviteCard } from '@/domain/inviteCard';
import { OPEN_END } from '@/domain/oneWay';
import { parseInviteCode } from '@/domain/sync';
import type { ISODate } from '@/domain/types';
import { sameName } from '@/domain/users';
import { errorMessage } from '@/features/common/errorMessage';
import { t, type TKey } from '@/i18n';
import { isAccountAvailable } from '@/services/account';
import { joinTripWithCode, previewInvite } from '@/services/onlineTrips';
import type { InvitePreview } from '@/services/sync/remote';
import { Button, Chip, EmptyState, Screen, ScreenHeader, Text, TextField, useTheme, useToast } from '@/ui';

import { InvitedCard } from './InvitedCard';
import { forgetInvite, rememberInvite } from './rememberInvite';
import { SignIn } from './SignIn';
import { useNameGate } from './useNameGate';

/** Un lien qu'on regarde. Un objet par essai : le même lien peut se redemander. */
type Sought = { link: string };
type Answer = { to: Sought; preview: InvitePreview | null; error?: string };

/** Trop de mauvais codes : le serveur fait patienter, on le dit clairement. */
function explain(failure: unknown): string {
  if (failure instanceof Error && failure.message.includes('too-many')) return t('account.errors.tooMany');
  return errorMessage(failure, { invalid: t('account.join.invalidCode'), 'not-found': t('account.join.notFound') });
}

/**
 * « Rejoindre un voyage ». Dans l'ordre où un invité se pose les questions : qui m'invite et où (le lien le dit, avant toute connexion),
 * mon e-mail, qui je suis dans la liste, et c'est fait. Sans lien : un champ pour le coller ou taper le code.
 */
export function JoinTripScreen() {
  const params = useLocalSearchParams<{ code?: string; broken?: string }>();
  const { spacing } = useTheme();
  const toast = useToast();
  const me = useCurrentUser();
  const accountUserId = useSyncState((state) => state.accountUserId);
  const deviceUserId = useSession((state) => state.deviceUserId);
  const myId = accountUserId && accountUserId === deviceUserId ? accountUserId : null;
  const pendingCode = useSyncState((state) => state.pendingInviteCode);
  const pendingCard = useSyncState((state) => state.pendingInviteCard);
  const stranded = useSyncState((state) => state.strandedTripIds);

  // Un lien coupé ou mal recopié se dit tout de suite : pas d'e-mail à donner pour rien.
  const opened = typeof params.code === 'string' ? params.code : '';
  const broken = params.broken === '1' || (opened !== '' && parseInviteCode(opened) === null);
  const first = broken ? '' : opened || (pendingCode ?? '');
  const [sought, setSought] = useState<Sought | null>(() => (first ? { link: first } : null));
  const [typed, setTyped] = useState(first);
  const [wrong, setWrong] = useState<TKey | null>(broken ? 'account.join.brokenLink' : null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [joining, setJoining] = useState(false);
  // « C'est moi » parmi les personnes prévues : rien tant qu'on n'a pas répondu, `null` = pas dans la liste.
  const [picked, setPicked] = useState<string | null | undefined>();
  const [asked, setAsked] = useState(false);
  const { withName, sheet } = useNameGate(me);

  // Connecté avec un lien : le voyage s'affiche tout seul, sans toucher « Voir le voyage ».
  useEffect(() => {
    if (!myId || !sought) return undefined;
    let gone = false;
    previewInvite(sought.link, myId).then(
      (preview) => gone || setAnswer({ to: sought, preview }),
      (failure: unknown) => gone || setAnswer({ to: sought, preview: null, error: explain(failure) }),
    );
    return () => {
      gone = true;
    };
  }, [myId, sought]);

  const current = answer && answer.to === sought ? answer : null;
  const preview = current?.preview ?? null;
  const looking = myId !== null && sought !== null && !current;
  // Ce que le lien annonce ; le vrai voyage le remplace dès qu'il est lu.
  const said = sought ? (readInviteCard(sought.link) ?? (parseInviteCode(sought.link) === pendingCode ? pendingCard : null)) : null;
  const card: InviteCard | null = preview
    ? {
        from: said?.from ?? '',
        trip: preview.name,
        place: preview.destination,
        start: preview.start_date as ISODate,
        end: preview.end_date === OPEN_END ? null : (preview.end_date as ISODate),
      }
    : current?.error
      ? null
      : said;

  const look = () => {
    if (!rememberInvite(typed)) {
      setWrong(parseInviteCode(typed) ? 'account.join.brokenLink' : 'account.join.invalidCode');
      return;
    }
    // Le temps d'aller lire l'e-mail, Safari peut recharger la page : elle doit rouvrir CETTE invitation, pas redire « lien incomplet ».
    if (broken) router.setParams({ broken: undefined, code: undefined });
    setPicked(undefined);
    setAsked(false);
    setSought({ link: typed });
  };

  const another = () => {
    forgetInvite();
    setTyped('');
    setSought(null);
    setAnswer(null);
  };

  const guests = preview?.planned_guests ?? [];
  const namesakes = me ? guests.filter((guest) => sameName(guest.name, me.name)) : [];
  const guestId = picked !== undefined ? picked : guests.length === 0 ? null : namesakes.length === 1 ? namesakes[0].id : undefined;
  // Son propre lien, ou un voyage déjà rejoint : rien à rejoindre.
  const already = preview !== null && !stranded.includes(preview.trip_id) && !!db.get('trips', preview.trip_id)?.memberIds.includes(myId ?? '');

  const join = async (guest: string | null) => {
    if (joining || !myId || !sought) return;
    setJoining(true);
    try {
      const tripId = await joinTripWithCode(sought.link, myId, guest);
      forgetInvite();
      toast.show(t('account.join.joined'), { tone: 'success' });
      router.replace(`/trip/${tripId}`);
    } catch (failure) {
      toast.show(explain(failure), { tone: 'danger' });
    } finally {
      setJoining(false);
    }
  };

  const confirmJoin = () => {
    if (!preview) return;
    if (already) {
      forgetInvite();
      router.replace(`/trip/${preview.trip_id}`);
    } else if (guestId === undefined) setAsked(true);
    else withName(() => void join(guestId));
  };

  const header = <ScreenHeader look="gang" sticker="crew" large title={t('account.join.title')} back />;
  if (!isAccountAvailable()) {
    return (
      <Screen header={header} testID="join">
        <EmptyState sticker="crew" title={t('account.soonTitle')} message={t('account.soonMessage')} />
      </Screen>
    );
  }

  // Le champ ne sert que sans lien, ou quand le lien ne marche pas.
  const field = !sought || !!current?.error || (looking && !card);

  return (
    <Screen scroll keyboardAvoiding header={header} testID="join">
      <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
        {card ? <InvitedCard card={card} people={preview?.member_count} /> : null}
        {sought && !myId ? (
          <SignIn hint={t('account.join.needAccount')} />
        ) : field ? (
          <>
            <TextField
              label={t('account.join.codeLabel')}
              value={typed}
              onChangeText={(text) => {
                setTyped(text);
                setWrong(null);
              }}
              placeholder={t('account.join.codePlaceholder')}
              error={wrong ? t(wrong) : current?.error}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={look}
              testID="join-code"
            />
            <Button title={t('account.join.check')} icon="search-outline" onPress={look} loading={looking} fullWidth testID="join-check" />
          </>
        ) : (
          <>
            {!already && guests.length > 0 ? (
              <View style={{ gap: spacing.sm }} testID="join-who">
                <Text variant="headline">{t('account.join.whoTitle')}</Text>
                <Text variant="footnote" tone="secondary">
                  {t('account.join.whoHint')}
                </Text>
                <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {guests.map((guest) => (
                    <Chip key={guest.id} label={guest.name} selected={guestId === guest.id} onPress={() => setPicked(guest.id)} testID={`join-guest-${guest.name}`} />
                  ))}
                  <Chip label={t('account.join.notListed')} selected={guestId === null} onPress={() => setPicked(null)} testID="join-guest-none" />
                </View>
                {asked && guestId === undefined ? (
                  <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite" testID="join-who-missing">
                    {t('account.join.whoMissing')}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {already ? <Text testID="join-already">{t('account.join.already')}</Text> : null}
            <Button
              title={t(already ? 'account.join.open' : 'account.join.join')}
              icon="enter-outline"
              onPress={confirmJoin}
              loading={looking || joining}
              fullWidth
              testID="join-confirm"
            />
          </>
        )}
        {/* Venu de l'accueil avec un ancien lien en attente : on peut en donner un autre. */}
        {sought && !opened && !field ? <Button title={t('account.join.another')} variant="ghost" onPress={another} fullWidth testID="join-another" /> : null}
      </View>
      {sheet}
    </Screen>
  );
}
