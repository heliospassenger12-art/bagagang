/**
 * Modèles de cartes postales : des thèmes complets (mise en page, polices, palette, cadre,
 * autocollants, style du verso) appliqués en un geste, et le tirage « Surprends-moi ».
 *
 * Les modèles sont pré-remplis avec le voyage (destination, dates, prénom) grâce au
 * `TemplateContext` fourni par l'écran : ce fichier ne contient aucun texte en dur.
 */
import { layoutSlotCount } from './postcardLayouts';
import { PATTERN_DEFAULTS, POSTCARD_GRADIENTS } from './postcardPalette';
import {
  POSTCARD_DESIGN_VERSION,
  POSTCARD_LAYOUT_IDS,
  createBlankDesign,
  defaultStickerLayer,
  defaultTextLayer,
  normalizeDesign,
  type PostcardBackPaperId,
  type PostcardBackground,
  type PostcardDesign,
  type PostcardFilterId,
  type PostcardFontId,
  type PostcardFrameId,
  type PostcardLayer,
  type PostcardLayoutId,
  type PostcardOrientation,
  type PostcardStampId,
  type PostcardStickerLayer,
  type PostcardTextLayer,
} from './postcards';
import { fitTemplateTitle, spreadTexts } from './postcardTexts';
import { isRoadTrip, routeSummary } from './roadTrip';

/** Ce que l'on sait du voyage pour pré-remplir une carte. Tous les textes viennent de l'écran (traductions). */
export interface TemplateContext {
  /** « Rome » */
  destination: string;
  /** « mai 2027 » */
  dateLabel: string;
  /** Date du cachet de la poste : « 12.05.2027 » */
  dayLabel: string;
  /** Prénom de la personne qui écrit. */
  name: string;
  /** « Bons baisers de » */
  lead: string;
  /** « Bons baisers de Rome » */
  greeting: string;
  /** Formule de fin : « Je vous embrasse, » */
  closing: string;
  /** Valeur du timbre : « Lettre verte » */
  stampValue: string;
}

export const POSTCARD_TEMPLATE_IDS = [
  'gang',
  'dolce',
  'roadtrip',
  'snow',
  'sunset',
  'worldtour',
  'comic',
  'dream',
  'vintage',
  'polaroid',
  'minimal',
  'pop',
  'journal',
  'night',
  'seaside',
  'retro',
  'mosaic',
  'cinema',
] as const;
export type PostcardTemplateId = (typeof POSTCARD_TEMPLATE_IDS)[number];

export function isTemplateId(value: unknown): value is PostcardTemplateId {
  return typeof value === 'string' && (POSTCARD_TEMPLATE_IDS as readonly string[]).includes(value);
}

type Place = { x: number; y: number; rotation?: number; size?: number; width?: number };
type TextSpec = Partial<Omit<PostcardTextLayer, 'id' | 'kind'>> & { kind: 'text'; text: string; portrait?: Place };
type StickerSpec = Partial<Omit<PostcardStickerLayer, 'id' | 'kind'>> & { kind: 'sticker'; portrait?: Place };
type LayerSpec = TextSpec | StickerSpec;

interface TemplateSpec {
  layout: PostcardLayoutId;
  frame: PostcardFrameId;
  frameColor: string;
  background: PostcardBackground;
  filter: PostcardFilterId;
  layers: LayerSpec[];
  back: {
    paper: PostcardBackPaperId;
    font: PostcardFontId;
    ink: string;
    size: number;
    stamp: PostcardStampId;
    stampColor: string;
    airmail: boolean;
  };
}

const INK = '#1F2A33';
const WHITE = '#FFFFFF';
const CREAM = '#FBF3E0';
const GOLD = '#F6E7B4';
// Les couleurs de BagaGang, en version carte.
const LAGON = '#0A7E8C';
const LAGON_DARK = '#075560';
const CORAIL = '#E5502F';
const SOLEIL = '#FFB52E';

/** Réduit la taille d'un titre trop long pour qu'il tienne (jamais en dessous de 45 % de la taille prévue). */
export function fitTitleSize(text: string, size: number, comfortable: number): number {
  const length = Array.from(text.trim()).length;
  if (length <= comfortable) return size;
  return Math.round(size * Math.max(0.45, comfortable / length) * 1000) / 1000;
}

function gradient(id: string): PostcardBackground {
  const preset = POSTCARD_GRADIENTS.find((item) => item.id === id) ?? POSTCARD_GRADIENTS[0];
  return { kind: 'gradient', from: preset.from, to: preset.to, angle: preset.angle };
}

