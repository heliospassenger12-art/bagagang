/**
 * Catalogue des autocollants et des timbres (les dessins eux-mêmes sont dans le rendu), palette
 * d'émojis classée, et lecture d'un émoji saisi au clavier.
 */
import { PICTURE_STICKER_IDS, PICTURE_STICKERS, type PictureStickerId } from './postcardPictures';
import type { PostcardFontId, PostcardStampId, PostcardStickerId } from './postcards';

export interface StickerBox {
  /** Zone du texte dans l'autocollant, en fraction de sa largeur et de sa hauteur. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StickerMeta {
  id: PostcardStickerId;
  /** Largeur divisée par hauteur. */
  aspect: number;
  /** L'autocollant porte un texte modifiable. */
  hasText: boolean;
  /** Il porte aussi une seconde ligne (la date du tampon). */
  hasSubtext: boolean;
  /** Zone où s'écrit le texte. */
  textBox: StickerBox | null;
  defaultColor: string;
}

function plain(id: PostcardStickerId, defaultColor: string): StickerMeta {
  return { id, aspect: 1, hasText: false, hasSubtext: false, textBox: null, defaultColor };
}

/** Les scènes illustrées gardent leurs couleurs : la couleur ne sert pas. */
const PICTURE_META = Object.fromEntries(
  PICTURE_STICKER_IDS.map((id) => [id, { ...plain(id, '#FFFFFF'), aspect: PICTURE_STICKERS[id] }]),
) as Record<PictureStickerId, StickerMeta>;

export const STICKER_META: Record<PostcardStickerId, StickerMeta> = {
  ...PICTURE_META,
  plane: plain('plane', '#2D6CDF'),
  compass: plain('compass', '#0A7E8C'),
  sun: plain('sun', '#F5B700'),
  palm: plain('palm', '#1E9E6A'),
  heart: plain('heart', '#D6453D'),
  star: plain('star', '#F5B700'),
  camera: plain('camera', '#1F2A33'),
  suitcase: plain('suitcase', '#F2603F'),
  mountain: plain('mountain', '#6B5BD2'),
  wave: plain('wave', '#0A7E8C'),
  anchor: plain('anchor', '#1D3557'),
  pin: plain('pin', '#D6453D'),
  arrow: plain('arrow', '#1F2A33'),
  banner: {
    id: 'banner',
    aspect: 3.4,
    hasText: true,
    hasSubtext: false,
    textBox: { x: 0.12, y: 0.2, w: 0.76, h: 0.52 },
    defaultColor: '#0A7E8C',
  },
  seal: {
    id: 'seal',
    aspect: 1,
    hasText: true,
    hasSubtext: true,
    textBox: { x: 0.14, y: 0.24, w: 0.72, h: 0.52 },
    defaultColor: '#8C1D2F',
  },
  ribbon: {
    id: 'ribbon',
    aspect: 3,
    hasText: true,
    hasSubtext: false,
    textBox: { x: 0.14, y: 0.22, w: 0.72, h: 0.56 },
    defaultColor: '#E0457B',
  },
  globe: plain('globe', '#2D6CDF'),
  sailboat: plain('sailboat', '#0A7E8C'),
  sunglasses: plain('sunglasses', '#1F2A33'),
  icecream: plain('icecream', '#E0457B'),
  bubble: {
    id: 'bubble',
    aspect: 1.5,
    hasText: true,
    hasSubtext: false,
    textBox: { x: 0.1, y: 0.1, w: 0.8, h: 0.56 },
    defaultColor: '#FFFFFF',
  },
};

/**
 * Police du texte écrit sur un autocollant : tampon en Bebas, bulle en Caveat, bannière et ruban en
 * Pacifico. (La seconde ligne du tampon, la date, est en Special Elite.)
 */
export function stickerTextFont(art: PostcardStickerId): PostcardFontId {
  return art === 'seal' ? 'bebas' : art === 'bubble' ? 'caveat' : 'pacifico';
}

/** Couleur conseillée pour chaque dessin de timbre. */
export const STAMP_DEFAULT_COLORS: Record<PostcardStampId, string> = {
  lighthouse: '#C8443C',
  sunset: '#F2603F',
  mountain: '#6B5BD2',
  palm: '#1E9E6A',
  plane: '#2D6CDF',
  sailboat: '#0A7E8C',
  monument: '#8A5A2B',
  heart: '#E0457B',
  balloon: '#F5B700',
};

