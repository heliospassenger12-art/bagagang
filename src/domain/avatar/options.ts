/**
 * L'avatar : tout ce qui se règle, et sa « recette » (une ligne de texte très courte).
 *
 * La recette commence par le numéro de version, puis donne UN signe par réglage, dans l'ordre de `AVATAR_PARTS`.
 * Pour ne jamais abîmer un avatar déjà créé : on AJOUTE des choix et des réglages À LA FIN, on n'en retire pas, on ne change pas
 * l'ordre. Un signe inconnu (application plus récente chez un ami) redevient le premier choix.
 */

/** Couleurs de cheveux, de sourcils et de barbe. */
export const HAIR_COLORS = [
  'black', 'darkBrown', 'brown', 'chestnut', 'lightBrown', 'darkBlond', 'blond', 'platinum', 'ginger', 'auburn', 'grey', 'white',
  'pink', 'lagoon', 'blue', 'purple', 'red', 'green',
] as const;

/** Couleurs des habits et des accessoires. */
export const CLOTH_COLORS = [
  'coral', 'sun', 'lagoon', 'sand', 'white', 'black', 'navy', 'sky', 'pink', 'lilac', 'green', 'khaki', 'orange', 'red', 'burgundy',
  'brown', 'grey', 'denim', 'mint', 'purple',
] as const;

