/**
 * « Photographie » d'une vue de l'app (ex. une carte postale) pour en faire une image.
 *
 * Tout passe par ce service : le module natif `react-native-view-shot` ne doit JAMAIS être importé
 * ailleurs. Dans un navigateur (tests automatiques), c'est `capture.web.ts` qui est chargé à la place :
 * il renvoie `null`, et les écrans expliquent que la fonction demande un téléphone.
 */
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Référence (`useRef`) vers la `View` à capturer. */
export type CaptureTarget = RefObject<ComponentRef<typeof View> | null>;

export interface CaptureViewOptions {
  /** Taille de l'image finale en pixels (sinon : la taille de la vue à l'écran). */
  width?: number;
  height?: number;
  /** `jpg` (défaut, léger) ou `png` (fond transparent conservé). */
  format?: 'jpg' | 'png';
  /** Qualité JPEG de 0 à 1 (défaut : 0,92). */
  quality?: number;
}

/** Faux dans un navigateur : la capture n'existe que sur téléphone. */
export const canCaptureViews = true;

/**
 * Capture la vue désignée et renvoie l'adresse d'un fichier TEMPORAIRE (à copier ensuite avec
 * `importFile`), ou `null` si la capture a échoué. Ne lève jamais d'erreur.
 */
export async function captureView(target: CaptureTarget, options: CaptureViewOptions = {}): Promise<string | null> {
  if (!target.current) return null;
  try {
    return await captureRef(target, {
      format: options.format ?? 'jpg',
      quality: options.quality ?? 0.92,
      result: 'tmpfile',
      ...(options.width ? { width: options.width } : {}),
      ...(options.height ? { height: options.height } : {}),
    });
  } catch {
    return null;
  }
}
