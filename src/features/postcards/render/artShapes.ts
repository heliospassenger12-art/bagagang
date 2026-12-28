/**
 * Dessins des autocollants et des timbres, décrits comme de simples listes de formes SVG.
 *
 * Chaque forme a un chemin (`d`) et une NUANCE plutôt qu'une couleur : `main` est la couleur choisie
 * par l'utilisateur, `dark` et `light` en sont dérivées. Un dessin se recolore donc d'un geste.
 */
import { ART_COLORS } from '@/domain/postcardPalette';
import { circlePath, roundRectPath, starPath } from '@/domain/postcardShapes';
import type { PictureStickerId } from '@/domain/postcardPictures';
import type { PostcardStampId, PostcardStickerId } from '@/domain/postcards';

export type ArtShade = 'main' | 'dark' | 'light' | 'white' | 'ink';

export interface ArtShape {
  d: string;
  /** Nuance ou couleur fixe (`#RRGGBB`) ; `null` : pas de remplissage. */
  fill?: ArtShade | string | null;
  stroke?: ArtShade | string;
  width?: number;
  opacity?: number;
  dash?: number[];
}

export interface ArtSpec {
  /** Largeur et hauteur de la zone de dessin. */
  box: [number, number];
  /** Liseré blanc autour du dessin, comme un vrai autocollant. */
  halo: boolean;
  shapes: ArtShape[];
}

function line(d: string, stroke: ArtShade | string, width: number, extra: Partial<ArtShape> = {}): ArtShape {
  return { d, fill: null, stroke, width, ...extra };
}

/** Rayons du soleil : huit traits autour du centre. */
function sunRays(): string {
  let d = '';
  for (let index = 0; index < 8; index += 1) {
    const angle = (Math.PI * index) / 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const round = (value: number) => Math.round(value * 100) / 100;
    d += `M ${round(50 + cos * 32)} ${round(50 + sin * 32)} L ${round(50 + cos * 44)} ${round(50 + sin * 44)} `;
  }
  return d.trim();
}

const HEART = 'M50 88 C20 66 8 48 8 32 C8 18 19 8 31 8 C39 8 46 12 50 20 C54 12 61 8 69 8 C81 8 92 18 92 32 C92 48 80 66 50 88 Z';

