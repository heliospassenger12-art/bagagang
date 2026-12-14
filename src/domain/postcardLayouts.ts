/**
 * Mises en page de photos du recto d'une carte postale.
 *
 * Chaque mise en page donne la place de ses emplacements en FRACTION de la carte (0 à 1), pour le
 * format paysage et pour le format portrait. Elles sont calculées en « unités » (1 = petit côté de
 * la carte) pour que les marges aient la même épaisseur dans les deux sens et qu'un rond reste rond.
 */
import {
  POSTCARD_LIMITS,
  POSTCARD_RATIO,
  clampNumber,
  type PostcardLayoutId,
  type PostcardOrientation,
  type PostcardPhoto,
} from './postcards';

export interface LayoutSlot {
  /** Coin haut-gauche et taille, en fraction de la carte. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Inclinaison en degrés (polaroïds, photos superposées). */
  rotation: number;
  shape: 'rect' | 'circle';
}

/** Bande de pellicule dessinée sous les photos (mise en page « pellicule »). */
export interface LayoutBand {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Sens de défilement de la pellicule. */
  direction: 'horizontal' | 'vertical';
}

export interface LayoutGeometry {
  slots: LayoutSlot[];
  band: LayoutBand | null;
}

/** Marge extérieure et espace entre deux photos, en unités. */
const MARGIN = 0.05;
const GAP = 0.025;

interface UnitRect {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  shape?: 'rect' | 'circle';
}

interface UnitGeometry {
  slots: UnitRect[];
  band?: UnitRect & { direction: 'horizontal' | 'vertical' };
}

/** Grille régulière de `columns` × `rows` cases dans une zone donnée. */
function gridCells(area: UnitRect, columns: number, rows: number): UnitRect[] {
  const w = (area.w - GAP * (columns - 1)) / columns;
  const h = (area.h - GAP * (rows - 1)) / rows;
  const cells: UnitRect[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      cells.push({ x: area.x + column * (w + GAP), y: area.y + row * (h + GAP), w, h });
    }
  }
  return cells;
}

/** Zone utile de la carte, marges retirées. */
function inner(a: number, b: number, margin = MARGIN): UnitRect {
  return { x: margin, y: margin, w: a - margin * 2, h: b - margin * 2 };
}

/**
 * Coupe une zone en deux dans le sens de la longueur de la carte : la première part reçoit
 * `share` de la place (paysage : gauche / droite ; portrait : haut / bas).
 */
function splitLong(area: UnitRect, landscape: boolean, share: number): [UnitRect, UnitRect] {
  if (landscape) {
    const w = (area.w - GAP) * share;
    return [
      { x: area.x, y: area.y, w, h: area.h },
      { x: area.x + w + GAP, y: area.y, w: area.w - GAP - w, h: area.h },
    ];
  }
  const h = (area.h - GAP) * share;
  return [
    { x: area.x, y: area.y, w: area.w, h },
    { x: area.x, y: area.y + h + GAP, w: area.w, h: area.h - GAP - h },
  ];
}

type Builder = (a: number, b: number, landscape: boolean) => UnitGeometry;

