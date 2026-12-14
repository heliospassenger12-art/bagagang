/**
 * Fichiers audio des musiques d'accompagnement (catalogue : `src/domain/montageMusic.ts`).
 *
 * Pour remplacer une musique : remplacer le fichier
 * `assets/music/<id>.m4a` par un fichier du MÊME nom. Rien d'autre à changer (la durée réelle
 * est lue dans le fichier). Pour ajouter un morceau : un fichier ici, une ligne dans le catalogue.
 */
import { MONTAGE_MUSIC, type MontageMusicTrack } from '@/domain/montageMusic';

export const MUSIC_FILES: Record<string, number> = {
  'douce-balade': require('@/assets/music/douce-balade.m4a'),
  'joyeuse-escapade': require('@/assets/music/joyeuse-escapade.m4a'),
  'epique-horizon': require('@/assets/music/epique-horizon.m4a'),
  'lounge-terrasse': require('@/assets/music/lounge-terrasse.m4a'),
  'acoustique-chemin': require('@/assets/music/acoustique-chemin.m4a'),
  'retro-arcade': require('@/assets/music/retro-arcade.m4a'),
  'energique-ville': require('@/assets/music/energique-ville.m4a'),
  'cafe-italien': require('@/assets/music/cafe-italien.m4a'),
  'ete-tropical': require('@/assets/music/ete-tropical.m4a'),
  'nostalgie-piano': require('@/assets/music/nostalgie-piano.m4a'),
};

/** Fichier d'un morceau, ou `null` (aucune musique, morceau inconnu). */
export function musicSource(id: string | null | undefined): number | null {
  if (!id) return null;
  return MUSIC_FILES[id] ?? null;
}

/** Morceaux du catalogue qui ont bien un fichier. */
export const PLAYABLE_MUSIC: readonly MontageMusicTrack[] = MONTAGE_MUSIC.filter((track) => track.id in MUSIC_FILES);
