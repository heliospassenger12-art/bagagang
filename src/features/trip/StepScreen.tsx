import { router, useIsFocused } from 'expo-router';
import type { ReactNode, RefObject } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

import { t } from '@/i18n';
import { Icon, IconButton, KEYBOARD_DISMISS, OnBand, KineticTitle, PlaneTrail, PressableScale, Screen, Text, useBackCloses, useBarColor, useSafeInsets, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

/** « Où et quand ? », « Qui vient ? », « Quel budget ? ». */
const TOTAL = 3;

export interface StepScreenProps {
  /** Rang de la question (1 à 3), montré par trois traits en haut. */
  step: 1 | 2 | 3;
  title: string;
  /** Petite ligne au-dessus du titre (« Lisbonne · 3–7 mai »). */
  caption?: string;
  onBack: () => void;
  /** Première question : une croix (on quitte) au lieu du chevron (on revient). */
  closing?: boolean;
  onSkip?: () => void;
  /** Toucher le globe ; par défaut, il s'ouvre simplement, comme à côté de l'avatar. */
  onGlobe?: () => void;
  /** Sous le titre, sur le fond Lagon (champ de la destination). */
  hero?: ReactNode;
  /** Reste collé en haut quand le reste défile (la scène de « Qui vient ? »). */
  pinned?: ReactNode;
  footer: ReactNode;
  scrollRef?: RefObject<KeyboardAwareScrollViewRef | null>;
  children: ReactNode;
  testID: string;
}

const openGlobe = () => router.push('/globe');

/** Une question de la création du voyage : bandeau Lagon, trois traits de progression, UN bouton en bas. */
export function StepScreen({ step, title, caption, onBack, closing = false, onSkip, onGlobe = openGlobe, hero, pinned, footer, scrollRef, children, testID }: StepScreenProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  // Petit écran : les traits prennent la place qui reste, l'avion ne passe pas sur un long titre.
  const narrow = useWindowDimensions().width < 360;
  useBarColor(useIsFocused() ? brand.colors.lagon : null);
  // Retour du téléphone : la question d'avant, pas la sortie. À la première question, la croix et le retour quittent.
  useBackCloses(!closing || Platform.OS === 'android', onBack);

  return (
    <Screen padded={false} edges={['bottom']} footer={footer} testID={testID}>
      {/* Avec un bloc collé en haut, la bande de l'heure reste Lagon, hors du défilement : le bloc ne passe pas dessous. */}
      {pinned ? <View style={[styles.time, { height: insets.top }]} /> : null}
      {/* Ce défilement remonte tout seul le champ en cours de saisie au-dessus du clavier. */}
      <KeyboardAwareScrollView
        ref={scrollRef}
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={KEYBOARD_DISMISS}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={pinned ? PINNED : undefined}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <View style={[styles.hero, { paddingTop: (pinned ? 0 : insets.top) + spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl }]}>
          {/* Prolonge la couleur au-dessus quand on tire l'écran vers le bas. */}
          <View style={styles.above} />
          {hero && narrow ? null : (
            <View style={[styles.plane, { top: (pinned ? 0 : insets.top) + 58 }]} pointerEvents="none">
              <PlaneTrail width={hero ? 74 : 92} />
            </View>
          )}
          <View style={styles.bar}>
            <PressableScale
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel={t(closing ? 'common.close' : 'common.back')}
              style={styles.back}
              testID={closing ? 'trip-form-close' : 'trip-start-back'}>
              <Icon name={closing ? 'close' : 'chevron-back'} size={closing ? 24 : 26} color={brand.colors.sable} />
            </PressableScale>
            {/* Même place des deux côtés : les traits restent au milieu, « Passer » ou non. */}
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={t('trip.start.stepA11y', { step, total: TOTAL })}
              style={[styles.dots, narrow ? styles.dotsBetween : styles.dotsMiddle]}
              testID={`trip-step-${step}`}>
              {Array.from({ length: TOTAL }, (_, index) => (
                <View key={index} style={[styles.dot, { backgroundColor: index < step ? brand.colors.soleil : brand.colors.sable, opacity: index < step ? 1 : 0.35 }]} />
              ))}
            </View>
            <View style={[styles.right, { gap: spacing.sm }]}>
              {onSkip ? (
                <PressableScale onPress={onSkip} accessibilityRole="button" style={styles.skip} testID="trip-start-skip">
                  <Text variant="headline" style={{ color: brand.colors.sable }}>
                    {t('trip.start.skip')}
                  </Text>
                </PressableScale>
              ) : null}
              <OnBand.Provider value>
                <IconButton icon="earth" tone="primary" onPress={onGlobe} haptic="light" accessibilityLabel={t('trip.nearby.open')} testID="step-globe" />
              </OnBand.Provider>
            </View>
          </View>
          <View style={{ marginTop: spacing.md, gap: 2 }}>
            {caption ? (
              <Text variant="callout" numberOfLines={1} style={[{ color: brand.colors.sable }, styles.caption]}>
                {caption}
              </Text>
            ) : null}
            <KineticTitle key={title} size={34} color={brand.colors.sable} delay={120}>
              {title}
            </KineticTitle>
          </View>
          {hero ? <View style={{ marginTop: spacing.lg, gap: spacing.md }}>{hero}</View> : null}
        </View>
        {pinned ? <View style={[styles.pinned, { paddingTop: spacing.md, paddingBottom: spacing.sm, backgroundColor: colors.background }]}>{pinned}</View> : null}
        {children}
      </KeyboardAwareScrollView>
    </Screen>
  );
}

/** Le deuxième bloc du défilement, juste après le bandeau. */
const PINNED = [1];

const styles = StyleSheet.create({
  time: { backgroundColor: brand.colors.lagon },
  pinned: { zIndex: 2 },
  hero: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.colors.lagon },
  plane: { position: 'absolute', right: 22 },
  bar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, pointerEvents: 'none' },
  dotsMiddle: { position: 'absolute', left: 0, right: 0 },
  dotsBetween: { flex: 1 },
  dot: { width: 22, height: 6, borderRadius: 3 },
  right: { flexDirection: 'row', alignItems: 'center' },
  skip: { minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
  // Laisse la place de l'avion.
  caption: { marginRight: 104 },
});
