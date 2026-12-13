/**
 * Version « navigateur » de `capture.ts` : la capture d'une vue en image n'existe que sur téléphone.
 * Ce fichier garde exactement les mêmes exports pour que l'app démarre aussi dans un navigateur.
 */
import type { RefObject } from 'react';
import type { View } from 'react-native';

export interface CaptureViewOptions {
  width?: number;
  height?: number;
  format?: 'jpg' | 'png';
  quality?: number;
}

export const canCaptureViews = false;

export async function captureView(target: RefObject<View | null>, options: CaptureViewOptions = {}): Promise<string | null> {
  void target;
  void options;
  return null;
}
