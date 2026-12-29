import {
  AVATAR_OPTIONS, AVATAR_PARTS, backdropShapes, choicesOf, cleanAvatar, drawAvatar, drawPortrait, EYES, forSize, INK, placeBackdrop, PLAIN_LOOK, randomLook, readAvatar, writeAvatar,
  type AvatarDrawing, type AvatarLook, type AvatarPart, type AvatarShape,
} from '.';
import { features, onHead } from './head';
import { ellipse, luma } from './kit';

/**
 * L'ordre des réglages et de leurs choix au 29 décembre 2026. Des avatars sont enregistrés avec : on peut en AJOUTER à la fin,
 * jamais en retirer ni en déplacer. Si ce test échoue, c'est qu'un avatar déjà créé changerait de tête.
 */
const HAIR = 'black darkBrown brown chestnut lightBrown darkBlond blond platinum ginger auburn grey white pink lagoon blue purple red green';
const CLOTH = 'coral sun lagoon sand white black navy sky pink lilac green khaki orange red burgundy brown grey denim mint purple';
const FROZEN: readonly (readonly [string, string])[] = [
  ['skin', 's3 s1 s2 s4 s5 s6 s7 s8 s9 s10 s11 s12'],
  ['face', 'oval round square heart long diamond full'],
  ['ears', 'medium small large'],
  ['freckles', 'none light many'],
  ['spot', 'none left right lip chin'],
  ['blush', 'soft none strong'],
  ['age', 'none soft marked'],
  ['eyes', 'oval round dot big bright cheeky upturned droopy smiling calm wink'],
  ['eyeColor', 'dark brown hazel amber green sea blue lightBlue grey violet'],
  ['eyeSize', 'medium small large'],
  ['eyeGap', 'medium close far'],
  ['eyeHeight', 'medium high low'],
  ['lashes', 'none fine long wing'],
  ['shadow', 'none rose gold lagoon violet smoke green'],
  ['brows', 'natural arched straight round bold thin short mono'],
  ['browHeight', 'medium high low'],
  ['browColor', `same ${HAIR}`],
  ['nose', 'soft button round wide hook snub thin long'],
  ['noseSize', 'medium small large'],
  ['mouth', 'smile soft laugh teeth smirk calm tongue oh'],
  ['mouthSize', 'medium small large'],
  ['lipColor', 'natural rose coral red berry brown plum'],
  ['hair', 'short side crop quiff fade spiky curlyShort afroShort afro pixie bowl mullet mohawk shaved bald balding bob bobFringe wavyMid curlyMid long longFringe longWavy longCurly bun lowBun pony pigtails braids sideBraid cornrows locs boxBraids puffs'],
  ['hairColor', HAIR],
  ['hairTips', `none ${HAIR}`],
  ['beard', 'none stubble moustache handlebar goatee short full long'],
  ['beardColor', `same ${HAIR}`],
  ['hat', 'none cap capBack bucket straw beanie beret bandana scarf turban flowers headphones goggles helmet explorer'],
  ['hatColor', CLOTH],
  ['glasses', 'none round square cat aviator half sunRound sunSquare sunAviator heart'],
  ['glassesColor', 'black gold silver brown coral lagoon sand red white purple'],
  ['earrings', 'none studs hoops bigHoops drops'],
  ['piercing', 'none nose septum brow'],
  ['aid', 'none sand lagoon coral'],
  ['jewel', 'gold silver pearl coral lagoon'],
  ['build', 'regular slim broad curvy round'],
  ['height', 'medium short tall'],
  ['stance', 'standing wheelchair'],
  ['pose', 'relaxed wave hips cheer'],
  ['top', 'tee tank longSleeve polo shirt openShirt hoodie sweater turtleneck jersey dress longDress dungarees jumpsuit'],
  ['topColor', CLOTH],
  ['pattern', 'plain stripes bands checks dots flowers leaves plane sun heart'],
  ['patternColor', 'white coral sun lagoon sand black navy sky pink lilac green khaki orange red burgundy brown grey denim mint purple'],
  ['jacket', 'none overshirt denim puffer vest raincoat blazer cardigan'],
  ['jacketColor', CLOTH],
  ['bottom', 'jeans chinos joggers cargo shorts skirt longSkirt leggings wide'],
  ['bottomColor', CLOTH],
  ['shoes', 'sneakers highTops hiking sandals flipFlops boots flats bare'],
  ['shoesColor', CLOTH],
  ['socks', 'none white coral sun lagoon black'],
  ['neck', 'none camera scarf necklace pearls garland headphones bandana'],
  ['neckColor', CLOTH],
  ['bag', 'none backpack belt crossbody tote'],
  ['bagColor', CLOTH],
  ['item', 'none suitcase surfboard skis poles icecream cup map guitar ball float'],
  ['itemColor', CLOTH],
  ['backdrop', 'mine rays sea mountain desert snow night jungle city sunset'],
];