export type EmojiGroupId = 'travel' | 'places' | 'nature' | 'food' | 'fun' | 'love';

export interface EmojiGroup {
  id: EmojiGroupId;
  emojis: readonly string[];
}

/** Palette d'émojis classée (l'éditeur accepte aussi n'importe quel émoji saisi au clavier). */
export const EMOJI_GROUPS: readonly EmojiGroup[] = [
  { id: 'travel', emojis: ['✈️', '🧳', '🗺️', '🧭', '📸', '🚆', '🚗', '🚲', '⛵', '🚠', '🎒', '🛵', '🚌', '🛳️', '🏕️', '🎫'] },
  { id: 'places', emojis: ['🏖️', '🏝️', '🏔️', '🏛️', '🗼', '🗽', '🏰', '⛩️', '🌋', '🏜️', '🌉', '🎡', '⛪', '🕌', '🏟️', '🌆'] },
  { id: 'nature', emojis: ['☀️', '🌴', '🌊', '🌸', '🌺', '🍂', '❄️', '🌈', '⭐', '🌙', '🐚', '🦩', '🐬', '🦜', '🌵', '🔥'] },
  { id: 'food', emojis: ['🍕', '🍝', '🍦', '🥐', '🍷', '🍹', '☕', '🍉', '🥥', '🍣', '🌮', '🧀', '🥖', '🍓', '🍺', '🥗'] },
  { id: 'fun', emojis: ['😎', '🤩', '😍', '🥳', '😂', '🤿', '🏄', '⛷️', '🎉', '🎶', '👋', '👍', '🙌', '💃', '🕺', '🤳'] },
  { id: 'love', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '💕', '💌', '😘', '🥰', '🤗', '💋', '🫶', '💖', '🌹', '✨'] },
];

function isRegionalIndicator(code: number): boolean {
  return code >= 0x1f1e6 && code <= 0x1f1ff;
}

function isSkinTone(code: number): boolean {
  return code >= 0x1f3fb && code <= 0x1f3ff;
}

function isTag(code: number): boolean {
  return code >= 0xe0020 && code <= 0xe007f;
}

/** Vrai si le point de code démarre (probablement) un émoji. */
function startsEmoji(code: number): boolean {
  return (
    (code >= 0x1f000 && code <= 0x1faff) ||
    (code >= 0x2600 && code <= 0x27bf) ||
    (code >= 0x2300 && code <= 0x23ff) ||
    (code >= 0x2b00 && code <= 0x2bff) ||
    (code >= 0x2190 && code <= 0x21ff) ||
    code === 0x00a9 ||
    code === 0x00ae ||
    code === 0x203c ||
    code === 0x2049 ||
    code === 0x2122 ||
    code === 0x2139 ||
    code === 0x3030 ||
    code === 0x303d ||
    code === 0x3297 ||
    code === 0x3299
  );
}

/**
 * Premier émoji d'un texte saisi au clavier, avec tout ce qui va avec (couleur de peau, drapeau,
 * famille composée…). Renvoie une chaîne vide si le texte ne contient aucun émoji.
 */
export function firstEmoji(input: string): string {
  const points = Array.from(typeof input === 'string' ? input : '');
  for (let start = 0; start < points.length; start += 1) {
    const code = points[start].codePointAt(0) ?? 0;
    // Chiffre ou symbole suivi de « touche » (ex. 1️⃣).
    const keycap =
      /[0-9#*]/.test(points[start]) &&
      (points[start + 1] === '⃣' || (points[start + 1] === '️' && points[start + 2] === '⃣'));
    if (!startsEmoji(code) && !keycap) continue;

    let end = start + 1;
    if (isRegionalIndicator(code)) {
      // Un drapeau = deux lettres « régionales ».
      if (end < points.length && isRegionalIndicator(points[end].codePointAt(0) ?? 0)) end += 1;
      return points.slice(start, end).join('');
    }
    while (end < points.length) {
      const next = points[end].codePointAt(0) ?? 0;
      if (next === 0xfe0f || next === 0x20e3 || isSkinTone(next) || isTag(next)) {
        end += 1;
      } else if (next === 0x200d && end + 1 < points.length) {
        // Liaison invisible : l'émoji suivant fait partie du même dessin.
        end += 2;
      } else {
        break;
      }
    }
    return points.slice(start, end).join('');
  }
  return '';
}
