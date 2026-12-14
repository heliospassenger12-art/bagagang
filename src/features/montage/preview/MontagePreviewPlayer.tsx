import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { clockDuration, fitFrame } from '@/domain/montage';
import type { Playback } from '@/domain/montageEdit';
import { FILM_BLACK } from '@/domain/montageLook';
import type { MontageFormat } from '@/domain/types';
import { t } from '@/i18n';
import { darkColors, Icon, IconButton, Text, useSafeInsets, useTheme } from '@/ui';

import { captionOf, PreviewCaption } from './PreviewCaption';
import { PreviewControlButton } from './PreviewControlButton';
import { PreviewLayer } from './PreviewLayer';
import { letterboxHeight, PreviewLook } from './PreviewLook';
import { PreviewProgress } from './PreviewProgress';
import { useMontageMusic } from './useMontageMusic';

export interface MontagePreviewPlayerProps {
  /** La partition du film (au moins une diapositive). */
  playback: Playback;
  format: MontageFormat;
  /** Titre du montage, rappelé en haut de l'écran. */
  title: string;
  onClose: () => void;
}

/** Une diapositive posée à l'écran. `id` change à chaque passage : revoir une diapositive la rejoue du début. */
interface Layer {
  id: number;
  index: number;
  animateIn: boolean;
}

/** Marge avant de retirer la couche qui s'en va (sa transition doit être finie). */
const CLEANUP_MARGIN_MS = 120;

/**
 * Lecteur plein écran du film : les diapositives s'enchaînent avec leurs transitions, filtres et
 * effets, la musique suit. Photos, titre et générique ont une durée fixe ; une vidéo est lue en
 * entier. Toucher le cadre met en pause. Rien n'est enregistré : le film est joué en direct.
 */
