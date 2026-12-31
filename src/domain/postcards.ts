/**
 * Cartes postales : description d'une carte (recto et verso).
 *
 * Tout ce qui permet de REDESSINER la carte est ici, sous forme de données simples (enregistrables
 * en JSON, donc demain dans une colonne `jsonb`). Les positions sont exprimées en fraction de la
 * carte (0 à 1) pour rester justes quelle que soit la taille d'affichage ou d'impression ; les
 * tailles (police, autocollant, trait) sont en fraction du PETIT côté de la carte (`unit`).
 *
 * Ce fichier contient les types, les valeurs par défaut et `normalizeDesign`, qui remet d'aplomb
 * n'importe quelle valeur relue (vieille carte, champ manquant, donnée abîmée) sans jamais planter.
 * Les mises en page, filtres, modèles et opérations d'édition sont dans les fichiers `postcard*.ts` voisins.
 */
import { PICTURE_STICKER_IDS } from './postcardPictures';


/** Version du format : à augmenter si la structure change, pour savoir relire les anciennes cartes. */
export const POSTCARD_DESIGN_VERSION = 1;

// ---------------------------------------------------------------------------
// Format de la carte (A6)
// ---------------------------------------------------------------------------

/** Format A6, en millimètres. */
export const POSTCARD_LONG_MM = 148;
export const POSTCARD_SHORT_MM = 105;
/** Grand côté divisé par petit côté. */
export const POSTCARD_RATIO = POSTCARD_LONG_MM / POSTCARD_SHORT_MM;
/** Taille d'une image prête à imprimer (300 points par pouce). */
export const POSTCARD_PRINT_LONG_PX = 1748;
export const POSTCARD_PRINT_SHORT_PX = 1240;

export type PostcardOrientation = 'landscape' | 'portrait';
export type PostcardSide = 'front' | 'back';

export interface CardSize {
  width: number;
  height: number;
  /** Petit côté : l'unité de toutes les tailles (police, autocollants, épaisseurs). */
  unit: number;
}

/** Taille de la carte pour une largeur d'affichage donnée (en points ou en pixels). */
export function cardSize(orientation: PostcardOrientation, width: number): CardSize {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 0;
  const height = orientation === 'landscape' ? safeWidth / POSTCARD_RATIO : safeWidth * POSTCARD_RATIO;
  return { width: safeWidth, height, unit: Math.min(safeWidth, height) };
}

/** Taille en pixels de l'image à imprimer, selon l'orientation. */
export function printSize(orientation: PostcardOrientation): { width: number; height: number } {
  return orientation === 'landscape'
    ? { width: POSTCARD_PRINT_LONG_PX, height: POSTCARD_PRINT_SHORT_PX }
    : { width: POSTCARD_PRINT_SHORT_PX, height: POSTCARD_PRINT_LONG_PX };
}

// ---------------------------------------------------------------------------
// Catalogues (identifiants)
// ---------------------------------------------------------------------------

/** Police système + les sept polices embarquées. */
export const POSTCARD_FONT_IDS = ['system', 'caveat', 'pacifico', 'playfair', 'bebas', 'elite', 'marker', 'dancing', 'fredoka'] as const;
export type PostcardFontId = (typeof POSTCARD_FONT_IDS)[number];

export const POSTCARD_FILTER_IDS = ['none', 'mono', 'sepia', 'vintage', 'warm', 'cool', 'vivid', 'soft', 'fade', 'noir'] as const;
export type PostcardFilterId = (typeof POSTCARD_FILTER_IDS)[number];

export const POSTCARD_FRAME_IDS = ['none', 'white', 'polaroid', 'rounded', 'stamp', 'tape', 'double', 'shadow'] as const;
export type PostcardFrameId = (typeof POSTCARD_FRAME_IDS)[number];

export const POSTCARD_LAYOUT_IDS = [
  'full',
  'framed',
  'duo',
  'stack',
  'trio',
  'grid',
  'six',
  'mosaic',
  'banner',
  'polaroids',
  'circle',
  'film',
  'strips',
] as const;
export type PostcardLayoutId = (typeof POSTCARD_LAYOUT_IDS)[number];

export const POSTCARD_PATTERN_IDS = ['dots', 'stripes', 'waves', 'grid', 'confetti', 'stars', 'zigzag', 'rays'] as const;
export type PostcardPatternId = (typeof POSTCARD_PATTERN_IDS)[number];