export const STICKER_ART: Record<Exclude<PostcardStickerId, PictureStickerId>, ArtSpec> = {
  plane: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: 'M6 44 L94 8 L44 58 Z', fill: 'main' },
      { d: 'M44 58 L94 8 L68 92 Z', fill: 'dark' },
      { d: 'M44 58 L49 84 L58 70 Z', fill: 'dark', opacity: 0.75 },
    ],
  },
  compass: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: circlePath(50, 50, 44), fill: 'main' },
      { d: circlePath(50, 50, 34), fill: 'white' },
      line('M50 9 V14 M50 86 V91 M9 50 H14 M86 50 H91', 'white', 3),
      { d: 'M50 21 L59 50 L41 50 Z', fill: 'main' },
      { d: 'M50 79 L59 50 L41 50 Z', fill: 'ink' },
      { d: circlePath(50, 50, 4.5), fill: 'white' },
    ],
  },
  sun: {
    box: [100, 100],
    halo: true,
    shapes: [
      line(sunRays(), 'main', 8),
      { d: circlePath(50, 50, 23), fill: 'main' },
      line('M38 45 A14 14 0 0 1 49 36', 'light', 4),
    ],
  },
  palm: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: 'M28 94 Q50 82 76 94 Z', fill: 'light' },
      { d: 'M46 92 C46 74 50 58 58 42 L64 44 C57 60 55 76 56 92 Z', fill: ART_COLORS.trunk },
      { d: 'M60 42 C70 50 74 62 70 76 C68 62 64 52 60 42 Z', fill: 'dark' },
      { d: 'M60 42 C44 30 24 34 12 50 C28 44 44 44 60 42 Z', fill: 'main' },
      { d: 'M60 42 C50 24 34 14 18 18 C34 22 48 32 60 42 Z', fill: 'main' },
      { d: 'M60 42 C62 24 76 12 92 14 C78 20 68 30 60 42 Z', fill: 'main' },
      { d: 'M60 42 C76 34 92 42 96 58 C86 48 74 44 60 42 Z', fill: 'main' },
      { d: circlePath(57, 46, 4), fill: ART_COLORS.trunk },
    ],
  },
  heart: {
    box: [100, 100],
    halo: true,
    shapes: [{ d: HEART, fill: 'main' }, line('M24 32 C24 23 30 18 37 18', 'light', 5)],
  },
  star: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: starPath(50, 53, 45, 19), fill: 'main' },
      { d: starPath(50, 53, 22, 9.5), fill: 'light', opacity: 0.55 },
    ],
  },
  camera: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: roundRectPath(34, 15, 32, 20, 5), fill: 'dark' },
      { d: roundRectPath(8, 28, 84, 58, 11), fill: 'main' },
      { d: circlePath(50, 57, 21), fill: 'white' },
      { d: circlePath(50, 57, 14), fill: 'dark' },
      { d: circlePath(45, 52, 4), fill: 'light' },
      { d: circlePath(79, 40, 4), fill: 'white' },
    ],
  },
  suitcase: {
    box: [100, 100],
    halo: true,
    shapes: [
      line('M36 30 V22 a7 7 0 0 1 7 -7 h14 a7 7 0 0 1 7 7 V30', 'dark', 7),
      { d: roundRectPath(10, 30, 80, 58, 11), fill: 'main' },
      { d: 'M24 30 h9 v58 h-9 Z M67 30 h9 v58 h-9 Z', fill: 'dark' },
      { d: starPath(50, 59, 10, 4.5), fill: 'white' },
    ],
  },
  mountain: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: circlePath(76, 26, 10), fill: 'light' },
      { d: 'M40 90 L72 40 L98 90 Z', fill: 'dark' },
      { d: 'M2 90 L36 24 L70 90 Z', fill: 'main' },
      { d: 'M36 24 L24 47 L31 43 L36 50 L42 43 L48 47 Z', fill: 'white' },
    ],
  },
  wave: {
    box: [100, 100],
    halo: true,
    shapes: [
      {
        d: 'M4 72 C12 44 34 26 56 30 C74 33 82 48 76 58 C72 66 62 66 58 60 C66 58 68 50 62 46 C52 40 38 48 36 60 C34 74 48 84 64 84 C78 84 90 78 96 68 L96 92 L4 92 Z',
        fill: 'main',
      },
      line('M57 30 C65 25 76 27 82 35', 'light', 5),
      { d: `${circlePath(87, 45, 3)} ${circlePath(80, 21, 2.5)}`, fill: 'light' },
    ],
  },
  anchor: {
    box: [100, 100],
    halo: true,
    shapes: [
      line(circlePath(50, 18, 9), 'main', 7),
      line('M50 27 V86 M33 42 H67 M16 58 C18 78 34 88 50 88 C66 88 82 78 84 58', 'main', 8),
      { d: 'M7 63 L16 50 L26 63 Z M74 63 L84 50 L93 63 Z', fill: 'main' },
    ],
  },
  pin: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: 'M50 94 C30 64 18 50 18 36 a32 32 0 0 1 64 0 C82 50 70 64 50 94 Z', fill: 'main' },
      { d: circlePath(50, 36, 12), fill: 'white' },
    ],
  },
  arrow: {
    box: [100, 100],
    halo: true,
    shapes: [line('M12 74 C28 36 56 26 84 36 M64 20 L86 37 L62 52', 'main', 10)],
  },
  banner: {
    box: [340, 100],
    halo: true,
    shapes: [
      { d: 'M8 28 H60 V88 H8 L24 58 Z M332 28 H280 V88 H332 L316 58 Z', fill: 'dark' },
      { d: 'M40 76 H60 V88 Z M300 76 H280 V88 Z', fill: 'ink', opacity: 0.45 },
      { d: 'M40 14 H300 V76 H40 Z', fill: 'main' },
      line('M50 21 H290 M50 69 H290', 'light', 1.6, { dash: [5, 4], opacity: 0.9 }),
    ],
  },
  seal: {
    box: [100, 100],
    halo: false,
    shapes: [
      line(circlePath(50, 50, 46), 'main', 3.6),
      line(circlePath(50, 50, 39.5), 'main', 1.3),
      line('M21 33 H79 M21 72 H79', 'main', 1.3),
      { d: `${starPath(50, 22.5, 6, 2.6)} ${starPath(50, 82, 5, 2.2)}`, fill: 'main' },
    ],
  },
  ribbon: {
    box: [300, 100],
    halo: true,
    shapes: [
      { d: 'M2 22 H298 L280 50 L298 78 H2 L20 50 Z', fill: 'main' },
      line('M34 30 H266 M34 70 H266', 'light', 1.6, { dash: [5, 4], opacity: 0.9 }),
    ],
  },
  globe: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: circlePath(50, 50, 44), fill: 'main' },
      line('M50 6 C28 20 28 80 50 94 C72 80 72 20 50 6 Z M50 6 V94 M6 50 H94 M13 28 Q50 38 87 28 M13 72 Q50 62 87 72', 'white', 3),
    ],
  },
  sailboat: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: 'M54 10 L88 64 H54 Z', fill: 'main' },
      { d: 'M46 22 L16 64 H46 Z', fill: 'light' },
      line('M50 8 V70', 'ink', 4),
      { d: 'M10 70 H90 L78 88 H22 Z', fill: 'dark' },
    ],
  },
  sunglasses: {
    box: [100, 100],
    halo: true,
    shapes: [
      line('M44 46 Q50 39 56 46 M8 44 L2 36 M92 44 L98 36', 'main', 6),
      { d: `${roundRectPath(6, 38, 38, 28, 13)} ${roundRectPath(56, 38, 38, 28, 13)}`, fill: 'main' },
      line('M15 49 L23 44 M65 49 L73 44', 'light', 3),
    ],
  },
  icecream: {
    box: [100, 100],
    halo: true,
    shapes: [
      { d: 'M30 50 L50 95 L70 50 Z', fill: ART_COLORS.cone },
      line('M40 52 L54 84 M51 52 L60 72 M60 52 L46 84 M49 52 L40 72', ART_COLORS.coneDark, 1.6),
      { d: circlePath(50, 36, 25), fill: 'main' },
      { d: 'M26 43 C26 57 37 59 39 50 C42 59 52 59 54 50 C58 59 71 58 74 43 Z', fill: 'main' },
      line('M35 27 C39 21 45 18 52 18', 'light', 4),
      { d: circlePath(62, 12, 6), fill: ART_COLORS.cherry },
    ],
  },
  bubble: {
    box: [150, 100],
    halo: true,
    shapes: [
      {
        d: 'M22 6 H128 a18 18 0 0 1 18 18 v28 a18 18 0 0 1 -18 18 H66 L38 94 L44 70 H22 a18 18 0 0 1 -18 -18 V24 a18 18 0 0 1 18 -18 Z',
        fill: 'main',
        stroke: 'ink',
        width: 3,
      },
    ],
  },
};