export function MontagePreviewPlayer({ playback, format, title, onClose }: MontagePreviewPlayerProps) {
  const { spacing, radius } = useTheme();
  const insets = useSafeInsets();
  const { slides, totalMs, edit } = playback;
  const count = slides.length;

  // Au plus deux couches : celle qui s'en va et celle qui arrive (la dernière est l'affichée).
  const [layers, setLayers] = useState<Layer[]>([{ id: 0, index: 0, animateIn: true }]);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  // Écran recouvert par un autre, ou quitté : le film ne doit pas continuer derrière.
  const [focused, setFocused] = useState(true);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [positionMs, setPositionMs] = useState(0);
  /** Avancement de la diapositive affichée, de 0 à 1. */
  const progress = useSharedValue(0);
  /** Temps déjà passé sur la diapositive affichée : c'est ce qui permet de reprendre après une pause. */
  const elapsed = useRef({ id: -1, ms: 0 });

  const current = layers[layers.length - 1];
  const index = Math.min(current.index, count - 1);
  const slide = slides[index];
  const running = playing && focused && !ended;

  const position = useCallback(
    () => slide.startMs + Math.min(1, Math.max(0, progress.get())) * slide.durationMs,
    [slide, progress],
  );
  const music = useMontageMusic({ edit, totalMs, running, muted, position, onVideo: slide.kind === 'video' });

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  // Temps écoulé affiché (« 0:12 / 1:05 ») : mis à jour quelques fois par seconde.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setPositionMs(position()), 400);
    return () => clearInterval(timer);
  }, [running, position]);

  const goTo = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(count - 1, target));
      cancelAnimation(progress);
      progress.set(0);
      setEnded(false);
      setPositionMs(slides[next].startMs);
      music.seek(slides[next].startMs);
      setLayers((previous) => {
        const last = previous[previous.length - 1];
        return [last, { id: last.id + 1, index: next, animateIn: true }];
      });
    },
    [count, progress, music, slides],
  );

  const advance = useCallback(() => {
    if (index >= count - 1) {
      // Dernière diapositive : on s'arrête dessus, la barre pleine.
      progress.set(1);
      setEnded(true);
      setPlaying(false);
    } else {
      goTo(index + 1);
    }
  }, [index, count, goTo, progress]);

  // Titre, photos et générique : durée fixe. (Une vidéo fait avancer la barre elle-même et prévient à la fin.)
  const timed = slide.kind !== 'video';
  const layerId = current.id;
  const durationMs = slide.durationMs;
  useEffect(() => {
    if (!timed || !running) return;
    const already = elapsed.current.id === layerId ? elapsed.current.ms : 0;
    const remaining = Math.max(0, durationMs - already);
    const startedAt = Date.now();
    progress.set(durationMs > 0 ? already / durationMs : 1);
    progress.set(withTiming(1, { duration: remaining, easing: Easing.linear }));
    const timer = setTimeout(advance, remaining);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
      elapsed.current = { id: layerId, ms: Math.min(durationMs, already + (Date.now() - startedAt)) };
    };
  }, [timed, running, layerId, durationMs, advance, progress]);

  // Une fois la transition finie, la couche partie est retirée (elle libère sa photo ou son lecteur vidéo).
  const transitionMs = slide.transitionMs;
  useEffect(() => {
    if (layers.length < 2) return;
    const timer = setTimeout(() => setLayers((previous) => previous.slice(-1)), transitionMs + CLEANUP_MARGIN_MS);
    return () => clearTimeout(timer);
  }, [layers, transitionMs]);

  const restart = () => {
    goTo(0);
    setPlaying(true);
  };
  const toggle = () => {
    if (ended) restart();
    else setPlaying((value) => !value);
  };
  const previous = () => {
    // Sur la première diapositive : on la rejoue du début.
    goTo(index - 1);
    if (ended) setPlaying(true);
  };
  const next = () => {
    if (index < count - 1) goTo(index + 1);
  };

  const onStageLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStage({ width: Math.round(width), height: Math.round(height) });
  };
  // Le cadre le plus grand possible, au format du film, dans la place laissée par les barres.
  const frame = fitFrame(format, { width: stage.width - spacing.sm * 2, height: stage.height });
  const bottomInset = letterboxHeight(frame.height, edit.letterbox);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: darkColors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
      testID="montage-preview">
      {/* Ouverture en fondu sur fond sombre, heure et batterie en blanc tant que le film est là. */}
      <Stack.Screen options={{ animation: 'fade', contentStyle: { backgroundColor: darkColors.background } }} />
      <StatusBar style="light" animated />

      {/* --- Fermeture, titre, son ---------------------------------------------------------- */}
      <View style={[styles.bar, { gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.sm }]}>
        <IconButton
          icon="close"
          tone="inverse"
          filled
          onPress={onClose}
          accessibilityLabel={t('montage.preview.close')}
          testID="montage-preview-close"
        />
        <Text variant="headline" numberOfLines={1} style={[styles.flex, { color: darkColors.text }]}>
          {title}
        </Text>
        {music.hasMusic ? (
          <IconButton
            icon={muted ? 'volume-mute' : 'musical-notes'}
            tone="inverse"
            filled
            onPress={() => setMuted((value) => !value)}
            accessibilityLabel={muted ? t('montage.preview.soundOn') : t('montage.preview.soundOff')}
            testID="montage-preview-mute"
          />
        ) : null}
      </View>

      {/* --- Le cadre, au format du film ------------------------------------------------------- */}
      <View style={[styles.stage, { paddingHorizontal: spacing.sm }]} onLayout={onStageLayout}>
        {frame.width > 0 && frame.height > 0 ? (
          <Pressable
            onPress={toggle}
            accessibilityRole="button"
            accessibilityLabel={t('montage.preview.frameA11y')}
            style={[
              styles.frame,
              { width: frame.width, height: frame.height, borderRadius: radius.lg, backgroundColor: FILM_BLACK },
            ]}
            testID="montage-preview-frame">
            {layers.map((layer) => {
              const layerSlide = slides[Math.min(layer.index, count - 1)];
              return (
                <PreviewLayer
                  key={layer.id}
                  slide={layerSlide}
                  format={format}
                  frame={frame}
                  active={layer.id === current.id}
                  exitTransition={slide.transition}
                  exitMs={slide.transitionMs}
                  animateIn={layer.animateIn}
                  playing={running}
                  progress={progress}
                  edit={edit}
                  onEnd={advance}
                />
              );
            })}
            <PreviewLook
              width={frame.width}
              height={frame.height}
              vignette={edit.vignette}
              grain={edit.grain}
              letterbox={edit.letterbox}
              playing={running}
            />
            {/* Légendes au-dessus du voile (vignette, grain, bandes cinéma) pour rester bien lisibles. */}
            {layers.map((layer) => {
              const layerSlide = slides[Math.min(layer.index, count - 1)];
              const text = captionOf(layerSlide);
              if (!text) return null;
              return (
                <PreviewCaption
                  key={`caption-${layer.id}`}
                  text={text}
                  width={frame.width}
                  bottomInset={bottomInset}
                  active={layer.id === current.id}
                  animateIn={layer.animateIn}
                  transitionMs={layerSlide.transitionMs}
                  exitMs={slide.transitionMs}
                />
              );
            })}
            {ended || !playing ? (
              <View
                style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: darkColors.scrim, gap: spacing.sm }]}
                pointerEvents="none"
                testID={ended ? 'montage-preview-ended' : 'montage-preview-paused'}>
                <View style={[styles.badge, { backgroundColor: darkColors.overlay }]}>
                  <Icon name={ended ? 'refresh' : 'play'} size={30} color={darkColors.onMedia} />
                </View>
                {ended ? (
                  <Text variant="subhead" weight="semibold" style={{ color: darkColors.onMedia }}>
                    {t('montage.preview.replay')}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>

      {/* --- Progression et commandes ------------------------------------------------------------- */}
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <PreviewProgress
            startMs={slide.startMs}
            durationMs={slide.durationMs}
            totalMs={totalMs}
            progress={progress}
            ended={ended}
            positionMs={positionMs}
          />
          <View style={styles.times}>
            <Text variant="caption" style={{ color: darkColors.textSecondary }} testID="montage-preview-time">
              {clockDuration(ended ? totalMs : positionMs)}
            </Text>
            <Text variant="caption" style={{ color: darkColors.textSecondary }} testID="montage-preview-total">
              {clockDuration(totalMs)}
            </Text>
          </View>
        </View>
        <View style={[styles.controls, { gap: spacing.lg }]}>
          <PreviewControlButton
            icon="refresh"
            accessibilityLabel={t('montage.preview.restart')}
            onPress={restart}
            testID="montage-preview-restart"
          />
          <PreviewControlButton
            icon="play-skip-back"
            accessibilityLabel={t('montage.preview.previous')}
            onPress={previous}
            testID="montage-preview-previous"
          />
          <PreviewControlButton
            icon={ended ? 'refresh' : playing ? 'pause' : 'play'}
            accessibilityLabel={
              ended ? t('montage.preview.replay') : playing ? t('montage.preview.pause') : t('montage.preview.play')
            }
            onPress={toggle}
            primary
            testID="montage-preview-toggle"
          />
          <PreviewControlButton
            icon="play-skip-forward"
            accessibilityLabel={t('montage.preview.next')}
            onPress={next}
            disabled={index >= count - 1}
            testID="montage-preview-next"
          />
          <View style={styles.spacer} />
        </View>
        <Text variant="footnote" align="center" style={{ color: darkColors.textSecondary }} testID="montage-preview-note">
          {t('montage.preview.note')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  badge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  spacer: { width: 48 },
});