/** Une suite de nombres entre 0 et 1, toujours la même. */
function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
const NUMBER = '-?\\d+(?:\\.\\d+)?';
const PATH = new RegExp(`^(?:M${NUMBER},${NUMBER}(?:[LQC ]${NUMBER},${NUMBER})*Z?)+$`);
const COLOR = /^#[0-9A-F]{6}$/i;

function expectDrawable(shapes: readonly AvatarShape[], what: string) {
  for (const shape of shapes) {
    const bad = !PATH.test(shape.d) || (shape.clip !== undefined && !PATH.test(shape.clip)) || [shape.fill, shape.stroke].some((color) => color !== undefined && !COLOR.test(color)) || (shape.fill === undefined && shape.stroke === undefined);
    if (bad) throw new Error(`${what} : tracé illisible ${JSON.stringify(shape).slice(0, 260)}`);
  }
}
function expectDrawing({ shapes, view }: AvatarDrawing, what: string) {
  expectDrawable(shapes, what);
  expect(shapes.length).toBeGreaterThan(12);
  expect(shapes.length).toBeLessThan(130);
  expect(view.every(Number.isFinite)).toBe(true);
}
const withPart = (part: AvatarPart, choice: string, base: AvatarLook = PLAIN_LOOK): AvatarLook => ({ ...base, [part]: choice }) as AvatarLook;

describe('recette d’un avatar', () => {
  test('les réglages déjà en service gardent leur place', () => {
    expect(AVATAR_PARTS.slice(0, FROZEN.length)).toEqual(FROZEN.map(([part]) => part));
    for (const [part, choices] of FROZEN) expect(choicesOf(part as AvatarPart).slice(0, choices.split(' ').length).join(' ')).toBe(choices);
  });

  test('62 choix au plus par réglage, sans doublon', () => {
    for (const part of AVATAR_PARTS) {
      expect(choicesOf(part).length).toBeLessThanOrEqual(62);
      // Le blanc est en tête des couleurs de motif, puis à sa place dans la liste commune.
      expect(new Set(choicesOf(part)).size).toBe(choicesOf(part).length);
    }
  });

  test('un avatar écrit puis relu est le même, pour chaque choix', () => {
    for (const part of AVATAR_PARTS) for (const choice of choicesOf(part)) expect(readAvatar(writeAvatar(withPart(part, choice)))?.[part]).toBe(choice);
    const next = dice(11);
    for (let i = 0; i < 60; i += 1) {
      const look = randomLook(next);
      expect(readAvatar(writeAvatar(look))).toEqual(look);
    }
  });

  test('tient en moins de cent signes, tous sans danger', () => {
    expect(writeAvatar(PLAIN_LOOK)).toMatch(/^1[0-9a-zA-Z]{50,99}$/);
  });

  test('un choix inconnu ou manquant redevient celui du départ', () => {
    expect(readAvatar('1ZZZ')).toEqual(PLAIN_LOOK);
    expect(readAvatar('11')?.skin).toBe('s1');
    expect(readAvatar('11')?.backdrop).toBe('mine');
    // Une application plus récente chez un ami : les réglages en trop sont ignorés.
    // … et la recette n'est pas raccourcie : le téléphone plus récent y retrouvera ses réglages.
    expect(cleanAvatar(`${writeAvatar(PLAIN_LOOK)}77`)).toBe(`${writeAvatar(PLAIN_LOOK)}77`);
  });

  test.each([null, undefined, 12, {}, '', '1', '2000', '1<svg>', '1 0', 'x'.repeat(40), `1${'0'.repeat(400)}`, 'javascript:alert(1)'])('%p n’est pas une recette', (value) => {
    expect(readAvatar(value)).toBeNull();
    expect(cleanAvatar(value)).toBeNull();
  });
});