/** Zone de dessin d'un timbre : 100 × 125, l'image occupe le rectangle (10, 10) – (90, 94). */
export const STAMP_BOX = { width: 100, height: 125, picture: { x: 10, y: 10, w: 80, h: 84 } } as const;

const SEA = 'q10 -6 20 0 t20 0 t20 0 t20 0 V94 H10 Z';
const MINI_HEART = 'c-3 -2.4 -4.6 -4 -4.6 -6 a2.6 2.6 0 0 1 4.6 -1.6 a2.6 2.6 0 0 1 4.6 1.6 c0 2 -1.6 3.6 -4.6 6 Z';

/** Scènes des timbres, dessinées dans la zone d'image. */
export const STAMP_ART: Record<PostcardStampId, ArtShape[]> = {
  lighthouse: [
    { d: 'M57 34 L88 24 V44 Z M45 34 L14 24 V44 Z', fill: 'white', opacity: 0.7 },
    { d: 'M43 82 L46 38 H56 L59 82 Z', fill: 'white' },
    { d: 'M45.4 46 H56.6 L57.2 55 H44.8 Z M44.3 63 H57.7 L58.3 72 H43.7 Z', fill: 'main' },
    { d: roundRectPath(45, 30, 12, 8, 1), fill: 'dark' },
    { d: 'M43 30 L51 22 L59 30 Z', fill: 'main' },
    { d: 'M32 84 Q51 72 70 84 V88 H32 Z', fill: 'dark' },
    { d: `M10 84 ${SEA}`, fill: 'main' },
  ],
  sunset: [
    line('M50 30 V36 M27 40 L31 44 M73 40 L69 44 M17 62 H23 M83 62 H77', 'main', 3),
    { d: circlePath(50, 62, 20), fill: 'main' },
    { d: 'M10 64 H90 V94 H10 Z', fill: 'dark' },
    line('M38 72 H62 M32 80 H68 M42 88 H58', 'white', 2.4, { opacity: 0.8 }),
  ],
  mountain: [
    { d: circlePath(72, 28, 8), fill: 'white' },
    { d: 'M40 94 L66 44 L90 86 V94 Z', fill: 'dark' },
    { d: 'M10 94 V88 L38 34 L70 94 Z', fill: 'main' },
    { d: 'M38 34 L28 53 L34 50 L38 56 L43 50 L48 53 Z', fill: 'white' },
  ],
  palm: [
    { d: circlePath(70, 32, 10), fill: 'white' },
    { d: 'M10 76 H90 V94 H10 Z', fill: 'main' },
    { d: 'M24 80 Q50 62 76 80 Z', fill: 'white' },
    line('M48 76 C48 62 50 52 55 42', 'dark', 4),
    {
      d: 'M55 42 C45 34 33 36 27 46 C37 42 46 42 55 42 Z M55 42 C50 30 40 24 30 27 C40 30 48 35 55 42 Z M55 42 C57 30 66 23 76 25 C68 29 61 35 55 42 Z M55 42 C65 37 76 42 79 52 C72 46 64 43 55 42 Z',
      fill: 'dark',
    },
  ],
  plane: [
    { d: 'M18 80 a8 8 0 0 1 8 -8 a10 10 0 0 1 19 -2 a8 8 0 0 1 3 16 H22 a6 6 0 0 1 -4 -6 Z', fill: 'white' },
    line('M16 58 C30 62 44 56 54 46', 'main', 2, { dash: [4, 4] }),
    { d: 'M40 46 L86 20 L58 54 Z', fill: 'main' },
    { d: 'M58 54 L86 20 L68 68 Z', fill: 'dark' },
  ],
  sailboat: [
    { d: circlePath(72, 28, 8), fill: 'white' },
    { d: 'M52 24 L74 66 H52 Z', fill: 'white' },
    { d: 'M48 32 L30 66 H48 Z', fill: 'main' },
    line('M50 22 V70', 'dark', 2),
    { d: 'M26 70 H76 L68 80 H32 Z', fill: 'dark' },
    { d: `M10 84 ${SEA}`, fill: 'main' },
  ],
  monument: [
    { d: 'M24 44 L50 26 L76 44 Z', fill: 'main' },
    { d: 'M24 44 H76 V50 H24 Z M20 78 H80 V84 H20 Z', fill: 'dark' },
    { d: 'M28 50 h6 v28 h-6 Z M40 50 h6 v28 h-6 Z M54 50 h6 v28 h-6 Z M66 50 h6 v28 h-6 Z M16 84 H84 V90 H16 Z', fill: 'main' },
  ],
  heart: [
    {
      d: 'M50 80 C32 66 24 56 24 45 C24 37 30 31 38 31 C43 31 47 33.5 50 38 C53 33.5 57 31 62 31 C70 31 76 37 76 45 C76 56 68 66 50 80 Z',
      fill: 'main',
    },
    { d: `M24 30 ${MINI_HEART} M78 88 ${MINI_HEART}`, fill: 'dark' },
  ],
  balloon: [
    { d: 'M50 20 C68 20 78 34 78 46 C78 58 66 68 58 74 H42 C34 68 22 58 22 46 C22 34 32 20 50 20 Z', fill: 'main' },
    { d: 'M50 20 C42 30 40 56 46 74 H54 C60 56 58 30 50 20 Z', fill: 'white', opacity: 0.85 },
    line('M43 74 L46 82 M57 74 L54 82', 'dark', 1.4),
    { d: roundRectPath(44, 82, 12, 9, 2), fill: 'dark' },
  ],
};
