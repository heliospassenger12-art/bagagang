import { create } from 'zustand';

import type { StartWay } from './startPaths';

export interface VeilRequest {
  way: StartWay;
  /** Place de la scène touchée, dans la fenêtre. */
  from: { x: number; y: number; width: number; height: number };
  /** Ouvre l'écran suivant : appelé quand le voile couvre tout. */
  onCovered: () => void;
}

/** Voile du premier choix : la scène touchée grandit jusqu'à l'écran suivant. Posé à la racine, il survit au changement d'écran. */
export const useStartVeil = create<{ request: VeilRequest | null }>(() => ({ request: null }));

export function openStartVeil(request: VeilRequest): void {
  useStartVeil.setState({ request });
}

export function closeStartVeil(): void {
  useStartVeil.setState({ request: null });
}