describe('dessin d’un avatar', () => {
  test.each(AVATAR_PARTS)('chaque choix de « %s » se dessine, en portrait et en pied', (part) => {
    for (const choice of choicesOf(part)) {
      const look = withPart(part, choice);
      expectDrawing(drawPortrait(look), `${part}=${choice} (portrait)`);
      expectDrawing(drawAvatar(look), `${part}=${choice} (en pied)`);
      expectDrawing(drawAvatar({ ...look, stance: 'wheelchair' }), `${part}=${choice} (assis)`);
    }
  });

  test('chaque chapeau va sur chaque coiffure, chaque haut sur chaque silhouette', () => {
    for (const hat of AVATAR_OPTIONS.hat) for (const hair of AVATAR_OPTIONS.hair) expectDrawable(drawPortrait({ ...PLAIN_LOOK, hat, hair }).shapes, `${hat} sur ${hair}`);
    for (const top of AVATAR_OPTIONS.top) for (const build of AVATAR_OPTIONS.build) for (const pose of AVATAR_OPTIONS.pose) expectDrawable(drawAvatar({ ...PLAIN_LOOK, top, build, pose, pattern: 'dots' }).shapes, `${top} ${build} ${pose}`);
  });

  test('un vrai changement se voit : deux choix différents donnent deux dessins', () => {
    const drawn = (look: AvatarLook) => JSON.stringify([drawAvatar(look), backdropShapes(look, '#F2603F')]);
    const base: AvatarLook = {
      ...PLAIN_LOOK, glasses: 'round', earrings: 'hoops', jacket: 'overshirt', pattern: 'dots', neck: 'camera', bag: 'belt', item: 'suitcase', beard: 'full', lashes: 'fine', age: 'soft', socks: 'white',
    };
    for (const part of AVATAR_PARTS) {
      // « Comme les cheveux » donne forcément le même dessin que la couleur des cheveux. Un motif de la couleur du tissu, lui, est
      // éclairci ou foncé : il se voit.
      const choices = [...new Set(choicesOf(part))].filter((choice) => choice !== 'same');
      const seen = new Set(choices.map((choice) => drawn(withPart(part, choice, part === 'hatColor' ? { ...base, hat: 'cap' } : base))));
      expect([part, seen.size]).toEqual([part, choices.length]);
    }
  });

  test('le foulard couvre les cheveux et les oreilles', () => {
    const scarf = (hair: AvatarLook['hair']) => JSON.stringify(drawPortrait({ ...PLAIN_LOOK, hat: 'scarf', hair, earrings: 'drops' }));
    expect(new Set(AVATAR_OPTIONS.hair.map(scarf)).size).toBe(1);
  });

  test('le portrait garde la tête entière dans le rond', () => {
    for (const hat of AVATAR_OPTIONS.hat) {
      for (const hair of AVATAR_OPTIONS.hair) {
        const [x, y, w, h] = drawPortrait({ ...PLAIN_LOOK, hat, hair }).view;
        expect(w).toBe(h);
        expect(x + w / 2).toBe(120);
        expect(y + h).toBe(168);
        expect(w).toBeGreaterThanOrEqual(105);
        expect(w).toBeLessThanOrEqual(140);
      }
    }
  });

  test('en tout petit, les traits invisibles ne sont pas dessinés', () => {
    const { shapes, view } = drawPortrait({ ...PLAIN_LOOK, hair: 'locs', top: 'shirt' });
    const small = forSize(shapes, 32 / view[2]);
    expect(small.length).toBeLessThan(shapes.length);
    expect(forSize(shapes, 4)).toHaveLength(shapes.length);
  });
});

