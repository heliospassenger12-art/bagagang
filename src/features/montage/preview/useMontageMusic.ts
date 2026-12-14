import { useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';

import { musicVolumeAt } from '@/domain/montageEdit';
import type { MontageEdit } from '@/domain/types';
import { prepareMontageAudio } from '@/services/montageAudio';

import { musicSource } from '../musicCatalog';
import { setPlayerLoop, setPlayerVolume } from './playerControl';

export interface MontageMusicOptions {
  edit: MontageEdit;
  totalMs: number;
  /** Le film avance (ni en pause, ni fini, ni recouvert par un autre écran). */
  running: boolean;
  /** Musique coupée par la personne qui regarde. */
  muted: boolean;
  /** Position actuelle dans le film, en millisecondes. */
  position: () => number;
  /** Une vidéo est à l'écran (la musique baisse si l'on garde son son). */
  onVideo: boolean;
}

/** Temps entre deux réglages du volume (fondus, baisse pendant les vidéos). */
const TICK_MS = 150;

/**
 * Musique d'accompagnement du film (expo-audio, aussi dans un navigateur). Elle boucle si le film
 * est plus long que le morceau, suit la lecture et la pause, et son volume suit `musicVolumeAt`.
 * Renvoie `seek` pour la recaler quand on saute d'une diapositive à l'autre.
 */
export function useMontageMusic({ edit, totalMs, running, muted, position, onVideo }: MontageMusicOptions) {
  const source = musicSource(edit.musicId);
  const player = useAudioPlayer(source);
  const onVideoRef = useRef(onVideo);
  const positionRef = useRef(position);
  useEffect(() => {
    onVideoRef.current = onVideo;
    positionRef.current = position;
  }, [onVideo, position]);

  useEffect(() => {
    void prepareMontageAudio();
  }, []);

  useEffect(() => {
    setPlayerLoop(player, true);
  }, [player]);

  const applyVolume = useCallback(() => {
    setPlayerVolume(player, muted ? 0 : musicVolumeAt(edit, positionRef.current(), totalMs, onVideoRef.current));
  }, [player, muted, edit, totalMs]);

  useEffect(() => {
    if (!source) return;
    applyVolume();
    try {
      if (running) player.play();
      else player.pause();
    } catch {
      // Lecteur déjà libéré, ou lecture refusée par le navigateur : le film continue sans musique.
    }
    if (!running) return;
    const timer = setInterval(applyVolume, TICK_MS);
    return () => clearInterval(timer);
  }, [source, running, player, applyVolume]);

  useEffect(() => {
    applyVolume();
  }, [onVideo, applyVolume]);

  /** Recale la musique sur une position du film (après « précédent », « suivant », « recommencer »). */
  const seek = useCallback(
    (positionMs: number) => {
      if (!source) return;
      try {
        const duration = player.duration;
        const seconds = positionMs / 1000;
        void player.seekTo(duration > 0 ? seconds % duration : seconds).catch(() => undefined);
      } catch {
        // Lecteur pas encore prêt : la musique reprendra où elle en était.
      }
    },
    [player, source],
  );

  return { seek, hasMusic: !!source };
}
