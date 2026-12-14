/**
 * Plan du verso d'une carte postale : où se trouvent le message, la signature, le timbre, le
 * cachet, l'étiquette « PAR AVION » et l'adresse, en fraction de la carte, pour chaque format.
 */
import { POSTCARD_RATIO, type PostcardOrientation } from './postcards';

export interface ZoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BackZoneId = 'message' | 'signature' | 'stamp' | 'postmark' | 'airmail' | 'address';

export interface BackZones {
  /** Message, formule et signature en texte. */
  message: ZoneRect;
  /** Signature dessinée au doigt. */
  signature: ZoneRect;
  stamp: ZoneRect;
  /** Cachet de la poste (cercle + lignes ondulées). */
  postmark: ZoneRect;
  airmail: ZoneRect;
  /** Nom et adresse du destinataire : 5 lignes. */
  address: ZoneRect;
  /** Trait de séparation (du point 1 au point 2). */
  divider: { x1: number; y1: number; x2: number; y2: number };
}

/** Nombre de lignes de la zone d'adresse : le nom + 4 lignes. */
export const ADDRESS_ROWS = 5;

/** Taille du timbre et du cachet, en unités (1 = petit côté de la carte). */
const STAMP_W = 0.215;
const STAMP_H = 0.265;
const POSTMARK_W = 0.42;
const POSTMARK_H = 0.25;

export function backZones(orientation: PostcardOrientation): BackZones {
  if (orientation === 'landscape') {
    const a = POSTCARD_RATIO; // largeur en unités ; la hauteur vaut 1
    const stampW = STAMP_W / a;
    return {
      message: { x: 0.05, y: 0.09, w: 0.46, h: 0.6 },
      signature: { x: 0.2, y: 0.7, w: 0.31, h: 0.22 },
      stamp: { x: 0.95 - stampW, y: 0.075, w: stampW, h: STAMP_H },
      postmark: { x: 0.95 - stampW - (POSTMARK_W / a) * 0.72, y: 0.09, w: POSTMARK_W / a, h: POSTMARK_H },
      airmail: { x: 0.585, y: 0.345, w: 0.2 / a, h: 0.062 },
      address: { x: 0.585, y: 0.44, w: 0.365, h: 0.48 },
      divider: { x1: 0.545, y1: 0.08, x2: 0.545, y2: 0.92 },
    };
  }
  const b = POSTCARD_RATIO; // hauteur en unités ; la largeur vaut 1
  const stampH = STAMP_H / b;
  return {
    stamp: { x: 0.94 - STAMP_W, y: 0.04, w: STAMP_W, h: stampH },
    postmark: { x: 0.94 - STAMP_W - POSTMARK_W * 0.72, y: 0.05, w: POSTMARK_W, h: POSTMARK_H / b },
    airmail: { x: 0.07, y: 0.05, w: 0.2, h: 0.062 / b },
    address: { x: 0.08, y: 0.25, w: 0.84, h: 0.21 },
    divider: { x1: 0.07, y1: 0.49, x2: 0.93, y2: 0.49 },
    message: { x: 0.08, y: 0.52, w: 0.84, h: 0.31 },
    signature: { x: 0.44, y: 0.835, w: 0.48, h: 0.125 },
  };
}

/** Zone du verso touchée en (`x`, `y`) (fractions de la carte), ou `null` si le point est ailleurs. */
export function backZoneAt(orientation: PostcardOrientation, x: number, y: number): BackZoneId | null {
  const zones = backZones(orientation);
  const inside = (rect: ZoneRect) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  // Du plus petit au plus grand : le timbre passe avant le cachet qui le chevauche.
  const order: BackZoneId[] = ['stamp', 'airmail', 'postmark', 'signature', 'address', 'message'];
  return order.find((id) => inside(zones[id])) ?? null;
}
