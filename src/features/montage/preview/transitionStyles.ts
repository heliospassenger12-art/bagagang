/**
 * Les transitions du film, calculées image par image sur le fil d'animation (Reanimated).
 *
 * Chaque diapositive a une « phase » qui va de 0 à 2 :
 * - de 0 à 1, elle ARRIVE avec la transition qui lui est propre ;
 * - de 1 à 2, elle S'EN VA avec la transition de la diapositive qui la remplace.
 * Les deux couches superposées (celle qui part dessous, celle qui arrive dessus) font la transition.
 */
import type { MontageTransitionId } from '@/domain/types';

export type PlayedTransition = Exclude<MontageTransitionId, 'mix'>;

export interface FrameSize {
  width: number;
  height: number;
}

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

/** Découpe de la couche (volet, rideau) : la partie visible du cadre. */
export function clipFor(kind: PlayedTransition, phase: number, frame: FrameSize): { left: number; width: number } {
  'worklet';
  const p = clamp01(phase);
  if (phase <= 1 && kind === 'wipe') return { left: 0, width: frame.width * p };
  if (phase <= 1 && kind === 'curtain') {
    const width = frame.width * p;
    return { left: (frame.width - width) / 2, width };
  }
  return { left: 0, width: frame.width };
}

export interface LayerLook {
  opacity: number;
  translateX: number;
  translateY: number;
  scale: number;
  rotate: number;
  rotateY: number;
}

/** Position, taille et opacité d'une couche à un instant de sa phase. */
export function lookFor(kind: PlayedTransition, phase: number, frame: FrameSize): LayerLook {
  'worklet';
  const look: LayerLook = { opacity: 1, translateX: 0, translateY: 0, scale: 1, rotate: 0, rotateY: 0 };
  if (phase <= 1) {
    const p = clamp01(phase);
    const rest = 1 - p;
    switch (kind) {
      case 'none':
      case 'wipe':
      case 'curtain':
        // Coupe nette : tout de suite là. Volet, rideau : c'est la découpe (`clipFor`) qui avance.
        break;
      case 'fade':
      case 'blur':
        look.opacity = p;
        break;
      case 'fadeBlack':
        look.opacity = clamp01((p - 0.5) * 2);
        break;
      case 'slideLeft':
        look.translateX = frame.width * rest;
        break;
      case 'slideRight':
        look.translateX = -frame.width * rest;
        break;
      case 'slideUp':
        look.translateY = frame.height * rest;
        break;
      case 'zoom':
        look.scale = 1 + 0.35 * rest;
        look.opacity = clamp01(p * 1.6);
        break;
      case 'rotate':
        look.rotate = -9 * rest;
        look.scale = 1 + 0.22 * rest;
        look.opacity = clamp01(p * 1.4);
        break;
      case 'cube':
        look.translateX = frame.width * rest;
        look.rotateY = 90 * rest;
        break;
    }
    return look;
  }
  const q = clamp01(phase - 1);
  switch (kind) {
    case 'none':
      look.opacity = q > 0 ? 0 : 1;
      break;
    case 'fade':
    case 'blur':
      look.opacity = 1 - q;
      break;
    case 'zoom':
      look.opacity = 1 - q;
      look.scale = 1 + 0.12 * q;
      break;
    case 'rotate':
      look.opacity = 1 - q;
      look.rotate = 6 * q;
      break;
    case 'fadeBlack':
      look.opacity = clamp01(1 - q * 2);
      break;
    case 'slideLeft':
      look.translateX = -frame.width * q;
      break;
    case 'slideRight':
      look.translateX = frame.width * q;
      break;
    case 'slideUp':
      look.translateY = -frame.height * q;
      break;
    case 'cube':
      look.translateX = -frame.width * q;
      look.rotateY = -90 * q;
      break;
    case 'wipe':
    case 'curtain':
      // Recouverte petit à petit par la suivante : elle reste en place.
      look.opacity = q >= 1 ? 0 : 1;
      break;
  }
  return look;
}
