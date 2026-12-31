/**
 * Place prise par un texte du recto : estimée sans rien dessiner, plutôt large. Elle fait tenir un titre dans sa largeur
 * et empêche deux textes de se toucher. L'aperçu et l'image finale lisent les mêmes calques et les mêmes mesures d'ici.
 */
import { POSTCARD_LIMITS, cardSize, type PostcardFontId, type PostcardLayer, type PostcardOrientation, type PostcardTextLayer, type PostcardTextPlate } from './postcards';

/** Hauteur d'une ligne, en multiple de la taille : assez grande pour ne couper ni accents ni jambages. */
export const POSTCARD_LINE_HEIGHT: Record<PostcardFontId, number> = {
  system: 1.22,
  caveat: 1.18,
  pacifico: 1.62,
  playfair: 1.26,
  bebas: 1.12,
  elite: 1.24,
  marker: 1.36,
  dancing: 1.3,
  fredoka: 1.22,
};

/** Marges de la plaque posée derrière un texte, en multiple de la taille : [de chaque côté, en haut et en bas]. */
export const POSTCARD_PLATE_PADDING: Record<PostcardTextPlate, readonly [number, number]> = {
  none: [0, 0],
  pill: [0.55, 0.16],
  label: [0.42, 0.14],
  ribbon: [0.85, 0.16],
};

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

const lettersIn = (text: string): number => Array.from(text).length;
const letterWidth = ({ font, uppercase, spacing }: PostcardTextLayer): number => GLYPH_WIDTH[font][uppercase ? 0 : 1] + spacing;

/** Largeur donnée au texte, en petits côtés de carte. */
function roomFor(layer: PostcardTextLayer, orientation: PostcardOrientation): number {
  const shape = cardSize(orientation, 1);
  return (layer.width * shape.width) / shape.unit;
}

/** Au-delà, ce n'est plus un titre : le texte est fait pour passer à la ligne. */
const TITLE_MAX_LENGTH = 28;

/**
 * Taille à donner à un TITRE (texte court, sur une seule ligne) pour qu'il tienne dans sa largeur
 * sans passer à la ligne. Ne grossit jamais le texte ; ne touche pas aux textes longs.
 * Utile en format portrait, où la carte est plus étroite.
 */
export function fitTextLayerSize(layer: PostcardTextLayer, orientation: PostcardOrientation): number {
  const content = layer.text.trim();
  const length = lettersIn(content);
  if (length === 0 || length > TITLE_MAX_LENGTH || content.includes('\n')) return layer.size;
  // Tout en « petits côtés » de carte : la largeur disponible et la largeur estimée du texte.
  const available = roomFor(layer, orientation);
  const needed = (length * letterWidth(layer) + 2 * POSTCARD_PLATE_PADDING[layer.plate][0]) * layer.size;
  // Petite tolérance : un texte déjà ajusté ne doit pas être réduit une seconde fois à cause des arrondis.
  if (needed <= available + 1e-9) return layer.size;
  const fitted = Math.floor(((layer.size * available) / needed) * 1000) / 1000;
  return Math.max(POSTCARD_LIMITS.textSizeMin, fitted);
}

/** Lignes d'un texte dans `room` lettres de large : il se coupe aux espaces, après un trait d'union, sinon dans le mot. */
function linesOf(text: string, room: number): number[] {
  const lines: number[] = [];
  for (const paragraph of text.split('\n')) {
    let used = 0;
    for (const piece of paragraph.match(/[^\s-]*-+|[^\s-]+|\s+/g) ?? []) {
      let wide = lettersIn(piece);
      if (piece.trim() === '') {
        used += used > 0 ? wide : 0;
        continue;
      }
      if (used > 0 && used + wide > room) {
        lines.push(used);
        used = 0;
      }
      for (; wide > room; wide -= room) lines.push(room);
      used += wide;
    }
    lines.push(used);
  }
  return lines;
}