const TEMPLATES: Record<PostcardTemplateId, (ctx: TemplateContext) => TemplateSpec> = {
  // Le gang au complet : une photo ronde sur des rayons de soleil.
  gang: (ctx) => ({
    layout: 'circle',
    frame: 'white',
    frameColor: WHITE,
    background: { kind: 'pattern', pattern: 'rays', ...PATTERN_DEFAULTS.rays },
    filter: 'none',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'paperPlane', size: 0.36, rotation: -8, x: 0.86, y: 0.2, portrait: { x: 0.8, y: 0.2, size: 0.34 } },
      { kind: 'sticker', mode: 'art', art: 'crew', size: 0.62, rotation: -4, x: 0.22, y: 0.72, portrait: { x: 0.42, y: 0.79, size: 0.66 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'fredoka',
        size: fitTitleSize(ctx.destination, 0.14, 9),
        color: WHITE,
        plate: 'pill',
        plateColor: LAGON,
        width: 0.6,
        rotation: -3,
        x: 0.7,
        y: 0.86,
        portrait: { x: 0.5, y: 0.1, width: 0.94 },
      },
    ],
    back: { paper: 'cream', font: 'fredoka', ink: LAGON_DARK, size: 0.046, stamp: 'balloon', stampColor: CORAIL, airmail: true },
  }),

  // La dolce vita : scooter, glaces et rayures.
  dolce: (ctx) => ({
    layout: 'duo',
    frame: 'white',
    frameColor: WHITE,
    background: { kind: 'pattern', pattern: 'stripes', color: '#FFB3A1', ground: '#FFF1DC' },
    filter: 'warm',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'cones', size: 0.3, rotation: 10, x: 0.89, y: 0.2, portrait: { x: 0.84, y: 0.13, size: 0.28 } },
      { kind: 'sticker', mode: 'art', art: 'scooter', size: 0.52, rotation: -3, x: 0.2, y: 0.75, portrait: { x: 0.28, y: 0.86, size: 0.5 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'pacifico',
        size: fitTitleSize(ctx.destination, 0.13, 9),
        color: WHITE,
        plate: 'ribbon',
        plateColor: CORAIL,
        width: 0.7,
        rotation: -3,
        x: 0.63,
        y: 0.85,
        portrait: { x: 0.5, y: 0.5, width: 0.94 },
      },
    ],
    back: { paper: 'cream', font: 'pacifico', ink: '#8A2F1D', size: 0.044, stamp: 'monument', stampColor: CORAIL, airmail: false },
  }),

  // Sur la route : le van devant la photo.
  roadtrip: (ctx) => ({
    layout: 'banner',
    frame: 'none',
    frameColor: WHITE,
    background: { kind: 'color', color: SOLEIL },
    filter: 'none',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'van', size: 0.6, x: 0.23, y: 0.74, portrait: { x: 0.34, y: 0.7, size: 0.58 } },
      { kind: 'sticker', mode: 'art', art: 'campfire', size: 0.3, rotation: 4, x: 0.88, y: 0.66, portrait: { x: 0.83, y: 0.71, size: 0.28 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'fredoka',
        size: fitTitleSize(ctx.destination, 0.15, 8),
        color: INK,
        width: 0.54,
        x: 0.7,
        y: 0.85,
        portrait: { x: 0.5, y: 0.87, width: 0.94 },
      },
      { kind: 'text', text: ctx.dateLabel, font: 'system', size: 0.044, color: INK, width: 0.5, x: 0.7, y: 0.95, portrait: { x: 0.5, y: 0.95 } },
    ],
    back: { paper: 'white', font: 'fredoka', ink: INK, size: 0.046, stamp: 'mountain', stampColor: LAGON, airmail: false },
  }),

  // Sous la neige : le chalet et les flocons.
  snow: (ctx) => ({
    layout: 'framed',
    frame: 'rounded',
    frameColor: WHITE,
    background: { kind: 'pattern', pattern: 'stars', color: WHITE, ground: '#2F6FD6' },
    filter: 'cool',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'chalet', size: 0.66, x: 0.25, y: 0.75, portrait: { x: 0.36, y: 0.82, size: 0.66 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'fredoka',
        size: fitTitleSize(ctx.destination, 0.15, 8),
        color: '#1D3F86',
        plate: 'pill',
        plateColor: WHITE,
        width: 0.56,
        rotation: 3,
        x: 0.71,
        y: 0.85,
        portrait: { x: 0.5, y: 0.09, width: 0.94 },
      },
    ],
    back: { paper: 'white', font: 'fredoka', ink: '#1D3F86', size: 0.046, stamp: 'mountain', stampColor: '#2F6FD6', airmail: true },
  }),

  // Le dernier soir : une île au soleil couchant.
  sunset: (ctx) => ({
    layout: 'stack',
    frame: 'white',
    frameColor: WHITE,
    background: { kind: 'gradient', from: '#7B4FC9', to: '#FF8E5A', angle: 180 },
    filter: 'warm',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'sunsetIsle', size: 0.44, x: 0.83, y: 0.23, portrait: { x: 0.21, y: 0.76, size: 0.42 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'pacifico',
        size: fitTitleSize(ctx.destination, 0.12, 9),
        color: WHITE,
        plate: 'pill',
        plateColor: '#7B4FC9',
        rotation: -3,
        width: 0.52,
        x: 0.28,
        y: 0.88,
        portrait: { x: 0.5, y: 0.6, width: 0.94 },
      },
    ],
    back: { paper: 'white', font: 'pacifico', ink: '#5A3699', size: 0.044, stamp: 'sunset', stampColor: '#F2603F', airmail: false },
  }),

  // Tour du monde : photos en timbres, valise et tampon.
  worldtour: (ctx) => ({
    layout: 'trio',
    frame: 'stamp',
    frameColor: WHITE,
    background: { kind: 'pattern', pattern: 'waves', color: '#6CC3BD', ground: '#148F86' },
    filter: 'none',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'trunk', size: 0.42, rotation: 6, x: 0.61, y: 0.76, portrait: { x: 0.76, y: 0.6, size: 0.42 } },
      { kind: 'sticker', mode: 'art', art: 'worldGlobe', size: 0.3, rotation: -6, x: 0.89, y: 0.19, portrait: { x: 0.84, y: 0.1, size: 0.3 } },
      { kind: 'sticker', mode: 'art', art: 'seal', color: '#8C1D2F', text: ctx.destination, subtext: ctx.dayLabel, size: 0.28, rotation: -14, x: 0.14, y: 0.2, portrait: { x: 0.2, y: 0.13 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'fredoka',
        size: fitTitleSize(ctx.destination, 0.12, 9),
        color: INK,
        plate: 'label',
        plateColor: '#FFD27A',
        width: 0.5,
        rotation: -3,
        x: 0.27,
        y: 0.86,
        portrait: { x: 0.36, y: 0.6, width: 0.66 },
      },
    ],
    back: { paper: 'cream', font: 'elite', ink: INK, size: 0.046, stamp: 'plane', stampColor: '#148F86', airmail: true },
  }),

  // Bande dessinée : trois cases, une bulle et un selfie.
  comic: (ctx) => ({
    layout: 'strips',
    frame: 'white',
    frameColor: INK,
    background: { kind: 'pattern', pattern: 'dots', color: '#FF9DB6', ground: '#C2337A' },
    filter: 'vivid',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'selfie', size: 0.54, x: 0.79, y: 0.75, portrait: { x: 0.68, y: 0.83, size: 0.58 } },
      { kind: 'sticker', mode: 'art', art: 'bubble', color: WHITE, text: ctx.greeting, size: 0.64, rotation: -4, x: 0.27, y: 0.25, portrait: { x: 0.42, y: 0.15, size: 0.72 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'marker',
        size: fitTitleSize(ctx.destination, 0.16, 8),
        color: '#FFD23F',
        uppercase: true,
        effect: 'outline',
        effectColor: INK,
        width: 0.56,
        rotation: -5,
        x: 0.31,
        y: 0.84,
        portrait: { x: 0.5, y: 0.5, width: 0.94 },
      },
    ],
    back: { paper: 'white', font: 'marker', ink: INK, size: 0.044, stamp: 'heart', stampColor: '#C2337A', airmail: false },
  }),

  // Rêverie : des photos qui s'envolent avec la montgolfière.
  dream: (ctx) => ({
    layout: 'polaroids',
    frame: 'polaroid',
    frameColor: WHITE,
    background: gradient('lagoon'),
    filter: 'soft',
    layers: [
      { kind: 'sticker', mode: 'art', art: 'hotAir', size: 0.4, rotation: 5, x: 0.88, y: 0.23, portrait: { x: 0.79, y: 0.16, size: 0.42 } },
      { kind: 'sticker', mode: 'art', art: 'regatta', size: 0.36, rotation: -3, x: 0.12, y: 0.81, portrait: { x: 0.17, y: 0.52, size: 0.34 } },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'dancing',
        size: fitTitleSize(ctx.destination, 0.14, 9),
        color: WHITE,
        plate: 'pill',
        plateColor: LAGON,
        rotation: -2,
        width: 0.7,
        x: 0.55,
        y: 0.87,
        portrait: { x: 0.7, y: 0.91, width: 0.54, size: fitTitleSize(ctx.destination, 0.13, 6) },
      },
    ],
    back: { paper: 'white', font: 'dancing', ink: LAGON_DARK, size: 0.056, stamp: 'balloon', stampColor: LAGON, airmail: true },
  }),

  // Carte ancienne : papier crème, photo vieillie, tampon rond.
  vintage: (ctx) => ({
    layout: 'framed',
    frame: 'double',
    frameColor: '#8A5A2B',
    background: { kind: 'paper', paper: 'cream' },
    filter: 'vintage',
    layers: [
      {
        kind: 'text',
        text: ctx.lead,
        font: 'elite',
        size: 0.05,
        color: CREAM,
        uppercase: true,
        spacing: 0.1,
        effect: 'shadow',
        effectColor: '#000000',
        x: 0.5,
        y: 0.66,
        portrait: { x: 0.5, y: 0.74 },
      },
      {
        kind: 'text',
        text: ctx.destination,
        font: 'playfair',
        size: fitTitleSize(ctx.destination, 0.17, 8),
        color: CREAM,
        uppercase: true,
        spacing: 0.04,
        effect: 'shadow',
        effectColor: '#000000',
        x: 0.5,
        y: 0.8,
        portrait: { x: 0.5, y: 0.83 },
      },
      {
        kind: 'sticker',
        mode: 'art',
        art: 'seal',
        color: CREAM,
        text: ctx.destination,
        subtext: ctx.dayLabel,
        size: 0.27,
        rotation: 14,
        x: 0.85,
        y: 0.25,
        portrait: { x: 0.77, y: 0.17 },
      },
    ],
    back: { paper: 'cream', font: 'elite', ink: '#3B2F2A', size: 0.046, stamp: 'lighthouse', stampColor: '#8A5A2B', airmail: false },
  }),

  // Trois polaroïds posés sur du papier kraft.
  polaroid: (ctx) => ({
    layout: 'polaroids',
    frame: 'polaroid',
    frameColor: WHITE,
    background: { kind: 'paper', paper: 'kraft' },
    filter: 'none',
    layers: [
      {
        kind: 'text',
        text: ctx.greeting,
        font: 'caveat',
        size: fitTitleSize(ctx.greeting, 0.12, 22),
        color: '#2B2118',
        width: 0.9,
        x: 0.5,
        y: 0.115,
        portrait: { x: 0.73, y: 0.1, width: 0.5, size: 0.085 },
      },
      {
        kind: 'text',
        text: ctx.dateLabel,
        font: 'elite',
        size: 0.042,
        color: '#2B2118',
        uppercase: true,
        spacing: 0.2,
        x: 0.5,
        y: 0.9,
        portrait: { x: 0.76, y: 0.93, width: 0.44 },
      },
      { kind: 'sticker', mode: 'art', art: 'heart', color: '#D6453D', size: 0.14, rotation: 14, x: 0.93, y: 0.13, portrait: { x: 0.14, y: 0.5 } },
    ],
    back: { paper: 'kraft', font: 'caveat', ink: '#2B2118', size: 0.058, stamp: 'heart', stampColor: '#D6453D', airmail: false },
  }),

  // Épuré : la photo, le lieu, la date.
  minimal: (ctx) => ({
    layout: 'banner',
    frame: 'none',
    frameColor: WHITE,
    background: { kind: 'color', color: WHITE },
    filter: 'none',
    layers: [
      {
        kind: 'text',
        text: ctx.destination,
        font: 'bebas',
        size: fitTitleSize(ctx.destination, 0.13, 10),
        color: INK,
        uppercase: true,
        spacing: 0.22,
        width: 0.92,
        x: 0.5,
        y: 0.825,
        portrait: { x: 0.5, y: 0.83 },
      },
      {
        kind: 'text',
        text: ctx.dateLabel,
        font: 'system',
        size: 0.036,
        color: '#6A737B',
        uppercase: true,
        spacing: 0.3,
        x: 0.5,
        y: 0.935,
        portrait: { x: 0.5, y: 0.915 },
      },
    ],
    back: { paper: 'white', font: 'system', ink: INK, size: 0.042, stamp: 'mountain', stampColor: INK, airmail: false },
  }),

  // Couleurs vives, pois et grand titre au feutre.
  pop: (ctx) => ({
    layout: 'grid',
    frame: 'white',
    frameColor: WHITE,
    background: { kind: 'pattern', pattern: 'dots', ...PATTERN_DEFAULTS.dots },
    filter: 'vivid',
    layers: [
      {
        kind: 'text',
        text: ctx.destination,
        font: 'marker',
        size: fitTitleSize(ctx.destination, 0.24, 6),
        color: WHITE,
        uppercase: true,
        effect: 'outline',
        effectColor: INK,
        width: 0.96,
        rotation: -6,
        x: 0.5,
        y: 0.5,
        portrait: { x: 0.5, y: 0.5, size: fitTitleSize(ctx.destination, 0.2, 6) },
      },
      { kind: 'sticker', mode: 'art', art: 'star', color: '#FFD23F', size: 0.2, rotation: -14, x: 0.08, y: 0.12, portrait: { x: 0.11, y: 0.08 } },
      { kind: 'sticker', mode: 'art', art: 'heart', color: '#2D6CDF', size: 0.18, rotation: 12, x: 0.92, y: 0.88, portrait: { x: 0.89, y: 0.92 } },
    ],
    back: { paper: 'grid', font: 'marker', ink: '#2D6CDF', size: 0.044, stamp: 'balloon', stampColor: '#FF5C8A', airmail: true },
  }),

  // Carnet de voyage : photos scotchées, notes manuscrites.
  journal: (ctx) => ({
    layout: 'trio',
    frame: 'tape',
    frameColor: '#F3E3A6',
    background: { kind: 'paper', paper: 'linen' },
    filter: 'soft',
    layers: [
      {
        kind: 'text',
        text: ctx.destination,
        font: 'caveat',
        size: fitTitleSize(ctx.destination, 0.15, 8),
        color: INK,
        plate: 'label',
        plateColor: CREAM,
        width: 0.5,
        rotation: -4,
        x: 0.3,
        y: 0.84,
        portrait: { x: 0.36, y: 0.53, width: 0.7 },
      },
      {
        kind: 'text',
        text: ctx.dateLabel,
        font: 'caveat',
        size: 0.07,
        color: '#1D3FA6',
        plate: 'pill',
        plateColor: WHITE,
        width: 0.4,
        rotation: 3,
        x: 0.8,
        y: 0.5,
        portrait: { x: 0.5, y: 0.63, width: 0.6 },
      },
      { kind: 'sticker', mode: 'art', art: 'pin', color: '#D6453D', size: 0.15, rotation: -10, x: 0.07, y: 0.11, portrait: { x: 0.1, y: 0.07 } },
      { kind: 'sticker', mode: 'art', art: 'plane', color: '#2D6CDF', size: 0.16, rotation: 18, x: 0.93, y: 0.9, portrait: { x: 0.9, y: 0.94 } },
    ],
    back: { paper: 'lined', font: 'caveat', ink: '#1D3FA6', size: 0.058, stamp: 'plane', stampColor: '#0A7E8C', airmail: false },
  }),

  // Nuit : dégradé bleu profond, lettres dorées, étoiles.
  night: (ctx) => ({
    layout: 'framed',
    frame: 'rounded',
    frameColor: WHITE,
    background: gradient('night'),
    filter: 'cool',
    layers: [
      {
        kind: 'text',
        text: ctx.destination,
        font: 'dancing',
        size: fitTitleSize(ctx.destination, 0.22, 8),
        color: GOLD,
        effect: 'shadow',
        effectColor: '#000000',
        width: 0.86,
        x: 0.5,
        y: 0.72,
        portrait: { x: 0.5, y: 0.78 },
      },
      {
        kind: 'text',
        text: ctx.dateLabel,
        font: 'bebas',
        size: 0.045,
        color: WHITE,
        uppercase: true,
        spacing: 0.35,
        effect: 'shadow',
        effectColor: '#000000',
        x: 0.5,
        y: 0.87,
        portrait: { x: 0.5, y: 0.87 },
      },
      { kind: 'sticker', mode: 'art', art: 'star', color: GOLD, size: 0.1, rotation: 10, x: 0.86, y: 0.18, portrait: { x: 0.82, y: 0.12 } },
      { kind: 'sticker', mode: 'art', art: 'star', color: GOLD, size: 0.06, rotation: -8, x: 0.78, y: 0.29, portrait: { x: 0.71, y: 0.19 } },
      { kind: 'sticker', mode: 'art', art: 'star', color: WHITE, size: 0.06, x: 0.915, y: 0.32, portrait: { x: 0.88, y: 0.22 } },
    ],
    back: { paper: 'night', font: 'dancing', ink: '#F4F1E8', size: 0.06, stamp: 'sunset', stampColor: '#6B5BD2', airmail: false },
  }),

  // Bord de mer : ciel et sable, soleil, vague, ancre.
  seaside: (ctx) => ({
    layout: 'duo',
    frame: 'rounded',
    frameColor: WHITE,
    background: gradient('beach'),
    filter: 'warm',
    layers: [
      {
        kind: 'text',
        text: ctx.destination,
        font: 'pacifico',
        size: fitTitleSize(ctx.destination, 0.19, 8),
        color: WHITE,
        effect: 'shadow',
        effectColor: '#1D3557',
        width: 0.92,
        rotation: -4,
        x: 0.5,
        y: 0.5,
      },
      { kind: 'sticker', mode: 'art', art: 'sun', color: '#F5B700', size: 0.2, x: 0.91, y: 0.14, portrait: { x: 0.87, y: 0.09 } },
      { kind: 'sticker', mode: 'art', art: 'wave', color: '#0A7E8C', size: 0.22, x: 0.1, y: 0.87, portrait: { x: 0.14, y: 0.92 } },
      { kind: 'sticker', mode: 'art', art: 'anchor', color: '#1D3557', size: 0.14, rotation: 10, x: 0.92, y: 0.87, portrait: { x: 0.88, y: 0.92 } },
    ],
    back: { paper: 'white', font: 'caveat', ink: '#1D3557', size: 0.058, stamp: 'sailboat', stampColor: '#0A7E8C', airmail: true },
  }),

  // Rétro : rayures, photo ronde, bannière « Bons baisers de… ».
  retro: (ctx) => ({
    layout: 'circle',
    frame: 'white',
    frameColor: CREAM,
    background: { kind: 'pattern', pattern: 'stripes', ...PATTERN_DEFAULTS.stripes },
    filter: 'fade',
    layers: [
      {
        kind: 'text',
        text: ctx.dateLabel,
        font: 'bebas',
        size: 0.05,
        color: INK,
        uppercase: true,
        spacing: 0.3,
        plate: 'pill',
        plateColor: CREAM,
        x: 0.5,
        y: 0.1,
        portrait: { x: 0.5, y: 0.12 },
      },
      { kind: 'sticker', mode: 'art', art: 'star', color: '#F5B700', size: 0.16, rotation: -12, x: 0.12, y: 0.5, portrait: { x: 0.15, y: 0.21 } },
      { kind: 'sticker', mode: 'art', art: 'star', color: '#F5B700', size: 0.16, rotation: 12, x: 0.88, y: 0.5, portrait: { x: 0.85, y: 0.21 } },
      {
        kind: 'sticker',
        mode: 'art',
        art: 'banner',
        color: '#0A7E8C',
        text: ctx.greeting,
        size: 0.98,
        x: 0.5,
        y: 0.83,
        portrait: { x: 0.5, y: 0.8, size: 0.92 },
      },
    ],
    back: { paper: 'cream', font: 'elite', ink: INK, size: 0.046, stamp: 'monument', stampColor: '#F2603F', airmail: false },
  }),

  // Mosaïque de cinq photos avec une étiquette discrète.
  mosaic: (ctx) => ({
    layout: 'mosaic',
    frame: 'none',
    frameColor: WHITE,
    background: { kind: 'color', color: WHITE },
    filter: 'none',
    layers: [
      {
        kind: 'text',
        text: `${ctx.destination} · ${ctx.dateLabel}`,
        font: 'bebas',
        size: fitTitleSize(`${ctx.destination} · ${ctx.dateLabel}`, 0.058, 18),
        color: INK,
        uppercase: true,
        spacing: 0.12,
        plate: 'label',
        plateColor: WHITE,
        width: 0.46,
        x: 0.27,
        y: 0.86,
        portrait: { x: 0.5, y: 0.455, width: 0.8 },
      },
    ],
    back: { paper: 'white', font: 'caveat', ink: INK, size: 0.058, stamp: 'palm', stampColor: '#1E9E6A', airmail: false },
  }),

  // Pellicule en noir et blanc.
  cinema: (ctx) => ({
    layout: 'film',
    frame: 'none',
    frameColor: WHITE,
    background: { kind: 'color', color: '#111111' },
    filter: 'noir',
    layers: [
      {
        kind: 'text',
        text: ctx.destination,
        font: 'elite',
        size: fitTitleSize(ctx.destination, 0.07, 12),
        color: WHITE,
        uppercase: true,
        spacing: 0.35,
        width: 0.94,
        x: 0.5,
        y: 0.09,
        portrait: { x: 0.08, y: 0.5, rotation: -90, width: 1 },
      },
      {
        kind: 'text',
        text: ctx.dateLabel,
        font: 'elite',
        size: 0.04,
        color: '#F5B700',
        uppercase: true,
        spacing: 0.2,
        x: 0.5,
        y: 0.915,
        portrait: { x: 0.92, y: 0.5, rotation: 90, width: 1 },
      },
    ],
    back: { paper: 'white', font: 'elite', ink: INK, size: 0.046, stamp: 'plane', stampColor: INK, airmail: false },
  }),
};

