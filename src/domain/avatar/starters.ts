/** Des avatars tout faits : points de départ de la création, et visages des voyageurs de démonstration. */
import { PLAIN_LOOK, writeAvatar, type AvatarLook } from './options';

const ready = (look: Partial<AvatarLook>): AvatarLook => ({ ...PLAIN_LOOK, ...look });

const LEA = ready({
  skin: 's3', face: 'heart', freckles: 'light', eyes: 'oval', eyeColor: 'green', lashes: 'fine', brows: 'natural', nose: 'snub', mouth: 'smile',
  hair: 'wavyMid', hairColor: 'chestnut', hat: 'straw', hatColor: 'sand', earrings: 'studs', top: 'openShirt', topColor: 'coral', pattern: 'flowers', patternColor: 'white',
  bottom: 'shorts', bottomColor: 'denim', shoes: 'sandals', shoesColor: 'brown', bag: 'crossbody', bagColor: 'sun', pose: 'wave', backdrop: 'sea', build: 'curvy',
});
const MALIK = ready({
  skin: 's9', face: 'square', eyes: 'oval', brows: 'bold', nose: 'wide', mouth: 'smile', hair: 'fade', hairColor: 'black', beard: 'short',
  build: 'broad', height: 'tall', top: 'hoodie', topColor: 'purple', bottom: 'joggers', bottomColor: 'black', shoes: 'highTops', shoesColor: 'white', neck: 'headphones', neckColor: 'sun', backdrop: 'city',
});
const CHLOE = ready({
  skin: 's2', face: 'round', freckles: 'many', eyes: 'oval', brows: 'round', nose: 'button', mouth: 'soft', hair: 'bobFringe', hairColor: 'ginger',
  glasses: 'round', glassesColor: 'gold', top: 'dungarees', topColor: 'white', pattern: 'stripes', patternColor: 'navy', bottomColor: 'denim', shoes: 'sneakers', shoesColor: 'sun', neck: 'camera', neckColor: 'brown', pose: 'hips', backdrop: 'mountain',
});
const NORA = ready({
  skin: 's6', face: 'oval', eyes: 'smiling', lashes: 'fine', brows: 'round', nose: 'soft', mouth: 'laugh', hair: 'longCurly', hairColor: 'darkBrown', earrings: 'hoops',
  top: 'dress', topColor: 'lagoon', pattern: 'leaves', patternColor: 'mint', shoes: 'flats', shoesColor: 'sun', bag: 'tote', bagColor: 'coral', backdrop: 'sunset',
});
const THEO = ready({
  skin: 's3', face: 'long', eyes: 'oval', eyeColor: 'blue', brows: 'straight', nose: 'soft', mouth: 'soft', hair: 'quiff', hairColor: 'blond', beard: 'stubble', beardColor: 'lightBrown', browColor: 'lightBrown',
  build: 'slim', height: 'tall', top: 'shirt', topColor: 'red', pattern: 'checks', patternColor: 'navy', bottom: 'chinos', bottomColor: 'sand', shoes: 'hiking', shoesColor: 'brown', bag: 'backpack', bagColor: 'green', backdrop: 'snow',
});
const SARAH = ready({
  skin: 's10', face: 'diamond', eyes: 'oval', lashes: 'fine', brows: 'natural', nose: 'round', mouth: 'smile', hair: 'puffs', hairColor: 'black', earrings: 'bigHoops',
  top: 'jumpsuit', topColor: 'sun', shoes: 'sneakers', shoesColor: 'white', neck: 'necklace', pose: 'cheer', backdrop: 'jungle', build: 'curvy',
});
const YANIS = ready({
  skin: 's5', face: 'oval', eyes: 'oval', brows: 'natural', nose: 'soft', mouth: 'smile', hair: 'curlyShort', hairColor: 'black', jacket: 'denim', jacketColor: 'denim',
  top: 'tee', topColor: 'sun', pattern: 'plane', patternColor: 'lagoon', bottom: 'cargo', bottomColor: 'khaki', shoes: 'sneakers', shoesColor: 'coral', item: 'map', itemColor: 'sand', backdrop: 'desert',
});

/** Les visages proposés au départ, tous différents. Chacun se règle ensuite entièrement. */
export const STARTERS: readonly AvatarLook[] = [
  LEA, MALIK, CHLOE, YANIS, SARAH, THEO, NORA,
  ready({
    skin: 's3', face: 'full', age: 'marked', eyes: 'smiling', brows: 'round', nose: 'button', mouth: 'smile', hair: 'bun', hairColor: 'white', browColor: 'grey', glasses: 'cat', glassesColor: 'coral', earrings: 'studs', jewel: 'pearl',
    build: 'round', height: 'short', top: 'sweater', topColor: 'lilac', bottom: 'wide', bottomColor: 'navy', shoes: 'flats', shoesColor: 'coral', neck: 'pearls', item: 'suitcase', itemColor: 'sun', backdrop: 'rays',
  }),
  ready({
    skin: 's8', face: 'square', age: 'soft', eyes: 'oval', brows: 'bold', nose: 'wide', mouth: 'smile', hair: 'bald', hairColor: 'grey', beard: 'full', glasses: 'square', glassesColor: 'black',
    build: 'round', top: 'polo', topColor: 'green', bottom: 'shorts', bottomColor: 'sand', shoes: 'sandals', shoesColor: 'brown', hat: 'explorer', hatColor: 'khaki', backdrop: 'jungle',
  }),
  ready({
    skin: 's4', face: 'oval', eyes: 'oval', eyeColor: 'brown', lashes: 'fine', brows: 'natural', nose: 'soft', mouth: 'smile', hat: 'scarf', hatColor: 'pink', top: 'longSleeve', topColor: 'white', pattern: 'stripes', patternColor: 'navy',
    jacket: 'blazer', jacketColor: 'navy', bottom: 'longSkirt', bottomColor: 'sand', shoes: 'sneakers', shoesColor: 'white', bag: 'crossbody', bagColor: 'brown', backdrop: 'city',
  }),
  ready({
    skin: 's4', face: 'round', eyes: 'upturned', brows: 'short', nose: 'button', mouth: 'smile', hair: 'pony', hairColor: 'black', hat: 'cap', hatColor: 'sky', build: 'slim', top: 'jersey', topColor: 'red', patternColor: 'white',
    bottom: 'leggings', bottomColor: 'black', shoes: 'sneakers', shoesColor: 'sky', item: 'skis', itemColor: 'sun', backdrop: 'snow',
  }),
  ready({
    skin: 's11', face: 'long', eyes: 'oval', brows: 'natural', nose: 'round', mouth: 'soft', hair: 'locs', hairColor: 'black', hairTips: 'lagoon', piercing: 'septum', jewel: 'silver', build: 'slim', height: 'tall', top: 'tank', topColor: 'white',
    jacket: 'overshirt', jacketColor: 'orange', bottom: 'jeans', bottomColor: 'navy', shoes: 'highTops', shoesColor: 'black', item: 'guitar', itemColor: 'brown', backdrop: 'night',
  }),
];

/** Avatars des voyageurs de démonstration, par prénom. */
export const DEMO_AVATARS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries({ Léa: LEA, Malik: MALIK, Chloé: CHLOE, Nora: NORA, Théo: THEO, Sarah: SARAH, Yanis: YANIS }).map(([name, look]) => [name, writeAvatar(look)]),
);
