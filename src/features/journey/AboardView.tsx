import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused, useNavigation } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import type { JourneyVehicle } from '@/domain/journey';
import type { JourneyPoint } from '@/domain/journeyPath';
import type { CinemaOptions } from '@/earth/cinema/protocol';
import { MapButtons } from '@/features/earth/MapButtons';
import { t } from '@/i18n';
import { AvatarStack, brand, elevation, Icon, IconButton, InfoButton, Text, useSafeInsets, useTheme } from '@/ui';

import { choose, NO_CHOICE, sceneOf, shownChoice, type SkyChoice } from './aboard';
import { AboardChooser } from './AboardChooser';
import type { CinemaHandle } from './cinemaTypes';
import { CinemaView } from './CinemaView';
import { rideLabel, rideStatus } from './journeyDisplay';
import { RideLine } from './RideLine';
import { sceneLook, skyLabel } from './sceneLook';
import { SkyScene } from './SkyScene';
import type { StageRide } from './stageRide';
import type { RideMoment } from './useJourneys';

const FADE = 380;
/** Le mode d'emploi s'efface dès qu'on a tourné, ou au bout de ce temps. */
const HINT_MS = 6500;

/** VoiceOver ne peut pas glisser autour du véhicule : des boutons le font pour lui (au clavier, les flèches). */
function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    AccessibilityInfo.isScreenReaderEnabled().then(setOn, () => undefined);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => listener.remove();
  }, []);
  return on;
}

export interface AboardViewProps {
  ride: StageRide;
  track: readonly JourneyPoint[];
  /** L'heure montrée (la vraie, ou celle du film). */
  now: number;
  moment: RideMoment;
  /** Sous le trajet : d'où vient ce que l'on voit. */
  note: string;
  /** L'exemple laisse changer de véhicule, d'heure et de temps ; un vrai trajet, jamais. */
  onVehicle?: (vehicle: JourneyVehicle) => void;
  onClose: () => void;
}