/** Largeur et hauteur du bloc de texte, plaque comprise, en petits côtés de carte. */
function blockOf(layer: PostcardTextLayer, orientation: PostcardOrientation): { wide: number; tall: number; lines: number } {
  const [sides, ends] = POSTCARD_PLATE_PADDING[layer.plate];
  const letter = letterWidth(layer) * layer.size;
  const lines = linesOf(layer.text.trim(), Math.max(1, Math.floor((roomFor(layer, orientation) - 2 * sides * layer.size) / letter + 1e-9)));
  return {
    wide: Math.max(...lines) * letter + 2 * sides * layer.size,
    tall: (lines.length * POSTCARD_LINE_HEIGHT[layer.font] + 2 * ends) * layer.size,
    lines: lines.length,
  };
}

/** Un nom très long passe à la ligne : son bloc ne prend pas plus de place, en petits côtés de carte. */
const LONG_TITLE_TALL = 0.2;

/** Le titre d'un modèle : sur une ligne s'il est court, sinon dans un bloc qui reste à sa place. */
export function fitTemplateTitle(layer: PostcardTextLayer, orientation: PostcardOrientation): PostcardTextLayer {
  let fitted = { ...layer, size: fitTextLayerSize(layer, orientation) };
  for (;;) {
    const { lines, tall } = blockOf(fitted, orientation);
    if (lines < 2 || tall <= LONG_TITLE_TALL || fitted.size <= POSTCARD_LIMITS.textSizeMin) return fitted;
    fitted = { ...fitted, size: Math.max(POSTCARD_LIMITS.textSizeMin, Math.round((fitted.size - 0.001) * 1000) / 1000) };
  }
}

/** Espace gardé entre deux textes, en petits côtés de carte. */
const TEXT_GAP = 0.012;
/** Au-delà, le texte est posé de côté ou à la verticale : il n'a pas de « dessus ». */
const NEARLY_FLAT = 20;

/** Ce qu'il manque entre deux textes l'un sous l'autre pour qu'ils ne se touchent pas (0 : ils sont assez loin). */
function missingRoom(above: PostcardTextLayer, below: PostcardTextLayer, orientation: PostcardOrientation): number {
  if (Math.abs(above.rotation) > NEARLY_FLAT || Math.abs(below.rotation) > NEARLY_FLAT) return 0;
  const shape = cardSize(orientation, 1);
  const [upper, lower] = [blockOf(above, orientation), blockOf(below, orientation)];
  if ((Math.abs(above.x - below.x) * shape.width) / shape.unit >= (upper.wide + lower.wide) / 2) return 0;
  // Un texte penché descend d'un côté et monte de l'autre.
  const slant = (wide: number, rotation: number) => (wide / 2) * Math.abs(Math.sin((rotation * Math.PI) / 180));
  const needed = (upper.tall + lower.tall) / 2 + slant(upper.wide, above.rotation) + slant(lower.wide, below.rotation) + TEXT_GAP;
  return Math.max(0, needed - ((below.y - above.y) * shape.height) / shape.unit);
}

/**
 * Deux textes ne se touchent jamais : celui du dessus remonte, juste ce qu'il faut (« Faro » au-dessus de « mai 2027 »).
 * `was` : les mêmes calques dans l'autre format ; deux textes que la personne avait posés l'un sur l'autre le restent.
 */
export function spreadTexts(layers: PostcardLayer[], orientation: PostcardOrientation, was?: { layers: PostcardLayer[]; orientation: PostcardOrientation }): PostcardLayer[] {
  const { height, unit } = cardSize(orientation, 1);
  const texts = layers.filter((layer) => layer.kind === 'text').sort((a, b) => b.y - a.y);
  const placed: PostcardTextLayer[] = [];
  for (const text of texts) {
    let moved = text;
    for (const below of placed) {
      const pair = was && [text.id, below.id].map((id) => was.layers.find((layer) => layer.id === id));
      if (pair && pair[0]?.kind === 'text' && pair[1]?.kind === 'text' && missingRoom(pair[0], pair[1], was.orientation) > TEXT_GAP) continue;
      const missing = missingRoom(moved, below, orientation);
      if (missing > 0) moved = { ...moved, y: Math.max(0, Math.floor((moved.y - (missing * unit) / height) * 1000) / 1000) };
    }
    placed.push(moved);
  }
  if (placed.every((text, index) => text === texts[index])) return layers;
  return layers.map((layer) => placed.find((text) => text.id === layer.id) ?? layer);
}
