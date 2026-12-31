import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useSession } from '@/data/session';
import { useSyncState } from '@/data/syncState';
import { inviteDetails } from '@/domain/inviteCard';
import { knownCurrency } from '@/domain/profile';
import { brokenInvite, noteBrokenInvite } from '@/features/account/rememberInvite';
import { errorMessage } from '@/features/common/errorMessage';
import { useResumeTrips } from '@/features/home/useResumeTrips';
import { PackPreload } from '@/features/start/Pack';
import { StartChoice } from '@/features/start/StartChoice';
import { START_PATHS, START_WAYS } from '@/features/start/startPaths';
import { t } from '@/i18n';
import { isAccountAvailable } from '@/services/account';
import { deviceCurrency } from '@/services/device';
import { haptics } from '@/services/haptics';
import { setHomeCurrency } from '@/services/profile';
import { completeOnboarding } from '@/services/users';
import { isInstalledSite, leftForIcon, onIphone } from '@/services/webApp';
import { Button, KineticTitle, ONBOARDING_IMAGES, PressableScale, Text, TextField, type TextFieldRef, useSafeInsets, useTheme, useToast, Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

/**
 * Première ouverture, une seule fois : le prénom (facultatif, rien d'autre), puis trois façons de commencer
 * (`StartChoice`). Le reste de la fiche se complète plus tard dans « Mon profil » ; un prénom passé est redemandé au
 * moment d'inviter ou de rejoindre (`useNameGate`). `onboardingDone` est noté dès le prénom : fermer l'app ici mène
 * ensuite à l'accueil, qui propose les mêmes trois départs. Couleurs de marque, comme l'ouverture.
 */
export function OnboardingScreen() {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const onboardingDone = useSession((state) => state.onboardingDone);
  const inviteCode = useSyncState((state) => state.pendingInviteCode);
  const invited = inviteCode !== null;
  // Ce qu'annonce le lien d'un ami : qui invite et quel voyage, dès le premier écran.
  const card = useSyncState((state) => state.pendingInviteCard);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  // L'image de cet écran d'abord ; celles des pochettes, qu'on ne voit pas encore, ensuite.
  const [pictured, setPictured] = useState(false);
  const field = useRef<TextFieldRef>(null);
  const left = useRef(false);
  // L'icône de l'écran d'accueil d'un iPhone démarre vide. `waiting` : des voyages viennent d'être emportés de Safari, on commence par eux.
  const [icon] = useState(() => onIphone() && isInstalledSite());
  const [waiting, setWaiting] = useState(() => icon && leftForIcon() !== null);
  const [toAccount, setToAccount] = useState(false);
  const resume = useResumeTrips(setToAccount);

  // On remplace la première ouverture par l'accueil : « retour » ne redemande jamais le prénom. Les écrans suivants
  // s'ouvrent par-dessus : depuis celui d'une pochette, « retour » mène au carrousel.
  const leave = (...next: Href[]) => {
    if (left.current) return;
    left.current = true;
    router.replace('/');
    for (const path of next) router.push(path);
  };

  // Accueil déjà fait (utilisateur existant, adresse rouverte) : on n'y repasse pas. Arrivé par un lien
  // d'invitation : pas de choix à faire, le voyage de l'ami s'ouvre. Voyages repris de Safari : les autres reviennent avec le compte.
  // Un lien abîmé y mène aussi : la page dit ce qui ne va pas, au lieu de l'oublier.
  useEffect(() => {
    if (!onboardingDone || busy || resume.busy || choosing) return;
    const code = toAccount ? null : (inviteCode ?? brokenInvite());
    noteBrokenInvite(null);
    leave(...(toAccount ? ['/account' as const] : code ? [{ pathname: '/join' as const, params: { code } }] : []));
  }, [onboardingDone, busy, resume.busy, choosing, inviteCode, toAccount]);

  /** `member` : la personne a déjà un compte (nouveau téléphone, retour après déconnexion), on va droit à la connexion. */
  const submit = async (given: string | null, member = false) => {
    if (busy) return;
    setBusy(true);
    try {
      const user = await completeOnboarding(given);
      // Devise devinée d'après le pays du téléphone (modifiable dans « Mon profil »).
      await setHomeCurrency(user.id, knownCurrency(deviceCurrency()), user.id);
      haptics.success();
      if (member) leave('/account');
      else if (!invited && !brokenInvite()) setChoosing(true);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  if (choosing) {
    return (
      <>
        <StatusBar style="light" />
        <StartChoice
          ways={START_WAYS}
          // « Mes futurs voyages » = l'accueil, déjà posé dessous.
          onChoose={(way) => (way === 'future' ? leave() : leave('/start', START_PATHS[way]))}
          onTutorial={() => router.push('/tutorial')}
          onLater={() => leave()}
        />
      </>
    );
  }

  const resumeButton = icon ? (
    <Button
      title={resume.title}
      icon="briefcase-outline"
      onPress={resume.start}
      loading={resume.busy}
      variant={waiting ? 'accent' : 'secondary'}
      size={waiting ? 'lg' : 'md'}
      fullWidth
      testID="onboarding-resume"
    />
  ) : null;

  const given = name.trim();
  // « Continuer » sans rien écrire : on montre où écrire (« Passer » est juste dessous).
  const next = () => {
    if (given) void submit(given);
    else field.current?.focus();
  };
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined} testID="onboarding-step-welcome">
      <StatusBar style="dark" />
      {pictured && !invited ? <PackPreload /> : null}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.top, { paddingTop: insets.top + spacing.lg }]}>
          <Wordmark size={46} />
          {/* L'image remplit la place qui reste : c'est elle qui rétrécit, jamais le prénom ni le bouton. */}
          <View style={styles.picture}>
            <Image
              source={ONBOARDING_IMAGES[0]}
              resizeMode="cover"
              accessibilityLabel={t('onboarding.imageLabel')}
              onLoadEnd={() => setPictured(true)}
              style={styles.image}
            />
          </View>
        </View>
        <Animated.View
          entering={FadeInDown.duration(420)}
          style={[styles.panel, { padding: spacing.xl, paddingBottom: Math.max(insets.bottom, spacing.xl), gap: spacing.lg }]}>
          <View style={{ gap: spacing.xs }}>
            <KineticTitle key={String(waiting)} size={28} color={brand.colors.sable} align="center" delay={260}>
              {waiting ? t('onboarding.waiting') : card?.from ? t('onboarding.invitedBy', { name: card.from }) : t('onboarding.title')}
            </KineticTitle>
            {card && !waiting ? (
              <Text weight="semibold" style={styles.invited} testID="onboarding-invited">
                {[card.trip, inviteDetails(card)].join(' · ')}
              </Text>
            ) : null}
          </View>
          {waiting ? (
            <View style={{ gap: spacing.xs }}>
              {resumeButton}
              <PanelLink title={t('onboarding.fresh')} onPress={() => setWaiting(false)} disabled={resume.busy} testID="onboarding-fresh" />
            </View>
          ) : (
            <>
              <TextField
                ref={field}
                value={name}
                onChangeText={setName}
                placeholder={t('onboarding.namePlaceholder')}
                accessibilityLabel={t('onboarding.namePlaceholder')}
                maxLength={30}
                autoCapitalize="words"
                autoComplete="given-name"
                textContentType="givenName"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={next}
                testID="onboarding-name"
              />
              <View style={{ gap: spacing.xs }}>
                <Button
                  title={t(invited ? 'onboarding.submitInvited' : 'onboarding.submit')}
                  onPress={next}
                  loading={busy}
                  variant="accent"
                  size="lg"
                  fullWidth
                  testID="onboarding-submit"
                />
                <PanelLink title={t('onboarding.skip')} onPress={() => void submit(null)} disabled={busy} testID="onboarding-skip" />
              </View>
              {resumeButton}
              {isAccountAvailable() ? (
                <PanelLink small title={t('onboarding.member')} onPress={() => void submit(null, true)} disabled={busy} testID="onboarding-member" />
              ) : null}
            </>
          )}
          {icon ? resume.sheet : null}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Un choix discret, écrit en clair sur le panneau. */
function PanelLink({ title, onPress, disabled, small = false, testID }: { title: string; onPress: () => void; disabled: boolean; small?: boolean; testID: string }) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityRole="button" style={styles.link} testID={testID}>
      <Text variant={small ? 'footnote' : 'callout'} weight={small ? undefined : 'semibold'} style={{ color: brand.colors.sable }}>
        {title}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  // Fond de l'illustration, prolongé sur tout l'écran : l'image n'a pas de bord visible.
  screen: { flex: 1, backgroundColor: brand.colors.creme },
  content: { flexGrow: 1 },
  top: { flex: 1, alignItems: 'center' },
  // Glisse un peu sous le panneau : pas de liseré aux coins arrondis.
  picture: { flex: 1, width: '100%', maxWidth: 520, minHeight: 180, marginBottom: -36, overflow: 'hidden' },
  image: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  panel: { backgroundColor: brand.colors.lagon, borderTopLeftRadius: 36, borderTopRightRadius: 36 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  invited: { color: brand.colors.sable, textAlign: 'center' },
});
