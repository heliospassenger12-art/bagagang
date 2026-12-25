import { useEffect } from 'react';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import type { PrepCounts, PrepMoment, PrepProgress, PrepStep } from '@/domain/prepThread';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { sounds } from '@/services/sounds';
import { brand, BrandTitle, Button, motion, PressableScale, Text, useSafeInsets, useTheme } from '@/ui';

import { joinSteps } from './prepDisplay';
import { PrepSuitcase, STICKER_LANDS_AT } from './PrepSuitcase';
import { PrepThread } from './PrepThread';

export interface PrepMomentModalProps {
  visible: boolean;
  /** `fresh` vide et `ready` faux : simple récapitulatif, ouvert en touchant la petite valise. */
  moment: PrepMoment;
  progress: PrepProgress;
  counts: PrepCounts;
  /** « Lisbonne · Dans 12 jours ». */
  when: string;
  onClose: () => void;
  onNext: (step: PrepStep) => void;
  /** Tout est prêt et il reste des gens à inviter : c'est le bouton principal. */
  onInvite?: () => void;
}

/**
 * Moment « étape finie », sur le fond Lagon de la marque : la valise au-dessus du fil, l'autocollant vient se
 * coller et la phrase apparaît en même temps. Tout réglé : « Prêt à partir ! » (seul) ou « Le gang est prêt ! ».
 */
export function PrepMomentModal(props: PrepMomentModalProps) {
  const reduced = useReducedMotion();
  return (
    <Modal visible={props.visible} animationType={reduced ? 'none' : 'fade'} statusBarTranslucent navigationBarTranslucent onRequestClose={props.onClose}>
      {props.visible ? <MomentContent {...props} /> : <View style={styles.root} />}
    </Modal>
  );
}

function MomentContent({ moment, progress, counts, when, onClose, onNext, onInvite }: PrepMomentModalProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { fresh, ready } = moment;
  const moving = fresh.length > 0 && !reduced;

  const appear = useSharedValue(moving ? 0 : 1);
  useEffect(() => {
    if (moving) appear.set(withDelay(STICKER_LANDS_AT - 240, withTiming(1, { duration: motion.slow, easing: motion.easeOut })));
    if (fresh.length === 0) return;
    const timer = setTimeout(() => {
      // Le motif entier, « Ba-ga-Gang » : une étape du voyage est faite.
      sounds.play('bagagang');
      haptics.success();
    }, moving ? STICKER_LANDS_AT : 0);
    return () => clearTimeout(timer);
  }, [appear, fresh, moving]);
  const phraseStyle = useAnimatedStyle(() => ({ opacity: appear.get(), transform: [{ translateY: (1 - appear.get()) * 12 }] }));

  const phrase = ready
    ? t(counts.gang > 1 ? 'trip.prep.readyGang' : 'trip.prep.readySolo')
    : fresh.length > 1
      ? t('trip.prep.several', { steps: joinSteps(fresh) })
      : fresh.length === 1
        ? t(fresh[0] === 'tickets' && counts.byCar ? 'trip.prep.byCar.done' : `trip.prep.steps.${fresh[0]}.done`)
        : t('trip.prep.recapTitle');
  const next = progress.current;
  const inviting = !next && onInvite !== undefined;

  return (
    <View style={styles.root} testID={ready ? 'prep-ready' : 'prep-moment'} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={[styles.center, { paddingTop: insets.top + spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.xl }]} showsVerticalScrollIndicator={false}>
        <PrepSuitcase progress={progress} counts={counts} fresh={fresh} width={Math.min(250, width * 0.66, height * 0.33)} />
        <Animated.View style={[styles.phrase, { gap: spacing.xs }, phraseStyle]} accessibilityLiveRegion="polite" testID="prep-phrase">
          <BrandTitle size={ready ? 36 : 28} color={ready ? brand.colors.soleil : brand.colors.sable} style={styles.centered}>
            {phrase}
          </BrandTitle>
          {ready ? (
            <Text variant="callout" align="center" style={{ color: brand.colors.sable }}>
              {when}
            </Text>
          ) : null}
        </Animated.View>
        {ready ? null : (
          <View style={styles.thread}>
            <PrepThread progress={progress} selected={next} onDark />
          </View>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: Math.max(insets.bottom, spacing.lg), gap: spacing.xs }}>
        <Button
          title={next ? t(`trip.prep.steps.${next}.next`) : t(inviting ? 'trip.prep.invite' : 'trip.prep.seeTrip')}
          variant="accent"
          size="lg"
          fullWidth
          onPress={() => (next ? onNext(next) : onInvite ? onInvite() : onClose())}
          testID={next ? 'prep-moment-next' : inviting ? 'prep-moment-invite' : 'prep-moment-done'}
        />
        {next || inviting ? (
          <PressableScale onPress={onClose} accessibilityRole="button" style={styles.later} testID="prep-moment-later">
            <Text variant="headline" style={{ color: colors.onMedia }}>
              {t(next ? 'trip.prep.later' : 'trip.prep.seeTrip')}
            </Text>
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.colors.lagon },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  phrase: { alignSelf: 'stretch', alignItems: 'center' },
  centered: { textAlign: 'center' },
  thread: { alignSelf: 'stretch', maxWidth: 420, width: '100%', marginHorizontal: 'auto' },
  later: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
