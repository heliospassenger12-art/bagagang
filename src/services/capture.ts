/**
 * « Photographie » d'une vue de l'app (ex. une carte postale) pour en faire une image.
 *
 * Tout passe par ce service : le module natif `react-native-view-shot` ne doit JAMAIS être importé
 * ailleurs. Dans un navigateur (tests automatiques), c'est `capture.web.ts` qui est chargé à la place :
 * il renvoie `null`, et les écrans expliquent que la fonction demande un téléphone.
 */
import { File } from 'expo-file-system';
import type { ComponentRef, RefObject } from 'react';
import { Platform, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { looksBlankCapture, preferSecondCapture, type CaptureFormat } from '@/domain/captureCheck';

/** Référence (`useRef`) vers la `View` à capturer. */
export type CaptureTarget = RefObject<ComponentRef<typeof View> | null>;

export interface CaptureViewOptions {
  /** Taille de l'image finale en pixels (sinon : la taille de la vue à l'écran). */
  width?: number;
  height?: number;
  /** `jpg` (défaut, léger) ou `png` (fond transparent conservé). */
  format?: CaptureFormat;
  /** Qualité JPEG de 0 à 1 (défaut : 0,92). */
  quality?: number;
  /**
   * Nombre de pixels attendu (largeur × hauteur). Quand il est donné, une image anormalement légère
   * (donc sans doute vide) est refaite sur iPhone avec l'autre méthode de dessin.
   */
  expectedPixels?: number;
}

/** Faux dans un navigateur : la capture n'existe que sur téléphone. */
export const canCaptureViews = true;

/** Une prise de vue. `renderInContext` : seconde méthode de dessin d'iOS, plus sûre pour une vue hors écran. */
async function shoot(target: CaptureTarget, options: CaptureViewOptions, renderInContext: boolean): Promise<string | null> {
  try {
    return await captureRef(target, {
      format: options.format ?? 'jpg',
      quality: options.quality ?? 0.92,
      result: 'tmpfile',
      ...(options.width ? { width: options.width } : {}),
      ...(options.height ? { height: options.height } : {}),
      ...(renderInContext ? { useRenderInContext: true } : {}),
    });
  } catch {
    return null;
  }
}

/** Sur iPhone, la capture rend un chemin nu (« /private/var/… ») : on en fait une adresse `file://`. */
function tmpFile(path: string): File {
  return new File(path.startsWith('/') ? `file://${path}` : path);
}

/** Poids du fichier temporaire en octets, ou `null` s'il est illisible. */
function weigh(path: string): number | null {
  try {
    return tmpFile(path).size;
  } catch {
    return null;
  }
}

/** Efface un fichier temporaire devenu inutile (sans jamais faire échouer la capture). */
function discard(path: string): void {
  try {
    tmpFile(path).delete();
  } catch {
    // Rien à faire : le système nettoie le dossier temporaire de lui-même.
  }
}

/**
 * Capture la vue désignée et renvoie l'adresse d'un fichier TEMPORAIRE (à copier ensuite avec
 * `importFile`), ou `null` si la capture a échoué. Ne lève jamais d'erreur.
 *
 * Sur iPhone, la méthode de dessin normale peut rendre une image toute blanche pour une grande vue
 * posée hors de l'écran, sans prévenir. Avec `expectedPixels`, on le repère au poids du fichier et on
 * recommence avec l'autre méthode ; on garde l'image la plus riche.
 */
export async function captureView(target: CaptureTarget, options: CaptureViewOptions = {}): Promise<string | null> {
  if (!target.current) return null;
  const first = await shoot(target, options, false);
  if (Platform.OS !== 'ios' || !options.expectedPixels) return first;

  const format = options.format ?? 'jpg';
  const firstBytes = first ? weigh(first) : 0;
  // Poids illisible : rien ne permet de douter de l'image, on la garde.
  if (first && (firstBytes === null || !looksBlankCapture(firstBytes, options.expectedPixels, format))) return first;

  const second = await shoot(target, options, true);
  if (!second) return first;
  if (!first) return second;
  const secondBytes = weigh(second);
  if (secondBytes !== null && preferSecondCapture(firstBytes ?? 0, secondBytes)) {
    discard(first);
    return second;
  }
  discard(second);
  return first;
}
