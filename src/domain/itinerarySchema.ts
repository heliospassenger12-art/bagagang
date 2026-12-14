/**
 * Plan simplifié (schéma hors ligne de l'itinéraire) : placement des étiquettes « 10:00 Colisée »
 * à côté des pastilles numérotées, et des distances au milieu des traits, sans qu'elles se
 * chevauchent. Logique pure (aucun import React), testée dans itinerarySchema.test.ts.
 */
import { haversineMeters, type GeoPoint, type SchemaBox, type SchemaPoint } from './itinerary';

export interface SchemaRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type LabelSide = 'right' | 'left' | 'below' | 'above' | 'right-up' | 'right-down' | 'left-up' | 'left-down';
const SIDES: readonly LabelSide[] = ['right', 'left', 'below', 'above', 'right-up', 'right-down', 'left-up', 'left-down'];

export interface PlacedLabel extends SchemaRect {
  side: LabelSide;
  /** `true` si l'étiquette ne touche rien (autre étiquette, pastille, zone réservée) et tient dans le cadre. */
  clear: boolean;
}

/** Largeur approximative d'un texte (police système) : assez juste pour éviter les chevauchements. */
export function estimateTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const char of text) {
    if (/[\s.,:;'’|!il1]/.test(char)) units += 0.3;
    else if (/[A-ZMWmw0-9]/.test(char)) units += 0.64;
    else units += 0.54;
  }
  return Math.ceil(units * fontSize);
}

/** Coupe un texte trop long avec « … » (au mot si possible). */
export function shortenLabel(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, Math.max(1, maxChars - 1));
  const space = cut.lastIndexOf(' ');
  return `${(space > maxChars * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

function overlapArea(a: SchemaRect, b: SchemaRect): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

function outside(rect: SchemaRect, box: SchemaBox): number {
  const left = Math.max(0, 2 - rect.x);
  const top = Math.max(0, 2 - rect.y);
  const right = Math.max(0, rect.x + rect.width - (box.width - 2));
  const bottom = Math.max(0, rect.y + rect.height - (box.height - 2));
  return (left + right) * rect.height + (top + bottom) * rect.width;
}

function candidate(anchor: SchemaPoint, size: { width: number; height: number }, radius: number, side: LabelSide): SchemaRect {
  const gap = 4;
  const lift = size.height / 2 + radius * 0.6;
  switch (side) {
    case 'right-up':
      return { x: anchor.x + radius * 0.6, y: anchor.y - lift - size.height / 2, ...size };
    case 'right-down':
      return { x: anchor.x + radius * 0.6, y: anchor.y + lift - size.height / 2, ...size };
    case 'left-up':
      return { x: anchor.x - radius * 0.6 - size.width, y: anchor.y - lift - size.height / 2, ...size };
    case 'left-down':
      return { x: anchor.x - radius * 0.6 - size.width, y: anchor.y + lift - size.height / 2, ...size };
    case 'right':
      return { x: anchor.x + radius + gap, y: anchor.y - size.height / 2, ...size };
    case 'left':
      return { x: anchor.x - radius - gap - size.width, y: anchor.y - size.height / 2, ...size };
    case 'below':
      return { x: anchor.x - size.width / 2, y: anchor.y + radius + gap, ...size };
    default:
      return { x: anchor.x - size.width / 2, y: anchor.y - radius - gap - size.height, ...size };
  }
}

/**
 * Choisit pour chaque étiquette le côté de sa pastille (droite, gauche, dessous, dessus) qui
 * chevauche le moins les autres étiquettes, les pastilles et les bords. `obstacles` : zones
 * réservées (boussole, échelle). Un léger bonus garde la droite quand tout se vaut.
 */
export function placeSchemaLabels(
  anchors: readonly SchemaPoint[],
  sizes: readonly { width: number; height: number }[],
  box: SchemaBox,
  bubbleRadius: number,
  obstacles: readonly SchemaRect[] = [],
): PlacedLabel[] {
  const bubbles: SchemaRect[] = anchors.map((point) => ({
    x: point.x - bubbleRadius,
    y: point.y - bubbleRadius,
    width: bubbleRadius * 2,
    height: bubbleRadius * 2,
  }));
  const placed: PlacedLabel[] = [];
  anchors.forEach((anchor, index) => {
    const size = sizes[index] ?? { width: 0, height: 0 };
    let chosen: PlacedLabel = { ...candidate(anchor, size, bubbleRadius, 'right'), side: 'right', clear: false };
    let chosenPenalty = Infinity;
    let bestScore = Infinity;
    for (let order = 0; order < SIDES.length; order += 1) {
      const side = SIDES[order];
      const rect = candidate(anchor, size, bubbleRadius, side);
      let penalty = outside(rect, box) * 4;
      for (const other of placed) penalty += overlapArea(rect, other) * 3;
      bubbles.forEach((bubble, bubbleIndex) => {
        if (bubbleIndex !== index) penalty += overlapArea(rect, bubble) * 6;
      });
      for (const obstacle of obstacles) penalty += overlapArea(rect, obstacle) * 2;
      const score = penalty + order * 0.5;
      if (score < bestScore) {
        bestScore = score;
        chosenPenalty = penalty;
        chosen = { ...rect, side, clear: false };
      }
    }
    // On ramène l'étiquette dans le cadre si elle déborde encore un peu.
    chosen.x = Math.max(2, Math.min(box.width - 2 - chosen.width, chosen.x));
    chosen.y = Math.max(2, Math.min(box.height - 2 - chosen.height, chosen.y));
    chosen.clear = chosenPenalty === 0;
    placed.push(chosen);
  });
  return placed;
}

/** Vrai si `rect` ne touche aucune des zones données. */
export function isFree(rect: SchemaRect, taken: readonly SchemaRect[]): boolean {
  return taken.every((other) => overlapArea(rect, other) === 0);
}

/** Zone d'une étiquette de distance centrée au milieu d'un trait. */
export function midLabelRect(from: SchemaPoint, to: SchemaPoint, size: { width: number; height: number }): SchemaRect {
  return {
    x: (from.x + to.x) / 2 - size.width / 2,
    y: (from.y + to.y) / 2 - size.height / 2,
    width: size.width,
    height: size.height,
  };
}

// ---------------------------------------------------------------------------
// Cadrage : ne pas écraser la journée à cause d'un vol
// ---------------------------------------------------------------------------

/** Au-delà de cette distance du cœur de la journée, le bout d'un transport sort du cadre. */
export const FAR_METERS = 50_000;

export interface FramedMarker {
  key: string;
  point: GeoPoint;
  /** Vrai pour le départ ou l'arrivée d'un transport (vol, train…). */
  transportEnd: boolean;
}

/**
 * Clés des pastilles à laisser HORS du cadrage. Exemple : un jour qui commence par le vol
 * Paris → Rome puis se passe à Rome. Cadrer Paris obligerait à dessiner 1 100 km : toutes les
 * étapes de Rome seraient collées dans un coin. On cadre donc Rome, et Paris est posé au bord
 * du plan, avec la distance. Seuls les bouts de transport peuvent sortir, et seulement si tout
 * le reste tient dans un rayon de 50 km : un vrai trajet entre deux villes reste dessiné en entier.
 */
export function farSchemaKeys(markers: readonly FramedMarker[]): Set<string> {
  const far = new Set<string>();
  if (markers.length < 3) return far;
  // Cœur de la journée : la pastille la plus proche de toutes les autres.
  let center = markers[0];
  let best = Infinity;
  for (const marker of markers) {
    const total = markers.reduce((sum, other) => sum + haversineMeters(marker.point, other.point), 0);
    if (total < best) {
      best = total;
      center = marker;
    }
  }
  const candidates = markers.filter((marker) => marker.transportEnd && haversineMeters(center.point, marker.point) > FAR_METERS);
  const rest = markers.filter((marker) => !candidates.includes(marker));
  if (candidates.length === 0 || rest.length < 2) return far;
  if (rest.some((marker) => haversineMeters(center.point, marker.point) > FAR_METERS)) return far;
  for (const marker of candidates) far.add(marker.key);
  return far;
}

/**
 * Ramène au bord du dessin (marge comprise) un point qui en sort. Chaque coordonnée est bornée
 * séparément : Paris, loin au nord-ouest de Rome, se retrouve dans le coin haut gauche, bien à
 * l'écart des étapes de Rome, du bon côté.
 */
export function clampToSchemaBox(point: SchemaPoint, box: SchemaBox): SchemaPoint {
  return {
    x: Math.min(box.width - box.padding, Math.max(box.padding, point.x)),
    y: Math.min(box.height - box.padding, Math.max(box.padding, point.y)),
  };
}
