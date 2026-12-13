import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { haptics } from '@/services/haptics';
import { completeOnboarding, MAX_USER_NAME_LENGTH } from '@/services/users';
import {
  Avatar,
  Button,
  IconButton,
  ONBOARDING_IMAGES,
  Screen,
  Text,
  TextField,
  useTheme,
  useToast,
  VISIBILITY_ORDER,
  VisibilityBadge,
} from '@/ui';

/** Étapes de l'accueil : deux écrans d'explication, le prénom, puis le choix de départ. */
type Step = 'slide1' | 'slide2' | 'name' | 'ready';

const ORDER: Step[] = ['slide1', 'slide2', 'name'];

/**
 * Accueil du premier lancement : explique l'app et le principe privé / partagé,
 * demande le prénom, puis propose de créer un voyage ou d'explorer la démonstration.
 */
export function OnboardingScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { height } = useWindowDimensions();
  const onboardingDone = useSession((state) => state.onboardingDone);
  const deviceUser = useUser(useSession((state) => state.deviceUserId));
  // Accueil déjà fait (app fermée avant de choisir) : on reprend directement au choix de départ.
  const [step, setStep] = useState<Step>(onboardingDone && deviceUser ? 'ready' : 'slide1');
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState<'name' | 'demo' | null>(null);
  const { colors, spacing, radius } = theme;

  const index = ORDER.indexOf(step);
  // L'illustration s'adapte aux petits écrans (iPhone SE) pour laisser la place au texte.
  const imageSize = Math.round(Math.min(300, Math.max(160, height * 0.34)));

  const submitName = async () => {
    if (busy) return;
    if (name.trim() === '') {
      setNameError(t('onboarding.name.errorRequired'));
      haptics.warning();
      return;
    }
    setBusy('name');
    try {
      await completeOnboarding(name);
      haptics.success();
      setStep('ready');
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('onboarding.name.errorRequired') }), { tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  // On remplace l'accueil par « Mes voyages », puis on ouvre la suite par-dessus :
  // « retour » ramène ainsi à la liste des voyages et jamais à l'accueil.
  const goHome = () => router.replace('/');
  const startTrip = () => {
    goHome();
    router.push('/trip/new');
  };
  const exploreDemo = async () => {
    if (busy || !deviceUser) return;
    setBusy('demo');
    try {
      const trip = await createDemoTrip(deviceUser.id);
      goHome();
      router.push(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
      setBusy(null);
    }
  };

  const dots =
    index >= 0 ? (
      <View
        style={[styles.dots, { gap: spacing.sm }]}
        accessible
        accessibilityLabel={t('onboarding.stepLabel', { current: index + 1, total: ORDER.length })}>
        {ORDER.map((item, position) => (
          <View
            key={item}
            style={[
              styles.dot,
              { backgroundColor: position === index ? colors.primary : colors.border, width: position === index ? 22 : 8 },
            ]}
          />
        ))}
      </View>
    ) : null;

  const topBar = (
    <View style={styles.topBar}>
      {step === 'slide2' || step === 'name' ? (
        <IconButton
          icon="chevron-back"
          onPress={() => setStep(step === 'name' ? 'slide2' : 'slide1')}
          accessibilityLabel={t('common.back')}
          size="lg"
          style={styles.back}
        />
      ) : null}
      <View style={styles.flex} />
      {step === 'slide1' || step === 'slide2' ? (
        <Button title={t('onboarding.skip')} onPress={() => setStep('name')} variant="ghost" size="sm" testID="onboarding-skip" />
      ) : null}
    </View>
  );

  const slide = (image: number, title: string, body: string, imageLabel: string, extra?: ReactNode) => (
    <View style={[styles.center, { gap: spacing.lg }]}>
      <Image
        source={ONBOARDING_IMAGES[image]}
        resizeMode="cover"
        accessibilityLabel={imageLabel}
        style={{ width: imageSize, height: imageSize, borderRadius: radius.xl, backgroundColor: colors.surfaceAlt }}
      />
      <View style={{ gap: spacing.sm }}>
        <Text variant="title" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="body" tone="secondary" align="center" style={styles.body}>
          {body}
        </Text>
      </View>
      {extra}
    </View>
  );

  let content: ReactNode;
  let footer: ReactNode;

  if (step === 'slide1') {
    content = slide(0, t('onboarding.slide1.title'), t('onboarding.slide1.body'), t('onboarding.slide1.imageLabel'));
    footer = <Button title={t('onboarding.next')} onPress={() => setStep('slide2')} size="lg" fullWidth testID="onboarding-next" />;
  } else if (step === 'slide2') {
    content = slide(
      1,
      t('onboarding.slide2.title'),
      t('onboarding.slide2.body'),
      t('onboarding.slide2.imageLabel'),
      <View style={[styles.badges, { gap: spacing.sm }]}>
        {VISIBILITY_ORDER.map((visibility) => (
          <VisibilityBadge key={visibility} visibility={visibility} sharedWithCount={2} editable={false} />
        ))}
      </View>,
    );
    footer = <Button title={t('onboarding.next')} onPress={() => setStep('name')} size="lg" fullWidth testID="onboarding-next" />;
  } else if (step === 'name') {
    content = (
      <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
        <View style={{ gap: spacing.sm }}>
          <Text variant="title" accessibilityRole="header">
            {t('onboarding.name.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('onboarding.name.body')}
          </Text>
        </View>
        <TextField
          label={t('onboarding.name.label')}
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (nameError) setNameError(undefined);
          }}
          placeholder={t('onboarding.name.placeholder')}
          error={nameError}
          maxLength={MAX_USER_NAME_LENGTH}
          autoFocus
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="given-name"
          textContentType="givenName"
          returnKeyType="done"
          onSubmitEditing={() => void submitName()}
          testID="onboarding-name"
        />
      </View>
    );
    footer = (
      <Button
        title={t('onboarding.name.submit')}
        onPress={() => void submitName()}
        loading={busy === 'name'}
        size="lg"
        fullWidth
        testID="onboarding-submit"
      />
    );
  } else {
    content = (
      <View style={[styles.center, { gap: spacing.lg }]}>
        {deviceUser ? <Avatar name={deviceUser.name} color={deviceUser.color} size={88} /> : null}
        <View style={{ gap: spacing.sm }}>
          <Text variant="title" align="center" accessibilityRole="header">
            {t('onboarding.ready.title', { name: deviceUser?.name ?? '' })}
          </Text>
          <Text variant="body" tone="secondary" align="center" style={styles.body}>
            {t('onboarding.ready.body')}
          </Text>
        </View>
        <Text variant="footnote" tone="tertiary" align="center" style={styles.body}>
          {t('onboarding.ready.demoHint')}
        </Text>
      </View>
    );
    footer = (
      <View style={{ gap: spacing.sm }}>
        <Button
          title={t('onboarding.ready.createTrip')}
          onPress={startTrip}
          icon="add"
          size="lg"
          fullWidth
          disabled={busy === 'demo'}
          testID="onboarding-create-trip"
        />
        <Button
          title={t('onboarding.ready.exploreDemo')}
          onPress={() => void exploreDemo()}
          variant="secondary"
          icon="sparkles-outline"
          size="lg"
          fullWidth
          loading={busy === 'demo'}
          testID="onboarding-demo"
        />
        <Button title={t('onboarding.ready.later')} onPress={goHome} variant="ghost" fullWidth testID="onboarding-later" />
      </View>
    );
  }

  return (
    <Screen
      scroll
      // Le bouton du bas reste au-dessus du clavier pendant la saisie du prénom.
      keyboardAvoiding
      header={topBar}
      footer={
        <View style={{ gap: spacing.md }}>
          {dots}
          {footer}
        </View>
      }
      contentContainerStyle={styles.content}
      testID={`onboarding-step-${step}`}>
      {/* `key` : chaque étape apparaît en fondu au lieu de remplacer la précédente d'un coup. */}
      <Animated.View key={step} entering={FadeIn.duration(220)} style={styles.flex}>
        {content}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { maxWidth: 360 },
  topBar: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  back: { marginLeft: -12 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  dot: { height: 8, borderRadius: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
