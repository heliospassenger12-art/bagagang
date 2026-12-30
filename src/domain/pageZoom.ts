/**
 * Une page de billet affichée en grand : à quelle finesse la dessiner, et comment l'agrandir sous les doigts.
 * Logique pure (aucun import React/Expo), testée dans `pageZoom.test.ts`.
 */

export const MIN_ZOOM = 1;
/** Une page A4 sur un téléphone : au-delà, les lettres sont plus grosses que le pouce. */
export const MAX_ZOOM = 5;
/** D'un toucher : une ligne de billet devient lisible. */
export const TAP_ZOOM = 2.4;

/** Au-delà, un iPhone ancien manque de mémoire et affiche une page blanche. */
const MAX_PIXELS = 9_000_000;

/** De combien agrandir la page (en points) pour qu'elle reste nette à l'écran, même agrandie d'un toucher. */
export function drawingScale(page: { width: number; height: number }, screenWidth: number, density: number): number {
  const wanted = (screenWidth * Math.min(Math.max(density, 1), 3) * TAP_ZOOM) / page.width;
  return Math.min(wanted, Math.sqrt(MAX_PIXELS / (page.width * page.height)));
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Où faire défiler pour que ce qui est sous le doigt y reste quand on agrandit. `at` : place du doigt dans le cadre. */
export function scrollAfterZoom(scroll: number, at: number, from: number, to: number): number {
  return Math.max(0, ((scroll + at) / from) * to - at);
}