/** Papiers du recto. */
export const POSTCARD_PAPER_IDS = ['cream', 'kraft', 'linen', 'white'] as const;
export type PostcardPaperId = (typeof POSTCARD_PAPER_IDS)[number];

/** Papiers du verso. */
export const POSTCARD_BACK_PAPER_IDS = ['white', 'cream', 'kraft', 'lined', 'grid', 'night'] as const;
export type PostcardBackPaperId = (typeof POSTCARD_BACK_PAPER_IDS)[number];

/** Les scènes illustrées de BagaGang d'abord (couleurs fixes), puis les dessins recolorables : `banner`, `seal`, `ribbon` et `bubble` portent un texte. */
export const POSTCARD_STICKER_IDS = [
  ...PICTURE_STICKER_IDS,
  'plane',
  'compass',
  'sun',
  'palm',
  'heart',
  'star',
  'camera',
  'suitcase',
  'mountain',
  'wave',
  'anchor',
  'pin',
  'arrow',
  'banner',
  'seal',
  'ribbon',
  'globe',
  'sailboat',
  'sunglasses',
  'icecream',
  'bubble',
] as const;
export type PostcardStickerId = (typeof POSTCARD_STICKER_IDS)[number];

/** Dessins de timbre. */
export const POSTCARD_STAMP_IDS = [
  'lighthouse',
  'sunset',
  'mountain',
  'palm',
  'plane',
  'sailboat',
  'monument',
  'heart',
  'balloon',
] as const;
export type PostcardStampId = (typeof POSTCARD_STAMP_IDS)[number];

export const TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export type PostcardTextAlign = (typeof TEXT_ALIGNS)[number];

export const TEXT_EFFECTS = ['none', 'shadow', 'outline'] as const;
export type PostcardTextEffect = (typeof TEXT_EFFECTS)[number];

export const TEXT_PLATES = ['none', 'pill', 'ribbon', 'label'] as const;
export type PostcardTextPlate = (typeof TEXT_PLATES)[number];

export const STAMP_MODES = ['art', 'emoji', 'photo', 'none'] as const;
export type PostcardStampMode = (typeof STAMP_MODES)[number];

// ---------------------------------------------------------------------------
// Limites (toutes les valeurs enregistrées restent dans ces bornes)
// ---------------------------------------------------------------------------

export const POSTCARD_LIMITS = {
  /** Nombre d'emplacements photo gardés dans un dessin (la plus grande mise en page en utilise 6). */
  photoSlots: 6,
  layers: 40,
  textLength: 240,
  titleLength: 60,
  messageLength: 700,
  shortTextLength: 60,
  recipientLines: 4,
  zoomMin: 1,
  zoomMax: 4,
  textSizeMin: 0.03,
  textSizeMax: 0.4,
  textWidthMin: 0.15,
  textWidthMax: 1,
  spacingMin: -0.05,
  spacingMax: 0.5,
  stickerSizeMin: 0.06,
  stickerSizeMax: 1.2,
  messageSizeMin: 0.032,
  messageSizeMax: 0.09,
  penWidthMin: 0.004,
  penWidthMax: 0.024,
  signatureStrokes: 60,
  /** Nombre maximal de valeurs par trait (x, y, x, y…). */
  strokeValues: 600,
} as const;

// ---------------------------------------------------------------------------
// Types du dessin
// ---------------------------------------------------------------------------

/** Une photo de la carte : une COPIE rangée dans le dossier `postcards` (chemin relatif). */
export interface PostcardPhoto {
  file: string;
  /** Taille de l'image en pixels (0 si inconnue : elle remplit alors simplement l'emplacement). */
  width: number;
  height: number;
  /**
   * Auteur de la photo d'origine quand elle vient de l'album d'un AUTRE participant. Sert à rappeler
   * de lui demander son accord avant de montrer ou d'envoyer la carte. Absent pour ses propres photos.
   */
  authorId?: string;
}

/** Contenu d'un emplacement de la mise en page. */
export interface PostcardPhotoSlot {
  photo: PostcardPhoto | null;
  /** 1 = la photo remplit tout juste l'emplacement ; jusqu'à 4. */
  zoom: number;
  /** Déplacement dans l'emplacement, de -1 à 1 (0 = centré). */
  offsetX: number;
  offsetY: number;
  filter: PostcardFilterId;
}