function buildLayers(specs: LayerSpec[], orientation: PostcardOrientation): PostcardLayer[] {
  const layers: PostcardLayer[] = [];
  specs.forEach((spec, index) => {
    const id = `l${index + 1}`;
    const { portrait, ...rest } = spec;
    const placed = orientation === 'portrait' && portrait ? { ...rest, ...portrait } : rest;
    // Un texte vide (voyage sans destination) n'a rien à montrer : on ne crée pas le calque.
    if (placed.kind === 'text') {
      if (placed.text.trim() === '') return;
      // Un titre trop large pour ce format est réduit pour rester sur une ligne.
      layers.push(fitTemplateTitle({ ...defaultTextLayer(id), ...placed, id }, orientation));
    } else {
      layers.push({ ...defaultStickerLayer(id), ...placed, id });
    }
  });
  // Un nom court s'écrit en grand : il ne recouvre pas la date posée dessous.
  return spreadTexts(layers, orientation);
}

/** Le lieu du timbre et du cachet, écrit tout petit : un nom entier, ou le début et la fin d'un road trip. Jamais « SAGRES FA ». */
const markOf = (destination: string, max: number): string => routeSummary(destination, isRoadTrip(destination) ? 20 : max);

/** Carte complète créée à partir d'un modèle, sans photo, pré-remplie avec le voyage. */
export function buildTemplateDesign(
  templateId: PostcardTemplateId,
  ctx: TemplateContext,
  orientation: PostcardOrientation = 'landscape',
): PostcardDesign {
  const spec = (TEMPLATES[templateId] ?? TEMPLATES.minimal)(ctx);
  const blank = createBlankDesign(orientation);
  return normalizeDesign({
    version: POSTCARD_DESIGN_VERSION,
    orientation,
    templateId,
    front: {
      layout: spec.layout,
      photos: blank.front.photos.map((slot) => ({ ...slot, filter: spec.filter })),
      frame: spec.frame,
      frameColor: spec.frameColor,
      background: spec.background,
      layers: buildLayers(spec.layers, orientation),
    },
    back: {
      ...blank.back,
      paper: spec.back.paper,
      font: spec.back.font,
      ink: spec.back.ink,
      size: spec.back.size,
      closing: ctx.closing,
      signatureText: ctx.name,
      signature: { ...blank.back.signature, color: spec.back.ink },
      stamp: {
        ...blank.back.stamp,
        mode: 'art',
        art: spec.back.stamp,
        color: spec.back.stampColor,
        label: markOf(ctx.destination, 24).toUpperCase(),
        value: ctx.stampValue,
      },
      postmark: { enabled: true, place: markOf(ctx.destination, 28), date: ctx.dayLabel, color: spec.back.ink },
      airmail: spec.back.airmail,
    },
  });
}

