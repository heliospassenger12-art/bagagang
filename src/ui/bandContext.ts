import { createContext } from 'react';

/** Ce que `Screen` a déjà réservé autour de son en-tête : le bandeau en couleur s'étend jusqu'aux bords. */
export const HeaderEdges = createContext<{ top: number; side: number }>({ top: 0, side: 0 });

/** Vrai pour ce qui est posé sur un bandeau en couleur : les boutons deviennent des ronds blancs, toujours lisibles. */
export const OnBand = createContext(false);
