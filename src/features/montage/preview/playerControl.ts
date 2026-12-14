/**
 * Petits réglages des lecteurs audio et vidéo (volume, boucle, silence), regroupés ici pour ne
 * jamais planter si un lecteur vient d'être libéré (changement d'écran pendant la lecture).
 */
interface VolumePlayer {
  volume: number;
}
interface LoopPlayer {
  loop: boolean;
}
interface MutablePlayer {
  muted: boolean;
}

export function setPlayerVolume(player: VolumePlayer, volume: number): void {
  try {
    player.volume = volume;
  } catch {
    // Lecteur déjà libéré.
  }
}

export function setPlayerLoop(player: LoopPlayer, loop: boolean): void {
  try {
    player.loop = loop;
  } catch {
    // Lecteur déjà libéré.
  }
}

export function setPlayerMuted(player: MutablePlayer, muted: boolean): void {
  try {
    player.muted = muted;
  } catch {
    // Lecteur déjà libéré.
  }
}