const BUILDERS: Record<PostcardLayoutId, Builder> = {
  // Une photo plein cadre.
  full: (a, b) => ({ slots: [{ x: 0, y: 0, w: a, h: b }] }),

  // Une photo avec une marge tout autour.
  framed: (a, b) => ({ slots: [inner(a, b, 0.07)] }),

  // Deux photos côte à côte.
  duo: (a, b, landscape) => ({ slots: splitLong(inner(a, b), landscape, 0.5) }),

  // Deux photos superposées : une grande, une plus petite posée dessus, légèrement inclinée.
  stack: (a, b, landscape) =>
    landscape
      ? {
          slots: [
            { x: MARGIN, y: MARGIN, w: a * 0.62, h: b * 0.74 },
            { x: a - MARGIN - a * 0.42, y: b - MARGIN - b * 0.52, w: a * 0.42, h: b * 0.52, rotation: 5 },
          ],
        }
      : {
          slots: [
            { x: MARGIN, y: MARGIN, w: a * 0.78, h: b * 0.56 },
            { x: a - MARGIN - a * 0.58, y: b - MARGIN - b * 0.38, w: a * 0.58, h: b * 0.38, rotation: -4 },
          ],
        },

  // Une grande photo et deux petites.
  trio: (a, b, landscape) => {
    const [big, rest] = splitLong(inner(a, b), landscape, 0.62);
    return { slots: [big, ...(landscape ? gridCells(rest, 1, 2) : gridCells(rest, 2, 1))] };
  },

  // Quatre photos en grille.
  grid: (a, b) => ({ slots: gridCells(inner(a, b), 2, 2) }),

  // Six photos en grille.
  six: (a, b, landscape) => ({ slots: landscape ? gridCells(inner(a, b), 3, 2) : gridCells(inner(a, b), 2, 3) }),

  // Mosaïque : une grande photo et quatre petites.
  mosaic: (a, b, landscape) => {
    const [big, rest] = splitLong(inner(a, b), landscape, 0.5);
    return { slots: [big, ...gridCells(rest, 2, 2)] };
  },

  // Bandeau : la photo en haut, la place du titre en dessous.
  banner: (a, b, landscape) => ({ slots: [{ x: 0, y: 0, w: a, h: b * (landscape ? 0.7 : 0.72) }] }),

  // Trois polaroïds inclinés qui se chevauchent.
  polaroids: (a, b, landscape) =>
    landscape
      ? {
          slots: [
            { x: a * 0.2 - 0.2, y: 0.48 * b - 0.26, w: 0.4, h: 0.52, rotation: -7 },
            { x: a * 0.5 - 0.2, y: 0.52 * b - 0.26, w: 0.4, h: 0.52, rotation: 3 },
            { x: a * 0.8 - 0.2, y: 0.47 * b - 0.26, w: 0.4, h: 0.52, rotation: 6 },
          ],
        }
      : {
          slots: [
            { x: 0.33 * a - 0.25, y: b * 0.23 - 0.27, w: 0.5, h: 0.54, rotation: -6 },
            { x: 0.66 * a - 0.25, y: b * 0.5 - 0.27, w: 0.5, h: 0.54, rotation: 5 },
            { x: 0.35 * a - 0.25, y: b * 0.77 - 0.27, w: 0.5, h: 0.54, rotation: -3 },
          ],
        },

  // Une photo ronde au centre.
  circle: (a, b) => {
    const diameter = 0.74;
    return { slots: [{ x: (a - diameter) / 2, y: (b - diameter) / 2, w: diameter, h: diameter, shape: 'circle' }] };
  },

  // Pellicule : trois vues dans une bande noire perforée.
  film: (a, b, landscape) => {
    const gap = 0.035;
    const holes = 0.11;
    if (landscape) {
      const band = { x: 0, y: 0.18 * b, w: a, h: 0.64 * b };
      const w = (a - gap * 4) / 3;
      return {
        slots: [0, 1, 2].map((index) => ({ x: gap + index * (w + gap), y: band.y + holes, w, h: band.h - holes * 2 })),
        band: { ...band, direction: 'horizontal' },
      };
    }
    const band = { x: 0.16 * a, y: 0, w: 0.68 * a, h: b };
    const h = (b - gap * 4) / 3;
    return {
      slots: [0, 1, 2].map((index) => ({ x: band.x + holes, y: gap + index * (h + gap), w: band.w - holes * 2, h })),
      band: { ...band, direction: 'vertical' },
    };
  },

  // Trois bandes.
  strips: (a, b, landscape) => ({ slots: landscape ? gridCells(inner(a, b), 3, 1) : gridCells(inner(a, b), 1, 3) }),
};

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** Emplacements (et décor éventuel) d'une mise en page, en fraction de la carte. */
export function layoutGeometry(layout: PostcardLayoutId, orientation: PostcardOrientation): LayoutGeometry {
  const landscape = orientation === 'landscape';
  const a = landscape ? POSTCARD_RATIO : 1;
  const b = landscape ? 1 : POSTCARD_RATIO;
  const built = (BUILDERS[layout] ?? BUILDERS.full)(a, b, landscape);
  const toFraction = (rect: UnitRect) => ({
    x: round4(rect.x / a),
    y: round4(rect.y / b),
    w: round4(rect.w / a),
    h: round4(rect.h / b),
  });
  return {
    slots: built.slots.slice(0, POSTCARD_LIMITS.photoSlots).map((rect) => ({
      ...toFraction(rect),
      rotation: rect.rotation ?? 0,
      shape: rect.shape ?? 'rect',
    })),
    band: built.band ? { ...toFraction(built.band), direction: built.band.direction } : null,
  };
}