/**
 * Carte vierge (photo plein cadre, fond blanc, aucun texte au recto) dont le VERSO est déjà
 * pré-rempli avec le voyage : formule de fin, prénom, lieu et date du cachet, mentions du timbre.
 */
export function buildBlankDesign(ctx: TemplateContext, orientation: PostcardOrientation = 'landscape'): PostcardDesign {
  const blank = createBlankDesign(orientation);
  return normalizeDesign({
    ...blank,
    back: {
      ...blank.back,
      closing: ctx.closing,
      signatureText: ctx.name,
      stamp: { ...blank.back.stamp, label: markOf(ctx.destination, 24).toUpperCase(), value: ctx.stampValue },
      postmark: { ...blank.back.postmark, place: markOf(ctx.destination, 28), date: ctx.dayLabel },
    },
  });
}

/**
 * Applique un modèle à une carte en cours : le style change (mise en page, cadre, fond, filtres,
 * textes et autocollants du recto, papier et police du verso), mais ce qui est PERSONNEL est gardé :
 * les photos et leur recadrage, le message, la signature, le destinataire, le format, ainsi que les
 * textes du verso déjà saisis (formule, cachet, mentions du timbre).
 */
export function applyTemplate(design: PostcardDesign, templateId: PostcardTemplateId, ctx: TemplateContext): PostcardDesign {
  const themed = buildTemplateDesign(templateId, ctx, design.orientation);
  const spec = (TEMPLATES[templateId] ?? TEMPLATES.minimal)(ctx);
  const keep = (mine: string, theirs: string) => (mine.trim() !== '' ? mine : theirs);
  const personalStamp = design.back.stamp.mode !== 'art';
  return normalizeDesign({
    ...themed,
    front: {
      ...themed.front,
      photos: design.front.photos.map((slot) => ({ ...slot, filter: spec.filter })),
    },
    back: {
      ...themed.back,
      message: design.back.message,
      align: design.back.align,
      closing: keep(design.back.closing, themed.back.closing),
      signatureText: keep(design.back.signatureText, themed.back.signatureText),
      signature: { ...themed.back.signature, strokes: design.back.signature.strokes, width: design.back.signature.width },
      stamp: {
        ...themed.back.stamp,
        // Un timbre fait d'un émoji ou d'une photo est un choix personnel : on le garde.
        ...(personalStamp
          ? { mode: design.back.stamp.mode, emoji: design.back.stamp.emoji, photoSlot: design.back.stamp.photoSlot }
          : {}),
        label: keep(design.back.stamp.label, themed.back.stamp.label),
        value: keep(design.back.stamp.value, themed.back.stamp.value),
      },
      postmark: {
        ...themed.back.postmark,
        enabled: design.back.postmark.enabled,
        place: keep(design.back.postmark.place, themed.back.postmark.place),
        date: keep(design.back.postmark.date, themed.back.postmark.date),
      },
      recipient: design.back.recipient,
    },
  });
}