export type PostcardBackground =
  | { kind: 'color'; color: string }
  | { kind: 'gradient'; from: string; to: string; angle: number }
  | { kind: 'paper'; paper: PostcardPaperId }
  | { kind: 'pattern'; pattern: PostcardPatternId; color: string; ground: string };

interface LayerBase {
  id: string;
  /** Centre du calque, en fraction de la carte. */
  x: number;
  y: number;
  /** Degrés, de -180 à 180. */
  rotation: number;
}

export interface PostcardTextLayer extends LayerBase {
  kind: 'text';
  text: string;
  font: PostcardFontId;
  /** Taille de police, en fraction du petit côté. */
  size: number;
  color: string;
  /** Largeur de la zone de texte, en fraction de la largeur de la carte. */
  width: number;
  align: PostcardTextAlign;
  uppercase: boolean;
  /** Espacement des lettres, en fraction de la taille de police. */
  spacing: number;
  effect: PostcardTextEffect;
  effectColor: string;
  plate: PostcardTextPlate;
  plateColor: string;
}

export interface PostcardStickerLayer extends LayerBase {
  kind: 'sticker';
  /** `emoji` : un émoji ; `art` : un dessin recolorable. */
  mode: 'emoji' | 'art';
  emoji: string;
  art: PostcardStickerId;
  color: string;
  /** Texte des autocollants qui en portent (bannière, tampon, ruban, bulle). */
  text: string;
  /** Seconde ligne (date du tampon). */
  subtext: string;
  /** Largeur de l'autocollant, en fraction du petit côté. */
  size: number;
}

export type PostcardLayer = PostcardTextLayer | PostcardStickerLayer;

export interface PostcardFrontDesign {
  layout: PostcardLayoutId;
  /** Toujours `POSTCARD_LIMITS.photoSlots` éléments ; la mise en page en utilise les premiers. */
  photos: PostcardPhotoSlot[];
  frame: PostcardFrameId;
  frameColor: string;
  background: PostcardBackground;
  /** Textes et autocollants, du dessous vers le dessus. */
  layers: PostcardLayer[];
}

export interface PostcardSignature {
  /** Tracés au doigt : chaque trait est une suite `x, y, x, y…` en fraction de la zone de signature. */
  strokes: number[][];
  color: string;
  /** Épaisseur du stylo, en fraction du petit côté. */
  width: number;
}

export interface PostcardStamp {
  mode: PostcardStampMode;
  art: PostcardStampId;
  emoji: string;
  /** Emplacement du recto dont la photo sert de timbre (mode `photo`). */
  photoSlot: number;
  color: string;
  /** Mention en bas du timbre (« ROMA », « BAGAGANG »). */
  label: string;
  /** Valeur faciale (« 1,39 € », « Lettre verte »). */
  value: string;
}

export interface PostcardPostmark {
  enabled: boolean;
  place: string;
  date: string;
  color: string;
}

export interface PostcardRecipient {
  name: string;
  /** Jusqu'à 4 lignes d'adresse. */
  lines: string[];
}

export interface PostcardBackDesign {
  paper: PostcardBackPaperId;
  message: string;
  font: PostcardFontId;
  /** Taille du message, en fraction du petit côté. */
  size: number;
  /** Couleur d'encre du message, de la formule et de la signature en texte. */
  ink: string;
  align: PostcardTextAlign;
  /** Formule de fin (« Je vous embrasse, »). */
  closing: string;
  /** Signature en texte (prénom). */
  signatureText: string;
  signature: PostcardSignature;
  stamp: PostcardStamp;
  postmark: PostcardPostmark;
  /** Étiquette « PAR AVION ». */
  airmail: boolean;
  recipient: PostcardRecipient;
}

export interface PostcardDesign {
  version: number;
  orientation: PostcardOrientation;
  /** Modèle d'origine, pour information (`null` : carte vierge). */
  templateId: string | null;
  front: PostcardFrontDesign;
  back: PostcardBackDesign;
}

// ---------------------------------------------------------------------------
// Valeurs par défaut
// ---------------------------------------------------------------------------

const WHITE = '#FFFFFF';
const INK = '#1F2A33';
const STAMP_RED = '#C8443C';

export function emptyPhotoSlot(): PostcardPhotoSlot {
  return { photo: null, zoom: 1, offsetX: 0, offsetY: 0, filter: 'none' };
}