export function layoutSlots(layout: PostcardLayoutId, orientation: PostcardOrientation): LayoutSlot[] {
  return layoutGeometry(layout, orientation).slots;
}

/** Nombre de photos d'une mise en page (le même en paysage et en portrait). */
export function layoutSlotCount(layout: PostcardLayoutId): number {
  return layoutSlots(layout, 'landscape').length;
}

// ---------------------------------------------------------------------------
// Recadrage d'une photo dans son emplacement
// ---------------------------------------------------------------------------

export interface PhotoCrop {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface PhotoPlacement {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Place et taille de l'image dans son emplacement (mêmes unités que `slotWidth` / `slotHeight`).
 * Au zoom 1 la photo remplit tout juste l'emplacement (comme « cover ») ; `offsetX` / `offsetY`
 * (de -1 à 1) la déplacent dans ce qui dépasse. Une photo de taille inconnue remplit l'emplacement.
 */
export function photoPlacement(
  slotWidth: number,
  slotHeight: number,
  photo: Pick<PostcardPhoto, 'width' | 'height'> | null,
  crop: PhotoCrop,
): PhotoPlacement {
  if (!(slotWidth > 0) || !(slotHeight > 0)) return { left: 0, top: 0, width: 0, height: 0 };
  const ratio = photo && photo.width > 0 && photo.height > 0 ? photo.width / photo.height : slotWidth / slotHeight;
  let width = slotWidth;
  let height = slotWidth / ratio;
  if (height < slotHeight) {
    height = slotHeight;
    width = slotHeight * ratio;
  }
  const zoom = clampNumber(crop.zoom, POSTCARD_LIMITS.zoomMin, POSTCARD_LIMITS.zoomMax, 1);
  width *= zoom;
  height *= zoom;
  const offsetX = clampNumber(crop.offsetX, -1, 1, 0);
  const offsetY = clampNumber(crop.offsetY, -1, 1, 0);
  return {
    left: (slotWidth - width) / 2 + (offsetX * (width - slotWidth)) / 2,
    top: (slotHeight - height) / 2 + (offsetY * (height - slotHeight)) / 2,
    width,
    height,
  };
}

/**
 * Nouveau recadrage après avoir fait glisser la photo de (`dx`, `dy`) dans son emplacement
 * (mêmes unités que la taille de l'emplacement). Sans effet dans un sens où rien ne dépasse.
 */
export function cropAfterPan(
  slotWidth: number,
  slotHeight: number,
  photo: Pick<PostcardPhoto, 'width' | 'height'> | null,
  crop: PhotoCrop,
  dx: number,
  dy: number,
): PhotoCrop {
  const placed = photoPlacement(slotWidth, slotHeight, photo, crop);
  const spareX = (placed.width - slotWidth) / 2;
  const spareY = (placed.height - slotHeight) / 2;
  return {
    zoom: crop.zoom,
    offsetX: spareX > 0.5 ? clampNumber(crop.offsetX + dx / spareX, -1, 1, 0) : crop.offsetX,
    offsetY: spareY > 0.5 ? clampNumber(crop.offsetY + dy / spareY, -1, 1, 0) : crop.offsetY,
  };
}

/** Nouveau recadrage après un pincement (`factor` > 1 agrandit). */
export function cropAfterZoom(crop: PhotoCrop, factor: number): PhotoCrop {
  const safe = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return { ...crop, zoom: clampNumber(crop.zoom * safe, POSTCARD_LIMITS.zoomMin, POSTCARD_LIMITS.zoomMax, 1) };
}
