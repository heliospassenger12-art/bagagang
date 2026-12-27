import type { StyleProp, ViewStyle } from 'react-native';

import type { CinemaOptions } from '@/earth/cinema/protocol';

export interface CinemaHandle {
  /** Tourner sans le doigt : degrés, puis distance (plus petit que 1 : plus près). */
  turn: (by: number, closer?: number) => void;
}

export interface CinemaViewProps {
  options: CinemaOptions;
  /** La première image est là (redit après un changement de véhicule). */
  onReady: () => void;
  /** Cet appareil ne sait pas la dessiner, ou le réseau manque. */
  onFailed: () => void;
  /** Un doigt a bougé la vue. */
  onTouched: () => void;
  style?: StyleProp<ViewStyle>;
}

const PARTS = ['scene', 'calm', 'paused', 'bottom', 'name'] as const satisfies readonly (keyof CinemaOptions)[];

/** Ce qui a changé depuis le dernier envoi ; `null` : rien. */
export function cinemaChange(before: CinemaOptions, now: CinemaOptions): Partial<CinemaOptions> | null {
  const changed = PARTS.filter((part) => JSON.stringify(before[part]) !== JSON.stringify(now[part]));
  return changed.length === 0 ? null : Object.fromEntries(changed.map((part) => [part, now[part]]));
}
