import { useState } from 'react';

import type { EarthFrame } from '@/earth/protocol';
import { useSteady } from '@/features/common/useSteady';

import { holdFrame } from './frames';

/**
 * Ce qu'une carte cadre. Le même cadrage redemandé (une copie neuve des mêmes points) ne bouge rien ; et tant que la carte
 * montre la même chose (`about`), une liste qui se complète ne la reprend pas à la personne qui l'a menée ailleurs (`moved`).
 */
export function useHeldFrame(wanted: EarthFrame | undefined, about?: string) {
  const asked = useSteady(wanted);
  const [moved, setMoved] = useState(false);
  const [held, setHeld] = useState({ frame: asked, asked, about });
  const next = holdFrame(held, asked, about, moved);
  if (next !== held) {
    setHeld(next);
    if (next.frame !== held.frame) setMoved(false);
  }
  return {
    /** Ce que la carte doit cadrer maintenant. */
    frame: next.frame,
    /** Le cadrage le plus complet : celui du bouton « Recentrer ». */
    latest: asked,
    /** Vrai si la personne a mené la carte ailleurs que sur le dernier cadrage. */
    moved,
    setMoved,
  };
}