function emptyPhotoSlots(): PostcardPhotoSlot[] {
  return Array.from({ length: POSTCARD_LIMITS.photoSlots }, emptyPhotoSlot);
}

export function defaultTextLayer(id: string): PostcardTextLayer {
  return {
    id,
    kind: 'text',
    x: 0.5,
    y: 0.5,
    rotation: 0,
    text: '',
    font: 'system',
    size: 0.09,
    color: INK,
    width: 0.8,
    align: 'center',
    uppercase: false,
    spacing: 0,
    effect: 'none',
    effectColor: WHITE,
    plate: 'none',
    plateColor: WHITE,
  };
}

/**
 * Largeur moyenne d'une lettre, en fraction de la taille de police : [majuscules, minuscules].
 * Valeurs approximatives, mesurées à l'œil : elles servent seulement à deviner si un titre tient sur sa ligne.
 */
const GLYPH_WIDTH: Record<PostcardFontId, readonly [number, number]> = {
  system: [0.7, 0.55],
  caveat: [0.52, 0.42],
  pacifico: [0.74, 0.58],
  playfair: [0.78, 0.56],
  bebas: [0.44, 0.44],
  elite: [0.62, 0.62],
  marker: [0.7, 0.6],
  dancing: [0.64, 0.44],
  fredoka: [0.7, 0.58],
};

/** Marge prise par la plaque derrière le texte (les deux côtés), en fraction de la taille de police. */
const PLATE_PADDING: Record<PostcardTextPlate, number> = { none: 0, pill: 1.1, label: 0.84, ribbon: 1.7 };

/** Au-delà, ce n'est plus un titre : le texte est fait pour passer à la ligne. */
const TITLE_MAX_LENGTH = 28;

/**
 * Taille à donner à un TITRE (texte court, sur une seule ligne) pour qu'il tienne dans sa largeur
 * sans passer à la ligne. Ne grossit jamais le texte ; ne touche pas aux textes longs.
 * Utile en format portrait, où la carte est plus étroite.
 */
export function fitTextLayerSize(layer: PostcardTextLayer, orientation: PostcardOrientation): number {
  const content = layer.text.trim();
  const length = Array.from(content).length;
  if (length === 0 || length > TITLE_MAX_LENGTH || content.includes('\n')) return layer.size;
  const shape = cardSize(orientation, 1);
  // Tout en « petits côtés » de carte : la largeur disponible et la largeur estimée du texte.
  const available = (layer.width * shape.width) / shape.unit;
  const [upper, lower] = GLYPH_WIDTH[layer.font];
  const perLetter = (layer.uppercase ? upper : lower) + layer.spacing;
  const needed = (length * perLetter + PLATE_PADDING[layer.plate]) * layer.size;
  // Petite tolérance : un texte déjà ajusté ne doit pas être réduit une seconde fois à cause des arrondis.
  if (needed <= available + 1e-9) return layer.size;
  const fitted = Math.floor(((layer.size * available) / needed) * 1000) / 1000;
  return Math.max(POSTCARD_LIMITS.textSizeMin, fitted);
}

export function defaultStickerLayer(id: string): PostcardStickerLayer {
  return {
    id,
    kind: 'sticker',
    x: 0.5,
    y: 0.5,
    rotation: 0,
    mode: 'art',
    emoji: '',
    art: 'heart',
    color: STAMP_RED,
    text: '',
    subtext: '',
    size: 0.24,
  };
}

export function defaultBackDesign(): PostcardBackDesign {
  return {
    paper: 'white',
    message: '',
    font: 'caveat',
    size: 0.056,
    ink: INK,
    align: 'left',
    closing: '',
    signatureText: '',
    signature: { strokes: [], color: INK, width: 0.01 },
    stamp: { mode: 'art', art: 'lighthouse', emoji: '', photoSlot: 0, color: STAMP_RED, label: '', value: '' },
    postmark: { enabled: true, place: '', date: '', color: INK },
    airmail: false,
    recipient: { name: '', lines: [] },
  };
}

/** Carte vierge : une photo plein cadre, fond blanc, aucun texte. */
export function createBlankDesign(orientation: PostcardOrientation = 'landscape'): PostcardDesign {
  return {
    version: POSTCARD_DESIGN_VERSION,
    orientation,
    templateId: null,
    front: {
      layout: 'full',
      photos: emptyPhotoSlots(),
      frame: 'none',
      frameColor: WHITE,
      background: { kind: 'color', color: WHITE },
      layers: [],
    },
    back: defaultBackDesign(),
  };
}