export const AVATAR_OPTIONS = {
  // Peau et visage
  skin: ['s3', 's1', 's2', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12'],
  face: ['oval', 'round', 'square', 'heart', 'long', 'diamond', 'full'],
  ears: ['medium', 'small', 'large'],
  freckles: ['none', 'light', 'many'],
  spot: ['none', 'left', 'right', 'lip', 'chin'],
  blush: ['soft', 'none', 'strong'],
  age: ['none', 'soft', 'marked'],
  // Yeux
  eyes: ['almond', 'round', 'wide', 'droopy', 'upturned', 'narrow', 'sleepy', 'smiling', 'wink'],
  eyeColor: ['brown', 'dark', 'hazel', 'amber', 'green', 'sea', 'blue', 'lightBlue', 'grey', 'violet'],
  eyeSize: ['medium', 'small', 'large'],
  eyeGap: ['medium', 'close', 'far'],
  eyeHeight: ['medium', 'high', 'low'],
  lashes: ['none', 'fine', 'long', 'wing', 'full'],
  shadow: ['none', 'rose', 'gold', 'lagoon', 'violet', 'smoke', 'green'],
  brows: ['natural', 'arched', 'straight', 'round', 'bold', 'thin', 'angled', 'mono'],
  browHeight: ['medium', 'high', 'low'],
  browColor: ['same', ...HAIR_COLORS],
  // Nez et bouche
  nose: ['button', 'round', 'straight', 'wide', 'hook', 'snub', 'thin', 'long'],
  noseSize: ['medium', 'small', 'large'],
  mouth: ['smile', 'grin', 'soft', 'laugh', 'smirk', 'calm', 'kiss', 'tongue', 'oh', 'teeth'],
  lips: ['medium', 'thin', 'full'],
  lipColor: ['natural', 'rose', 'coral', 'red', 'berry', 'brown', 'plum'],
  // Cheveux et barbe
  hair: [
    'short', 'side', 'crop', 'quiff', 'fade', 'spiky', 'curlyShort', 'afroShort', 'afro', 'pixie', 'bowl', 'mullet', 'mohawk', 'shaved',
    'bald', 'balding', 'bob', 'bobFringe', 'wavyMid', 'curlyMid', 'long', 'longFringe', 'longWavy', 'longCurly', 'bun', 'lowBun', 'pony',
    'pigtails', 'braids', 'sideBraid', 'cornrows', 'locs', 'boxBraids', 'puffs',
  ],
  hairColor: HAIR_COLORS,
  hairTips: ['none', ...HAIR_COLORS],
  beard: ['none', 'stubble', 'moustache', 'handlebar', 'goatee', 'short', 'full', 'long'],
  beardColor: ['same', ...HAIR_COLORS],
  // Sur la tête
  hat: ['none', 'cap', 'capBack', 'bucket', 'straw', 'beanie', 'beret', 'bandana', 'scarf', 'turban', 'flowers', 'headphones', 'goggles', 'helmet', 'explorer'],
  hatColor: CLOTH_COLORS,
  glasses: ['none', 'round', 'square', 'cat', 'aviator', 'half', 'sunRound', 'sunSquare', 'sunAviator', 'heart'],
  glassesColor: ['black', 'gold', 'silver', 'brown', 'coral', 'lagoon', 'sand', 'red', 'white', 'purple'],
  earrings: ['none', 'studs', 'hoops', 'bigHoops', 'drops'],
  piercing: ['none', 'nose', 'septum', 'brow'],
  aid: ['none', 'sand', 'lagoon', 'coral'],
  jewel: ['gold', 'silver', 'pearl', 'coral', 'lagoon'],
  // Silhouette
  build: ['regular', 'slim', 'broad', 'curvy', 'round'],
  height: ['medium', 'short', 'tall'],
  stance: ['standing', 'wheelchair'],
  pose: ['relaxed', 'wave', 'hips', 'cheer'],
  // Habits
  top: ['tee', 'tank', 'longSleeve', 'polo', 'shirt', 'openShirt', 'hoodie', 'sweater', 'turtleneck', 'jersey', 'dress', 'longDress', 'dungarees', 'jumpsuit'],
  topColor: CLOTH_COLORS,
  pattern: ['plain', 'stripes', 'bands', 'checks', 'dots', 'flowers', 'leaves', 'plane', 'sun', 'heart'],
  patternColor: ['white', ...CLOTH_COLORS],
  jacket: ['none', 'overshirt', 'denim', 'puffer', 'vest', 'raincoat', 'blazer', 'cardigan'],
  jacketColor: CLOTH_COLORS,
  bottom: ['jeans', 'chinos', 'joggers', 'cargo', 'shorts', 'skirt', 'longSkirt', 'leggings', 'wide'],
  bottomColor: CLOTH_COLORS,
  shoes: ['sneakers', 'highTops', 'hiking', 'sandals', 'flipFlops', 'boots', 'flats', 'bare'],
  shoesColor: CLOTH_COLORS,
  socks: ['none', 'white', 'coral', 'sun', 'lagoon', 'black'],
  // En voyage
  neck: ['none', 'camera', 'scarf', 'necklace', 'pearls', 'garland', 'headphones', 'bandana'],
  neckColor: CLOTH_COLORS,
  bag: ['none', 'backpack', 'belt', 'crossbody', 'tote'],
  bagColor: CLOTH_COLORS,
  item: ['none', 'suitcase', 'surfboard', 'skis', 'poles', 'icecream', 'cup', 'map', 'guitar', 'ball', 'float'],
  itemColor: CLOTH_COLORS,
  // Le fond
  backdrop: ['mine', 'rays', 'sea', 'mountain', 'desert', 'snow', 'night', 'jungle', 'city', 'sunset'],
} as const;

export type AvatarPart = keyof typeof AVATAR_OPTIONS;
export type AvatarLook = { [Part in AvatarPart]: (typeof AVATAR_OPTIONS)[Part][number] };

export const AVATAR_PARTS = Object.keys(AVATAR_OPTIONS) as AvatarPart[];

const VERSION = '1';
/** Un signe par choix : 62 choix au plus pour un même réglage. */
const SIGNS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Longueur au-delà de laquelle ce n'est pas une recette. */
const MOST_SIGNS = 120;

export const choicesOf = (part: AvatarPart): readonly string[] => AVATAR_OPTIONS[part];

/** Le premier choix partout : point de départ, et valeur de secours. */
export const PLAIN_LOOK = Object.fromEntries(AVATAR_PARTS.map((part) => [part, AVATAR_OPTIONS[part][0]])) as unknown as AvatarLook;

export function writeAvatar(look: AvatarLook): string {
  return VERSION + AVATAR_PARTS.map((part) => SIGNS[Math.max(0, choicesOf(part).indexOf(look[part]))]).join('');
}

/** Lit une recette, d'où qu'elle vienne. `null` si ce n'en est pas une : on montre alors les initiales. */
export function readAvatar(recipe: unknown): AvatarLook | null {
  if (typeof recipe !== 'string' || recipe.length < 2 || recipe.length > MOST_SIGNS || !/^1[0-9a-zA-Z]+$/.test(recipe)) return null;
  return Object.fromEntries(
    AVATAR_PARTS.map((part, index) => [part, choicesOf(part)[SIGNS.indexOf(recipe[index + 1] ?? '0')] ?? choicesOf(part)[0]]),
  ) as unknown as AvatarLook;
}

/**
 * Recette reçue d'un autre téléphone : gardée telle quelle si elle en est une (des signes et rien d'autre), sinon `null`.
 * Un réglage que cette version ne connaît pas encore y reste : le téléphone plus récent le retrouvera.
 */
export const cleanAvatar = (recipe: unknown): string | null => (readAvatar(recipe) ? (recipe as string) : null);