/** Décision du propriétaire (29/12/2026) : un premier essai, avec des yeux détaillés, faisait peur. */
describe('les yeux et le sourire des pochettes', () => {
  test('un œil est un petit ovale plein et foncé, quelle que soit sa couleur', () => {
    expect(features(PLAIN_LOOK).filter(({ fill }) => fill === INK)).toHaveLength(2);
    expect(features(PLAIN_LOOK).some(({ d }) => d === onHead(ellipse(16.6, 1.6, 4.6, 7.4)))).toBe(true);
    for (const color of Object.values(EYES)) expect(luma(color)).toBeLessThan(0.46);
  });

  test('jamais de blanc autour de l’œil : au plus un petit reflet', () => {
    for (const eyes of AVATAR_OPTIONS.eyes) {
      for (const eyeColor of AVATAR_OPTIONS.eyeColor) {
        const pale = features({ ...PLAIN_LOOK, eyes, eyeColor }).filter(({ fill }) => fill !== undefined && luma(fill) > 0.8);
        expect([eyes, pale.length]).toEqual([eyes, eyes === 'bright' ? 2 : 0]);
      }
    }
  });

  test('au hasard, tout le monde sourit', () => {
    const next = dice(8);
    for (let i = 0; i < 200; i += 1) expect(['smile', 'soft', 'laugh', 'teeth']).toContain(randomLook(next).mouth);
  });
});

describe('décor', () => {
  test.each(AVATAR_OPTIONS.backdrop)('« %s » se dessine et remplit le cadre', (backdrop) => {
    const scene = backdropShapes({ ...PLAIN_LOOK, backdrop }, '#0A7E8C');
    expectDrawable(scene, backdrop);
    expectDrawable(placeBackdrop(scene, [20, 0, 200, 420]), `${backdrop} en grand`);
  });

  test('le fond uni prend la couleur de la personne', () => {
    expect(backdropShapes(PLAIN_LOOK, '#7A5BD6')[0]?.fill).toBe('#7A5BD6');
  });

  test.each(["#F00'/><script>alert(1)</script>", 'url(https://exemple.fr)', '', null])('une fausse couleur (%s) n’entre jamais dans le dessin', (color) => {
    for (const backdrop of ['mine', 'rays'] as const) {
      for (const { fill } of backdropShapes({ backdrop }, color as string)) expect(fill).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe('au hasard', () => {
  test('ne tire jamais au sort ce qui est personnel', () => {
    const next = dice(3);
    for (let i = 0; i < 300; i += 1) {
      const look = randomLook(next);
      expect([look.stance, look.aid, look.age]).toEqual(['standing', 'none', 'none']);
      expect(['scarf', 'turban']).not.toContain(look.hat);
    }
  });

  test('garde le fauteuil, l’appareil auditif et le décor déjà choisis', () => {
    const keep: AvatarLook = { ...PLAIN_LOOK, stance: 'wheelchair', aid: 'coral', backdrop: 'sea' };
    expect(randomLook(dice(5), keep)).toMatchObject({ stance: 'wheelchair', aid: 'coral', backdrop: 'sea' });
  });

  test('les extrêmes du hasard restent valides', () => {
    for (const value of [0, 0.5, 0.999999, 1]) expectDrawing(drawAvatar(randomLook(() => value)), `hasard ${value}`);
  });
});