// ---------------------------------------------------------------------------
// Relecture tolérante
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown): Raw {
  return isRecord(value) ? value : {};
}

/** Nombre borné ; la valeur de secours si ce n'est pas un nombre fini. */
export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function text(value: unknown, maxLength: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** Vrai pour une couleur hexadécimale (`#RGB`, `#RRGGBB` ou `#RRGGBBAA`). */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value);
}

function color(value: unknown, fallback: string): string {
  return isHexColor(value) ? value.toUpperCase() : fallback;
}

/** Angle ramené entre -180 (exclu) et 180 degrés. */
export function normalizeRotation(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const turned = ((((value + 180) % 360) + 360) % 360) - 180;
  // -180 et 180 désignent le même angle : on garde 180.
  return turned === -180 ? 180 : Math.round(turned * 100) / 100;
}

/** Photo valide (chemin non vide, taille positive) ou `null`. */
export function normalizePhoto(value: unknown): PostcardPhoto | null {
  if (!isRecord(value)) return null;
  const file = typeof value.file === 'string' ? value.file.trim() : '';
  if (file === '') return null;
  const photo: PostcardPhoto = {
    file,
    width: Math.round(clampNumber(value.width, 0, 100000, 0)),
    height: Math.round(clampNumber(value.height, 0, 100000, 0)),
  };
  if (typeof value.authorId === 'string' && value.authorId !== '') photo.authorId = value.authorId.slice(0, 80);
  return photo;
}

/** Emplacement photo remis dans ses bornes (zoom, déplacement, filtre connu). */
export function normalizePhotoSlot(value: unknown): PostcardPhotoSlot {
  const raw = record(value);
  return {
    photo: normalizePhoto(raw.photo),
    zoom: clampNumber(raw.zoom, POSTCARD_LIMITS.zoomMin, POSTCARD_LIMITS.zoomMax, 1),
    offsetX: clampNumber(raw.offsetX, -1, 1, 0),
    offsetY: clampNumber(raw.offsetY, -1, 1, 0),
    filter: oneOf(raw.filter, POSTCARD_FILTER_IDS, 'none'),
  };
}

/** Fond remis d'aplomb (couleurs valides, motif et papier connus). */
export function normalizeBackground(value: unknown): PostcardBackground {
  const raw = record(value);
  switch (raw.kind) {
    case 'gradient':
      return {
        kind: 'gradient',
        from: color(raw.from, WHITE),
        to: color(raw.to, '#DFF1F3'),
        angle: clampNumber(raw.angle, 0, 360, 180),
      };
    case 'paper':
      return { kind: 'paper', paper: oneOf(raw.paper, POSTCARD_PAPER_IDS, 'cream') };
    case 'pattern':
      return {
        kind: 'pattern',
        pattern: oneOf(raw.pattern, POSTCARD_PATTERN_IDS, 'dots'),
        color: color(raw.color, '#F2603F'),
        ground: color(raw.ground, WHITE),
      };
    default:
      return { kind: 'color', color: color(raw.color, WHITE) };
  }
}

