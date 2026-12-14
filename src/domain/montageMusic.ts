/**
 * Catalogue des musiques d'accompagnement des montages (données PURES : aucun fichier chargé ici).
 *
 * Les fichiers audio sont dans `assets/music/<id>.m4a` et reliés à leur identifiant dans
 * `src/features/montage/musicCatalog.ts`. Les morceaux sont des créations originales libres de
 * droits, générées avec ACE-Step 1.5 (modèle ouvert, licence MIT), instrumentales, de 45 s et faites pour
 * boucler. Pour en changer, il suffit de remplacer le fichier du même nom.
 * La durée indiquée ici sert seulement à l'affichage ; le lecteur lit la vraie durée du fichier et
 * repart au début si le montage est plus long que le morceau.
 */

export type MusicMood = 'soft' | 'happy' | 'epic' | 'lounge' | 'acoustic' | 'retro' | 'energetic' | 'italian' | 'summer' | 'nostalgic';

export interface MontageMusicTrack {
  /** Identifiant enregistré dans le montage (= nom du fichier sans extension). */
  id: string;
  /** Titre affiché, en français. */
  title: string;
  mood: MusicMood;
  /** Battements par minute (tempo). */
  bpm: number;
  /** Durée approximative du fichier, en millisecondes. */
  durationMs: number;
}

export const MONTAGE_MUSIC: readonly MontageMusicTrack[] = [
  { id: 'douce-balade', title: 'Doux souvenirs', mood: 'soft', bpm: 72, durationMs: 45000 },
  { id: 'joyeuse-escapade', title: 'Soleil joyeux', mood: 'happy', bpm: 116, durationMs: 45000 },
  { id: 'epique-horizon', title: 'Horizon épique', mood: 'epic', bpm: 100, durationMs: 45000 },
  { id: 'lounge-terrasse', title: 'Lounge détente', mood: 'lounge', bpm: 85, durationMs: 45000 },
  { id: 'acoustique-chemin', title: 'Chemins acoustiques', mood: 'acoustic', bpm: 96, durationMs: 45000 },
  { id: 'retro-arcade', title: 'Route rétro', mood: 'retro', bpm: 110, durationMs: 45000 },
  { id: 'energique-ville', title: 'En route', mood: 'energetic', bpm: 128, durationMs: 45000 },
  { id: 'cafe-italien', title: 'Café italien', mood: 'italian', bpm: 104, durationMs: 45000 },
  { id: 'ete-tropical', title: 'Été tropical', mood: 'summer', bpm: 112, durationMs: 45000 },
  { id: 'nostalgie-piano', title: 'Nostalgie', mood: 'nostalgic', bpm: 76, durationMs: 45000 },
];

export function findMusic(id: string | null | undefined): MontageMusicTrack | undefined {
  if (!id) return undefined;
  return MONTAGE_MUSIC.find((track) => track.id === id);
}

/** Tempo en trois mots : lent (< 90), modéré (< 115), rapide. */
export function tempoOf(bpm: number): 'slow' | 'medium' | 'fast' {
  if (bpm < 90) return 'slow';
  if (bpm < 115) return 'medium';
  return 'fast';
}