/** « À bord » : le véhicule en grand, dans son paysage ; on tourne autour au doigt. */
export function AboardView({ ride, track, now, moment, note, onVehicle, onClose }: AboardViewProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const insets = useSafeInsets();
  const { height } = useWindowDimensions();
  const calm = useReducedMotion();
  const focused = useIsFocused();
  const reader = useScreenReader();
  const cinema = useRef<CinemaHandle>(null);
  const { journey, names, people, color } = ride;
  const [choice, setChoice] = useState<SkyChoice>(NO_CHOICE);
  const [failed, setFailed] = useState(false);
  const [cardHeight, setCardHeight] = useState(150);
  const [hint, setHint] = useState(true);
  /** Le véhicule dont la première image est là. */
  const [ready, setReady] = useState<JourneyVehicle | null>(null);

  // --- La scène -----------------------------------------------------------------
  const shown = choose(moment, choice);
  const next = JSON.stringify(sceneOf(journey, track, now, moment, choice, calm));
  const scene = useMemo(() => JSON.parse(next) as CinemaOptions['scene'], [next]);
  const bottom = Math.round(((cardHeight + insets.bottom) / Math.max(1, height)) * 50) / 50;
  const options = useMemo<CinemaOptions>(() => ({ scene, calm, paused: !focused, bottom, name: brand.name }), [scene, calm, focused, bottom]);

  // --- L'arrivée : la couleur du ciel couvre la carte, puis la scène apparaît -------
  const there = ready === journey.vehicle && !failed;
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.set(there ? withDelay(60, withTiming(1, { duration: calm ? 200 : 700 })) : withTiming(0, { duration: 160 }));
  }, [there, calm, opacity]);
  const appear = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const veil = sceneLook(Math.round(shown.sun), shown.sky).sky;

  // Un doigt parti du bord de l'écran tourne autour du véhicule : il ne doit pas fermer la page.
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: true });
  }, [navigation]);
  useEffect(() => {
    if (!there) return undefined;
    const timer = setTimeout(() => setHint(false), HINT_MS);
    return () => clearTimeout(timer);
  }, [there]);

  const sky = skyLabel(shown.sun, shown.rising, shown.sky);
  const facts = [t(`journey.vehicle.${journey.vehicle}`), sky ? t(sky.label) : null].filter(Boolean).join(' · ');
  const turn = (by: number, closer?: number) => cinema.current?.turn(by, closer);

  return (
    <Animated.View entering={FadeIn.duration(calm ? 120 : FADE)} exiting={FadeOut.duration(calm ? 120 : FADE)} style={styles.fill} accessibilityViewIsModal testID="aboard">
      <LinearGradient colors={veil} locations={[0, 0.45, 0.9]} style={StyleSheet.absoluteFill} />
      {failed ? (
        <SkyScene vehicle={journey.vehicle} sun={shown.sun} sky={shown.sky} rolling={scene.moving} height={Math.max(260, height - cardHeight - insets.bottom)} />
      ) : (
        <Animated.View style={[StyleSheet.absoluteFill, appear]} accessible accessibilityRole="image" accessibilityLabel={t('journey.aboard.view', { vehicle: t(`journey.vehicle.${journey.vehicle}`) })} aria-busy={!there} testID="aboard-scene">
          <CinemaView
            ref={cinema}
            options={options}
            onReady={() => setReady(journey.vehicle)}
            onFailed={() => setFailed(true)}
            onTouched={() => setHint(false)}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
      <View style={[styles.floating, { top: insets.top + spacing.sm, left: spacing.lg }]}>
        <IconButton icon="close" size="lg" onPress={onClose} accessibilityLabel={t('journey.aboard.close')} style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]} testID="aboard-close" />
      </View>
      {reader && !failed ? (
        <View style={[styles.floating, { right: spacing.md, top: insets.top + spacing.sm }]}>
          <MapButtons
            buttons={[
              { icon: 'arrow-undo-outline', label: t('journey.aboard.left'), onPress: () => turn(-45) },
              { icon: 'arrow-redo-outline', label: t('journey.aboard.right'), onPress: () => turn(45) },
              { icon: 'add', label: t('journey.aboard.closer'), onPress: () => turn(0, 0.78) },
              { icon: 'remove', label: t('journey.aboard.farther'), onPress: () => turn(0, 1.28) },
            ]}
          />
        </View>
      ) : null}
      <View style={[styles.floating, styles.bottom, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom, gap: spacing.sm }]} pointerEvents="box-none">
        {hint && there ? (
          <Animated.View
            entering={FadeIn.delay(900).duration(400)}
            exiting={FadeOut.duration(250)}
            pointerEvents="none"
            style={[styles.hint, { backgroundColor: colors.scrim, borderRadius: radius.pill, paddingHorizontal: spacing.md, gap: spacing.xs }]}>
            <Icon name="sync-outline" size={16} color={colors.onMedia} />
            <Text variant="footnote" weight="medium" style={{ color: colors.onMedia }}>
              {t('journey.aboard.hint')}
            </Text>
          </Animated.View>
        ) : null}
        <View
          onLayout={(event) => setCardHeight(Math.round(event.nativeEvent.layout.height))}
          style={[elevation(theme, 'lg'), styles.card, { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, gap: spacing.sm }]}
          testID="aboard-card">
          <View style={[styles.row, { gap: spacing.sm }]}>
            <AvatarStack users={people} max={3} size={32} />
            <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${rideLabel(names, journey, now)} ${facts}`}>
              <Text variant="headline" numberOfLines={1}>
                {names}
              </Text>
              <Text variant="footnote" weight="medium" tone="secondary" numberOfLines={1}>
                {onVehicle ? facts : `${rideStatus(journey, now)} · ${facts}`}
              </Text>
            </View>
            <InfoButton title={t('journey.aboard.open')} lines={[t(failed ? 'journey.aboard.sketch' : onVehicle ? 'journey.aboard.infoExample' : 'journey.aboard.info'), note]} testID="aboard-info" />
          </View>
          {onVehicle ? (
            <AboardChooser vehicle={journey.vehicle} shown={shownChoice(shown)} choice={choice} onVehicle={onVehicle} onChoice={setChoice} />
          ) : (
            <RideLine journey={journey} now={now} color={color} />
          )}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  floating: { position: 'absolute' },
  // Sur un ordinateur, la fiche ne s'étire pas d'un bord à l'autre.
  bottom: { alignItems: 'center' },
  card: { width: '100%', maxWidth: 520 },
  hint: { flexDirection: 'row', alignItems: 'center', minHeight: 34 },
});