/** Calque remis dans ses bornes ; `null` si ce n'est ni un texte ni un autocollant. */
export function normalizeLayer(value: unknown, id: string): PostcardLayer | null {
  if (!isRecord(value)) return null;
  const base = {
    id,
    x: clampNumber(value.x, 0, 1, 0.5),
    y: clampNumber(value.y, 0, 1, 0.5),
    rotation: normalizeRotation(value.rotation),
  };
  if (value.kind === 'text') {
    const fallback = defaultTextLayer(id);
    return {
      ...base,
      kind: 'text',
      text: text(value.text, POSTCARD_LIMITS.textLength),
      font: oneOf(value.font, POSTCARD_FONT_IDS, fallback.font),
      size: clampNumber(value.size, POSTCARD_LIMITS.textSizeMin, POSTCARD_LIMITS.textSizeMax, fallback.size),
      color: color(value.color, fallback.color),
      width: clampNumber(value.width, POSTCARD_LIMITS.textWidthMin, POSTCARD_LIMITS.textWidthMax, fallback.width),
      align: oneOf(value.align, TEXT_ALIGNS, fallback.align),
      uppercase: bool(value.uppercase, false),
      spacing: clampNumber(value.spacing, POSTCARD_LIMITS.spacingMin, POSTCARD_LIMITS.spacingMax, 0),
      effect: oneOf(value.effect, TEXT_EFFECTS, 'none'),
      effectColor: color(value.effectColor, fallback.effectColor),
      plate: oneOf(value.plate, TEXT_PLATES, 'none'),
      plateColor: color(value.plateColor, fallback.plateColor),
    };
  }
  if (value.kind === 'sticker') {
    const fallback = defaultStickerLayer(id);
    const emoji = text(value.emoji, 16);
    // Un autocollant « émoji » sans émoji n'afficherait rien : on retombe sur le dessin.
    const mode = value.mode === 'emoji' && emoji !== '' ? 'emoji' : 'art';
    return {
      ...base,
      kind: 'sticker',
      mode,
      emoji,
      art: oneOf(value.art, POSTCARD_STICKER_IDS, fallback.art),
      color: color(value.color, fallback.color),
      text: text(value.text, POSTCARD_LIMITS.shortTextLength),
      subtext: text(value.subtext, POSTCARD_LIMITS.shortTextLength),
      size: clampNumber(value.size, POSTCARD_LIMITS.stickerSizeMin, POSTCARD_LIMITS.stickerSizeMax, fallback.size),
    };
  }
  return null;
}

