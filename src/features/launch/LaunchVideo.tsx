import { useEventListener } from 'expo';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { brand } from '@/ui/brand';
import { sounds } from '@/services/sounds';

import { LaunchAnimation } from './LaunchAnimation';

/** Vidéo d'ouverture (dessin animé fait par IA à partir de l'illustration d'accueil ; consignes dans `docs/kling-ouverture/`). */
const SOURCE = require('@/assets/videos/ouverture.mp4') as number;

/** La valise part : le son gonfle un peu avant (`docs/kling-ouverture/rythme.py` donne l'instant du départ, 2,69 s). */
const SOUND_AT = 1880;
/** La vidéo n'a pas démarré à temps : on passe à l'animation dessinée. */
const START_LIMIT = 3000;
/** Quoi qu'il arrive, l'ouverture ne retient jamais l'app plus longtemps. */
const HARD_LIMIT = 6000;
const EXIT_MS = 260;

export interface LaunchVideoProps {
  onDone: () => void;
}

function Video({ onDone, onFail }: LaunchVideoProps & { onFail: () => void }) {
  // Taille donnée en clair : sur le site, la vidéo garderait sinon sa taille d'origine.
  const { width, height } = useWindowDimensions();
  const opacity = useSharedValue(1);
  const started = useRef(false);
  const leaving = useRef(false);
  const sound = useRef<ReturnType<typeof setTimeout>>(undefined);
  const player = useVideoPlayer(SOURCE, (created) => {
    created.muted = true;
    created.loop = false;
    // Ne coupe pas la musique que la personne écoute.
    created.audioMixingMode = 'mixWithOthers';
    created.play();
  });

  const finish = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    clearTimeout(sound.current);
    opacity.set(withTiming(0, { duration: EXIT_MS }));
    setTimeout(onDone, EXIT_MS);
  }, [onDone, opacity]);

  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    if (isPlaying && !started.current) sound.current = setTimeout(() => sounds.play('bloom'), SOUND_AT);
    if (isPlaying) started.current = true;
  });
  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error' && !leaving.current) onFail();
    // Sur le site, le « play » donné à la création arrive avant le fichier : on le redonne quand la vidéo est prête.
    if (status === 'readyToPlay' && !started.current && !leaving.current) player.play();
  });

  useEffect(() => {
    if (player.status === 'readyToPlay' && !started.current) player.play();
    const slow = setTimeout(() => {
      if (!started.current && !leaving.current) onFail();
    }, START_LIMIT);
    const hard = setTimeout(finish, HARD_LIMIT);
    return () => {
      clearTimeout(slow);
      clearTimeout(hard);
      clearTimeout(sound.current);
    };
  }, [finish, onFail, player]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.back, style]} testID="launch-video">
      <StatusBar style="dark" />
      <VideoView player={player} nativeControls={false} contentFit="contain" allowsPictureInPicture={false} playsInline style={{ width, height }} />
      {/* Un toucher passe l'ouverture. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={finish} accessibilityRole="button" accessibilityLabel={brand.name} />
    </Animated.View>
  );
}

/**
 * Ouverture de l'app : la vidéo, par-dessus tout. « Réduire les animations », vidéo qui ne démarre pas ou qui échoue :
 * l'animation dessinée (`LaunchAnimation`) prend le relais, comme avant.
 */
export function LaunchVideo({ onDone }: LaunchVideoProps) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (reduced || failed) return <LaunchAnimation onDone={onDone} />;
  return <Video onDone={onDone} onFail={fail} />;
}

const styles = StyleSheet.create({
  back: { backgroundColor: brand.colors.creme },
});
