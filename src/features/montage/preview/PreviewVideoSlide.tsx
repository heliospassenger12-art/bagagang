import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { cancelAnimation, Easing, withTiming, type SharedValue } from 'react-native-reanimated';

import type { MediaItem } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { darkColors, Icon, Text } from '@/ui';

import { setPlayerMuted } from './playerControl';

export interface PreviewVideoSlideProps {
  media: MediaItem;
  fit: 'cover' | 'contain';
  /** Durée connue de la vidéo (ou durée de secours), en millisecondes. */
  durationMs: number;
  /** La vidéo est la diapositive affichée (sinon elle s'efface : en pause, sans rien signaler). */
  active: boolean;
  /** La lecture n'est pas en pause. */
  playing: boolean;
  /** Avancement de la diapositive affichée (0 → 1) : c'est la vidéo qui le fait avancer. */
  progress: SharedValue<number>;
  /** La vidéo est finie (ou illisible) : on passe à la suite. */
  onEnd: () => void;
  /** Son de la vidéo joué (réglage « Son des vidéos »). */
  sound?: boolean;
  /** Voile de couleur qui approche le filtre du film. */
  veil?: { color: string; opacity: number } | null;
}

/** Temps d'affichage du message « vidéo introuvable » avant de passer à la suite. */
const MISSING_MS = 2500;
/** Marge du filet de sécurité : une vidéo qui ne se termine jamais ne doit pas bloquer l'aperçu. */
const STALL_MARGIN_MS = 8000;

/** Une vidéo de l'aperçu : lue en entier, puis l'aperçu continue. */
export function PreviewVideoSlide(props: PreviewVideoSlideProps) {
  useFilesArrival();
  const uri = uriFor(props.media.file);
  if (!uri) return <MissingVideo {...props} />;
  return <PlayingVideo {...props} uri={uri} />;
}

function PlayingVideo({
  media,
  uri,
  fit,
  durationMs,
  active,
  playing,
  progress,
  onEnd,
  sound = true,
  veil = null,
}: PreviewVideoSlideProps & { uri: string }) {
  const [failed, setFailed] = useState(false);
  // Durée réelle lue dans le fichier (celle de la base peut manquer pour un import depuis un navigateur).
  const [realDurationMs, setRealDurationMs] = useState<number | null>(null);

  // Le lecteur est créé avec la diapositive et libéré automatiquement quand elle disparaît.
  const player = useVideoPlayer(uri, (created) => {
    created.loop = false;
    created.timeUpdateEventInterval = 0.2;
    // Un navigateur refuse de lancer tout seul une vidéo avec le son : on la lit en silence.
    created.muted = Platform.OS === 'web' || !sound;
  });
  useEffect(() => {
    setPlayerMuted(player, Platform.OS === 'web' || !sound);
  }, [player, sound]);

  const run = active && playing && !failed;
  useEffect(() => {
    try {
      if (run) player.play();
      else player.pause();
    } catch {
      // Lecteur déjà libéré : rien à faire.
    }
  }, [run, player]);

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (!active) return;
    const total = player.duration;
    if (total > 0) progress.set(Math.min(1, Math.max(0, currentTime / total)));
  });
  useEventListener(player, 'sourceLoad', ({ duration }) => {
    if (duration > 0) setRealDurationMs(Math.round(duration * 1000));
  });
  useEventListener(player, 'playToEnd', () => {
    if (active) onEnd();
  });
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') setFailed(true);
  });

  // Filet de sécurité : vidéo illisible, ou qui ne signale jamais sa fin → on passe à la suite.
  const limitMs = failed ? MISSING_MS : (realDurationMs ?? durationMs) + STALL_MARGIN_MS;
  useEffect(() => {
    if (!active || !playing) return;
    if (failed) progress.set(withTiming(1, { duration: MISSING_MS, easing: Easing.linear }));
    const timer = setTimeout(onEnd, limitMs);
    return () => {
      clearTimeout(timer);
      if (failed) cancelAnimation(progress);
    };
  }, [active, playing, failed, limitMs, onEnd, progress]);

  if (failed) return <MissingMessage />;
  return (
    // `pointerEvents="none"` : un toucher sur la vidéo sert à mettre l'aperçu en pause, pas à la piloter.
    <View style={StyleSheet.absoluteFill} pointerEvents="none" testID={`montage-preview-video-${media.id}`}>
      <VideoView
        player={player}
        nativeControls={false}
        contentFit={fit}
        allowsPictureInPicture={false}
        playsInline
        style={StyleSheet.absoluteFill}
      />
      {veil ? <View style={[StyleSheet.absoluteFill, { backgroundColor: veil.color, opacity: veil.opacity }]} /> : null}
    </View>
  );
}

/** Fichier absent du téléphone : on le dit un court instant, puis l'aperçu continue. */
function MissingVideo({ active, playing, progress, onEnd }: PreviewVideoSlideProps) {
  useEffect(() => {
    if (!active || !playing) return;
    progress.set(withTiming(1, { duration: MISSING_MS, easing: Easing.linear }));
    const timer = setTimeout(onEnd, MISSING_MS);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [active, playing, onEnd, progress]);
  return <MissingMessage />;
}

function MissingMessage() {
  return (
    <View style={[StyleSheet.absoluteFill, styles.center]} testID="montage-preview-video-missing">
      <Icon name="videocam-off-outline" size={36} color={darkColors.textSecondary} />
      <Text variant="footnote" align="center" style={{ color: darkColors.textSecondary }}>
        {t('montage.preview.videoMissing')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
});