function normalizeLayers(value: unknown): PostcardLayer[] {
  if (!Array.isArray(value)) return [];
  const layers: PostcardLayer[] = [];
  const used = new Set<string>();
  for (const item of value.slice(0, POSTCARD_LIMITS.layers)) {
    const wanted = isRecord(item) && typeof item.id === 'string' && item.id !== '' ? item.id : '';
    // Identifiant manquant ou en double : on en fabrique un nouveau, stable pour ce dessin.
    let id = wanted;
    let counter = layers.length + 1;
    while (id === '' || used.has(id)) {
      id = `l${counter}`;
      counter += 1;
    }
    const layer = normalizeLayer(item, id);
    if (layer) {
      used.add(id);
      layers.push(layer);
    }
  }
  return layers;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function normalizeStrokes(value: unknown): number[][] {
  if (!Array.isArray(value)) return [];
  const strokes: number[][] = [];
  for (const item of value.slice(0, POSTCARD_LIMITS.signatureStrokes)) {
    if (!Array.isArray(item)) continue;
    const values = item
      .slice(0, POSTCARD_LIMITS.strokeValues)
      .filter((entry): entry is number => typeof entry === 'number' && Number.isFinite(entry))
      .map((entry) => round3(Math.min(1, Math.max(0, entry))));
    // Un trait a besoin d'au moins un point complet (x, y).
    const even = values.length - (values.length % 2);
    if (even >= 2) strokes.push(values.slice(0, even));
  }
  return strokes;
}

/** Verso remis d'aplomb. */
export function normalizeBack(value: unknown): PostcardBackDesign {
  const raw = record(value);
  const fallback = defaultBackDesign();
  const signature = record(raw.signature);
  const stamp = record(raw.stamp);
  const postmark = record(raw.postmark);
  const recipient = record(raw.recipient);
  const stampEmoji = text(stamp.emoji, 16);
  let stampMode = oneOf(stamp.mode, STAMP_MODES, fallback.stamp.mode);
  if (stampMode === 'emoji' && stampEmoji === '') stampMode = 'art';
  return {
    paper: oneOf(raw.paper, POSTCARD_BACK_PAPER_IDS, fallback.paper),
    message: text(raw.message, POSTCARD_LIMITS.messageLength),
    font: oneOf(raw.font, POSTCARD_FONT_IDS, fallback.font),
    size: clampNumber(raw.size, POSTCARD_LIMITS.messageSizeMin, POSTCARD_LIMITS.messageSizeMax, fallback.size),
    ink: color(raw.ink, fallback.ink),
    align: oneOf(raw.align, TEXT_ALIGNS, fallback.align),
    closing: text(raw.closing, POSTCARD_LIMITS.shortTextLength),
    signatureText: text(raw.signatureText, POSTCARD_LIMITS.shortTextLength),
    signature: {
      strokes: normalizeStrokes(signature.strokes),
      color: color(signature.color, fallback.signature.color),
      width: clampNumber(signature.width, POSTCARD_LIMITS.penWidthMin, POSTCARD_LIMITS.penWidthMax, fallback.signature.width),
    },
    stamp: {
      mode: stampMode,
      art: oneOf(stamp.art, POSTCARD_STAMP_IDS, fallback.stamp.art),
      emoji: stampEmoji,
      photoSlot: Math.round(clampNumber(stamp.photoSlot, 0, POSTCARD_LIMITS.photoSlots - 1, 0)),
      color: color(stamp.color, fallback.stamp.color),
      label: text(stamp.label, 24),
      value: text(stamp.value, 16),
    },
    postmark: {
      enabled: bool(postmark.enabled, fallback.postmark.enabled),
      place: text(postmark.place, 28),
      date: text(postmark.date, 20),
      color: color(postmark.color, fallback.postmark.color),
    },
    airmail: bool(raw.airmail, false),
    recipient: {
      name: text(recipient.name, POSTCARD_LIMITS.shortTextLength),
      lines: (Array.isArray(recipient.lines) ? recipient.lines : [])
        .slice(0, POSTCARD_LIMITS.recipientLines)
        .map((line) => text(line, POSTCARD_LIMITS.shortTextLength)),
    },
  };
}

/**
 * Rend TOUJOURS un dessin valide à partir d'une valeur inconnue (ancienne version, champ manquant,
 * donnée abîmée) : chaque champ absent ou incorrect prend sa valeur par défaut, chaque nombre est
 * ramené dans ses bornes. Ne lève jamais d'erreur.
 */
export function normalizeDesign(value: unknown): PostcardDesign {
  const raw = record(value);
  const front = record(raw.front);
  const photos = Array.isArray(front.photos) ? front.photos : [];
  return {
    version: POSTCARD_DESIGN_VERSION,
    orientation: raw.orientation === 'portrait' ? 'portrait' : 'landscape',
    templateId: typeof raw.templateId === 'string' && raw.templateId !== '' ? raw.templateId.slice(0, 40) : null,
    front: {
      layout: oneOf(front.layout, POSTCARD_LAYOUT_IDS, 'full'),
      photos: Array.from({ length: POSTCARD_LIMITS.photoSlots }, (_, index) => normalizePhotoSlot(photos[index])),
      frame: oneOf(front.frame, POSTCARD_FRAME_IDS, 'none'),
      frameColor: color(front.frameColor, WHITE),
      background: normalizeBackground(front.background),
      layers: normalizeLayers(front.layers),
    },
    back: normalizeBack(raw.back),
  };
}

// ---------------------------------------------------------------------------
// Fichiers et comparaison
// ---------------------------------------------------------------------------

/**
 * Chemins relatifs de TOUS les fichiers (photos) utilisés par le dessin d'une carte, sans doublon.
 * Sert à les effacer avec la carte et à vérifier qu'ils sont bien sur le téléphone (hors ligne).
 * Tolère un dessin incomplet (vieille carte) : il renvoie alors ce qu'il trouve.
 */
export function postcardDesignFiles(design: PostcardDesign | null | undefined): string[] {
  const photos = isRecord(design) && isRecord(design.front) && Array.isArray(design.front.photos) ? design.front.photos : [];
  const files = new Set<string>();
  for (const slot of photos as unknown[]) {
    const photo = isRecord(slot) ? slot.photo : null;
    if (isRecord(photo) && typeof photo.file === 'string' && photo.file !== '') files.add(photo.file);
  }
  return Array.from(files);
}

/**
 * Participants dont une photo figure sur la carte (photos venues de l'album d'un autre), sans doublon.
 * L'écran s'en sert pour rappeler de demander leur accord.
 */
export function postcardPhotoAuthors(design: PostcardDesign | null | undefined): string[] {
  const photos = isRecord(design) && isRecord(design.front) && Array.isArray(design.front.photos) ? design.front.photos : [];
  const authors = new Set<string>();
  for (const slot of photos as unknown[]) {
    const photo = isRecord(slot) ? slot.photo : null;
    if (isRecord(photo) && typeof photo.authorId === 'string' && photo.authorId !== '') authors.add(photo.authorId);
  }
  return Array.from(authors);
}

/** Vrai si deux dessins sont identiques (même contenu, champ par champ). */
export function sameDesign(a: PostcardDesign, b: PostcardDesign): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** Vrai si la carte n'a encore aucune photo. */
export function hasNoPhoto(design: PostcardDesign): boolean {
  return postcardDesignFiles(design).length === 0;
}
