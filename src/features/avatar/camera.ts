/** La caméra de la scène : quel cadre du dessin montrer pour que ce qu'on règle soit bien en face, sans rien cacher. */
import type { AvatarView } from '@/domain/avatar';

export interface StageSpace {
  width: number;
  height: number;
  /** Bandes occupées en haut (heure, batterie) et en bas (le panneau, qui monte un peu sur la scène). */
  top: number;
  bottom: number;
}

/** Le cadre à donner au dessin pour que `view` remplisse la partie libre de la scène, centré. */
export function frameFor([x, y, w, h]: AvatarView, { width, height, top, bottom }: StageSpace): AvatarView {
  const free = Math.max(1, height - top - bottom);
  const scale = Math.min(width / w, free / h);
  return [x + w / 2 - width / 2 / scale, y + h / 2 - (top + free / 2) / scale, width / scale, height / scale];
}

/** Un cadre entre deux autres. */
export const between = (from: AvatarView, to: AvatarView, part: number): AvatarView => [
  from[0] + (to[0] - from[0]) * part,
  from[1] + (to[1] - from[1]) * part,
  from[2] + (to[2] - from[2]) * part,
  from[3] + (to[3] - from[3]) * part,
];

/** Part vite et se pose en douceur, comme les autres mouvements de l'app. */
export const settle = (time: number): number => 1 - (1 - time) ** 3;