/** Nombre de photos posées sur la carte (emplacements cachés compris). */
export function photoCount(design: PostcardDesign): number {
  return design.front.photos.filter((slot) => slot.photo).length;
}

/**
 * Range les photos au début de la liste, sans trou : aucune photo ne reste cachée dans un
 * emplacement que la mise en page n'affiche pas, tant que celle-ci en a assez.
 */
export function compactPhotos(design: PostcardDesign): PostcardDesign {
  const filled = design.front.photos.filter((slot) => slot.photo);
  const empty = design.front.photos.filter((slot) => !slot.photo);
  return { ...design, front: { ...design.front, photos: [...filled, ...empty] } };
}

const SURPRISE_FILTERS: readonly PostcardFilterId[] = ['none', 'warm', 'cool', 'vivid', 'soft', 'vintage', 'fade', 'mono'];
const SURPRISE_FRAMES: readonly PostcardFrameId[] = ['none', 'white', 'rounded', 'shadow', 'tape', 'double', 'polaroid'];

/**
 * « Surprends-moi » : tire un autre modèle au hasard, puis une variante de filtre et de cadre.
 * Les photos et les textes personnels sont gardés (voir `applyTemplate`), et la mise en page tirée
 * a toujours assez d'emplacements pour toutes les photos déjà posées.
 *
 * `random` rend un nombre entre 0 (inclus) et 1 (exclu) : `Math.random` dans l'app, une suite fixe
 * dans les tests.
 */
