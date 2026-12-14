import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { CROSSFADE_MS, fitFrame, type MontageSlide } from '@/domain/montage';
import type { MontageFormat } from '@/domain/types';
import { t } from '@/i18n';
import { darkColors, Icon, IconButton, Text, useSafeInsets, useTheme } from '@/ui';

import { PreviewControlButton } from './PreviewControlButton';
import { PreviewLayer } from './PreviewLayer';
import { PreviewProgress } from './PreviewProgress';

export interface MontagePreviewPlayerProps {
  /** Diapositives à montrer, dans l'ordre (au moins une). */
  slides: readonly MontageSlide[];
  format: MontageFormat;
  /** Titre du montage, rappelé en haut de l'écran. */
  title: string;
  onClose: () => void;
}

/** Une diapositive posée à l'écran. `id` change à chaque passage : revoir une diapositive la rejoue du début. */
interface Layer {
  id: number;
  index: number;
}

/**
 * Lecteur de l'aperçu animé : les diapositives s'enchaînent en fondu dans un cadre au format du
 * film. Carton de titre et photos ont une durée fixe ; une vidéo est lue en entier. Toucher le
 * cadre met en pause. Rien n'est enregistré : c'est un diaporama, pas un fichier vidéo.
 */
export function MontagePreviewPlayer({ slides, format, title, onClose }: MontagePreviewPlayerProps) {
  const { spacing, radius } = useTheme();
  const insets = useSafeInsets();
  const count = slides.length;

  // Au plus deux couches : celle qui s'efface et celle qui apparaît (la dernière est l'affichée).
  const [layers, setLayers] = useState<Layer[]>([{ id: 0, index: 0 }]);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  // Écran recouvert par un autre, ou quitté : l'aperçu ne doit pas continuer derrière.
  const [focused, setFocused] = useState(true);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  /** Avancement de la diapositive affichée, de 0 à 1 (lu par la barre du haut). */
  const progress = useSharedValue(0);
  /** Temps déjà passé sur la diapositive affichée : c'est ce qui permet de reprendre après une pause. */
  const elapsed = useRef({ id: -1, ms: 0 });

  const current = layers[layers.length - 1];
  const index = Math.min(current.index, count - 1);
  const slide = slides[index];
  const running = playing && focused && !ended;

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const goTo = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(count - 1, target));
      cancelAnimation(progress);
      progress.set(0);
      setEnded(false);
      setLayers((previous) => {
        const last = previous[previous.length - 1];
        return [last, { id: last.id + 1, index: next }];
      });
    },
    [count, progress],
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

  // Carton de titre et photos : durée fixe. (Une vidéo fait avancer la barre elle-même et prévient à la fin.)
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

  // Une fois le fondu terminé, la couche effacée est retirée (elle libère sa photo ou son lecteur vidéo).
  useEffect(() => {
    if (layers.length < 2) return;
    const timer = setTimeout(() => setLayers((previous) => previous.slice(-1)), CROSSFADE_MS + 80);
    return () => clearTimeout(timer);
  }, [layers]);

  const replay = () => {
    goTo(0);
    setPlaying(true);
  };
  const toggle = () => {
    if (ended) replay();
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

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: darkColors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
      testID="montage-preview">
      {/* Ouverture en fondu sur fond sombre, heure et batterie en blanc tant que l'aperçu est là. */}
      <Stack.Screen options={{ animation: 'fade', contentStyle: { backgroundColor: darkColors.background } }} />
      <StatusBar style="light" animated />

      {/* --- Progression, fermeture, position ----------------------------------------------- */}
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs }}>
        <PreviewProgress count={count} index={index} progress={progress} ended={ended} />
        <View style={[styles.bar, { gap: spacing.sm }]}>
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
          <Text
            variant="subhead"
            weight="medium"
            style={{ color: darkColors.textSecondary }}
            testID="montage-preview-position">
            {t('montage.preview.position', { index: index + 1, total: count })}
          </Text>
        </View>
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
              { width: frame.width, height: frame.height, borderRadius: radius.lg, backgroundColor: darkColors.surface },
            ]}
            testID="montage-preview-frame">
            {layers.map((layer) => {
              const layerSlide = slides[Math.min(layer.index, count - 1)];
              const active = layer.id === current.id;
              return (
                <PreviewLayer
                  key={layer.id}
                  slide={layerSlide}
                  format={format}
                  montageTitle={title}
                  width={frame.width}
                  active={active}
                  playing={running}
                  reverse={layer.index % 2 === 1}
                  progress={progress}
                  onEnd={advance}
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

      {/* --- Commandes ---------------------------------------------------------------------------- */}
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.sm }}>
        <View style={[styles.controls, { gap: spacing.xl }]}>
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
  badge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
});
