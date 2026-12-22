import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useSession } from '@/data/session';
import { useSyncState } from '@/data/syncState';
import { knownCurrency } from '@/domain/profile';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { deviceCurrency } from '@/services/device';
import { haptics } from '@/services/haptics';
import { saveMyProfile } from '@/services/profile';
import { completeOnboarding } from '@/services/users';
import { BrandTitle, Button, Icon, ONBOARDING_IMAGES, Text, TextField, useSafeInsets, useTheme, useToast, Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

/**
 * Bienvenue : UN seul écran. La bande de voyageurs, le nom BagaGang, le prénom, et c'est parti :
 * on arrive sur l'accueil, où « Où allez-vous ? » attend. Le reste de la fiche (nom, devise,
 * téléphone…) se complète plus tard dans « Mon profil ». Couleurs de marque, comme l'ouverture.
 */
export function OnboardingScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const onboardingDone = useSession((state) => state.onboardingDone);
  const invited = useSyncState((state) => state.pendingInviteCode !== null);
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const left = useRef(false);

  // On remplace la bienvenue par l'accueil : « retour » n'y ramène jamais. Arrivé par un lien
  // d'invitation, le voyage de l'ami s'ouvre par-dessus.
  useEffect(() => {
    if (!onboardingDone || busy || left.current) return;
    left.current = true;
    router.replace('/');
    if (invited) router.push('/join');
  }, [onboardingDone, busy, invited]);

  const submit = async () => {
    if (busy) return;
    if (name.trim() === '') {
      setMissing(true);
      haptics.warning();
      return;
    }
    setBusy(true);
    try {
      const user = await completeOnboarding(name);
      // Devise devinée d'après le pays du téléphone (modifiable dans « Mon profil »).
      const values = { name, lastName: '', homeCurrency: knownCurrency(deviceCurrency()), phone: '', email: '' };
      await saveMyProfile(user.id, values, user.id);
      haptics.success();
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('onboarding.nameRequired') }), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined} testID="onboarding-step-welcome">
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.top, { paddingTop: insets.top + spacing.lg }]}>
          <Wordmark size={46} />
          {/* L'image remplit la place qui reste : c'est elle qui rétrécit, jamais le prénom ni le bouton. */}
          <View style={styles.picture}>
            <Image source={ONBOARDING_IMAGES[0]} resizeMode="cover" accessibilityLabel={t('onboarding.imageLabel')} style={styles.image} />
          </View>
        </View>
        <Animated.View
          entering={FadeInDown.duration(420)}
          style={[styles.panel, { padding: spacing.xl, paddingBottom: Math.max(insets.bottom, spacing.xl), gap: spacing.lg }]}>
          <BrandTitle size={28} color={brand.colors.sable} style={styles.center}>
            {t('onboarding.title')}
          </BrandTitle>
          <View style={{ gap: spacing.xs }}>
            <TextField
              value={name}
              onChangeText={(text) => {
                setName(text);
                setMissing(false);
              }}
              placeholder={t('onboarding.namePlaceholder')}
              accessibilityLabel={t('onboarding.namePlaceholder')}
              maxLength={40}
              autoCapitalize="words"
              autoComplete="given-name"
              textContentType="givenName"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
              testID="onboarding-name"
            />
            {missing ? (
              <Text variant="footnote" weight="semibold" style={{ color: brand.colors.soleil }} accessibilityLiveRegion="polite">
                {t('onboarding.nameRequired')}
              </Text>
            ) : null}
          </View>
          <Button
            title={t(invited ? 'onboarding.submitInvited' : 'onboarding.submit')}
            onPress={() => void submit()}
            loading={busy}
            variant="accent"
            size="lg"
            fullWidth
            testID="onboarding-submit"
          />
          <View style={[styles.privacy, { gap: spacing.xs }]} testID="onboarding-privacy">
            <Icon name="lock-closed" size={14} color={colors.onMedia} />
            <Text variant="footnote" style={{ color: colors.onMedia }}>
              {t('onboarding.privacyLine')}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  center: { textAlign: 'center' },
  privacy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