export function surpriseDesign(design: PostcardDesign, ctx: TemplateContext, random: () => number): PostcardDesign {
  const pick = <T>(list: readonly T[]): T => {
    const value = random();
    const safe = Number.isFinite(value) ? Math.min(0.999999, Math.max(0, value)) : 0;
    return list[Math.floor(safe * list.length)];
  };
  const compact = compactPhotos(design);
  const needed = photoCount(compact);
  const others = POSTCARD_TEMPLATE_IDS.filter((id) => id !== design.templateId);
  const roomy = others.filter((id) => layoutSlotCount(TEMPLATES[id](ctx).layout) >= needed);
  let next = applyTemplate(compact, pick(roomy.length > 0 ? roomy : others), ctx);

  if (layoutSlotCount(next.front.layout) < needed) {
    // Aucun modèle n'a assez de place : on garde son style mais avec une mise en page plus grande.
    const layouts = POSTCARD_LAYOUT_IDS.filter((id) => layoutSlotCount(id) >= needed);
    if (layouts.length > 0) next = { ...next, front: { ...next.front, layout: pick(layouts) } };
  }
  // Une fois sur deux, on varie le filtre ; une fois sur deux, le cadre.
  if (random() < 0.5) {
    const filter = pick(SURPRISE_FILTERS);
    next = { ...next, front: { ...next.front, photos: next.front.photos.map((slot) => ({ ...slot, filter })) } };
  }
  if (random() < 0.5 && next.front.layout !== 'film') {
    next = { ...next, front: { ...next.front, frame: pick(SURPRISE_FRAMES) } };
  }
  return normalizeDesign(next);
}
