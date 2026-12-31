import {
  AVATAR_OPTIONS, AVATAR_PAGES, AVATAR_PARTS, AVATAR_SECTIONS, avatarSvg, avatarUri, choicesOf, cropTo, DEMO_AVATARS, drawAvatar, drawPortrait, groundShadow, hasEffect, isWorn, pageView, PLAIN_LOOK, randomLook, readAvatar, rowsOf,
  shownChoices, STARTERS, tileLook, tileShape, tileView, tintOf, uncovered, wear, wornExtras, writeAvatar, type AvatarLook, type AvatarPage,
} from '.';

const PAGES = Object.keys(AVATAR_PAGES) as AvatarPage[];

function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
/** Des avatars variés, y compris ce que le hasard ne tire jamais (foulard, turban, fauteuil, crâne rasé). */
const LOOKS: AvatarLook[] = [
  PLAIN_LOOK, ...STARTERS.slice(0, 10), randomLook(dice(21)), { ...PLAIN_LOOK, hat: 'scarf', earrings: 'hoops' }, { ...PLAIN_LOOK, hat: 'turban', hair: 'bald' }, { ...PLAIN_LOOK, eyes: 'smiling', shoes: 'bare', bottom: 'shorts' }, { ...PLAIN_LOOK, eyes: 'calm' },
  { ...PLAIN_LOOK, stance: 'wheelchair', top: 'dungarees' },
];
const drawn = (look: AvatarLook) => JSON.stringify(drawAvatar(look).shapes);
/** Les réglages dont l'effet dépend du reste de la tenue : essayés sur tous les avatars, les autres sur deux seulement. */
const DEPENDS = new Set(['eyeColor', 'ears', 'aid', 'earrings', 'hairTips', 'beardColor', 'hatColor', 'glassesColor', 'jewel', 'neckColor', 'bagColor', 'itemColor', 'jacketColor', 'patternColor', 'bottomColor', 'shoesColor', 'socks']);

describe('les pages de réglage', () => {
  test('aucun réglage n’est oublié', () => {
    const shown = new Set(PAGES.flatMap((page) => AVATAR_PAGES[page].map(({ part }) => part)));
    expect(AVATAR_PARTS.filter((part) => !shown.has(part))).toEqual([]);
  });

  test('chaque page est dans une rubrique, une seule fois', () => {
    expect(Object.values(AVATAR_SECTIONS).flat().sort()).toEqual([...PAGES].sort());
  });

  test('« petit, moyen, grand » : trois choix, pas plus', () => {
    for (const page of PAGES) for (const { part, kind } of AVATAR_PAGES[page]) if (kind === 'level') expect(choicesOf(part)).toHaveLength(3);
  });

  test('rangés autrement à l’écran, les choix sont tous là', () => {
    for (const part of AVATAR_PARTS) expect([part, [...shownChoices(part)].sort()]).toEqual([part, [...choicesOf(part)].sort()]);
    expect(shownChoices('eyeGap')).toEqual(['close', 'medium', 'far']);
    expect(shownChoices('hair')).toBe(choicesOf('hair'));
  });

  test('chaque couleur a sa pastille, « aucune » n’en a pas', () => {
    for (const page of PAGES) {
      for (const { part, kind } of AVATAR_PAGES[page]) {
        if (kind !== 'color') continue;
        for (const choice of choicesOf(part)) {
          const tint = tintOf(PLAIN_LOOK, part, choice);
          expect([part, choice, tint === null ? 'none' : /^#[0-9A-F]{6}$/i.test(tint)]).toEqual([part, choice, choice === 'none' ? 'none' : true]);
        }
      }
    }
    expect(tintOf({ ...PLAIN_LOOK, hairColor: 'ginger' }, 'browColor', 'same')).toBe(tintOf(PLAIN_LOOK, 'hairColor', 'ginger'));
  });

  test('une rangée affichée change le dessin ; une rangée cachée ne changerait rien', () => {
    for (const page of PAGES) {
      for (const { part } of AVATAR_PAGES[page]) {
        if (part === 'backdrop') continue;
        for (const worn of DEPENDS.has(part) ? LOOKS : LOOKS.slice(0, 2)) {
          const look = uncovered(worn, page);
          // Cachées exprès : des chaussettes sous un pantalon, la couleur du pantalon sur la page du haut, celle d'un collier
          // sur la page des boucles d'oreilles (et l'inverse).
          if (!hasEffect(worn, page, part) && (part === 'socks' || part === 'jewel' || (part === 'bottomColor' && page === 'top'))) continue;
          const [first, ...others] = choicesOf(part).map((choice) => wear(look, part, choice));
          const before = drawn(first as AvatarLook);
          const seen = others.some((other) => drawn(other) !== before);
          expect([page, part, writeAvatar(worn), hasEffect(worn, page, part)]).toEqual([page, part, writeAvatar(worn), seen]);
        }
      }
    }
  });

  test('chaque page garde au moins une rangée', () => {
    for (const look of LOOKS) for (const page of PAGES) expect(rowsOf(look, page).length).toBeGreaterThan(0);
  });
});

describe('choisir', () => {
  test('un choix inconnu ne change rien', () => {
    expect(wear(PLAIN_LOOK, 'hair', 'licorne')).toBe(PLAIN_LOOK);
  });

  test('prendre un pantalon remplace la robe, la combinaison et la salopette', () => {
    for (const top of ['dress', 'longDress', 'jumpsuit', 'dungarees'] as const) {
      const look: AvatarLook = { ...PLAIN_LOOK, top };
      expect(isWorn(look, 'bottom', 'jeans')).toBe(false);
      expect(wear(look, 'bottom', 'jeans')).toMatchObject({ top: 'tee', bottom: 'jeans' });
      expect(isWorn(wear(look, 'bottom', 'jeans'), 'bottom', 'jeans')).toBe(true);
    }
    expect(wear({ ...PLAIN_LOOK, top: 'hoodie' }, 'bottom', 'shorts').top).toBe('hoodie');
  });

  test('le chapeau s’enlève devant les cheveux et revient ensuite', () => {
    const look: AvatarLook = { ...PLAIN_LOOK, hat: 'cap', jacket: 'denim' };
    expect(uncovered(look, 'hair').hat).toBe('none');
    expect(uncovered(look, 'top').jacket).toBe('none');
    expect(uncovered(look, 'hat')).toBe(look);
    expect(uncovered({ ...look, hat: 'flowers' }, 'hair').hat).toBe('flowers');
  });

  test('le visage se règle sans casquette ni lunettes noires, mais jamais sans le foulard', () => {
    for (const page of AVATAR_SECTIONS.face) {
      expect(uncovered({ ...PLAIN_LOOK, hat: 'straw', glasses: 'sunRound' }, page)).toMatchObject({ hat: 'none', glasses: 'none' });
      const kept: AvatarLook = { ...PLAIN_LOOK, hat: 'scarf', glasses: 'round' };
      expect(uncovered(kept, page)).toBe(kept);
    }
  });
});

describe('les cadres', () => {
  test('la scène reste dans le dessin', () => {
    for (const look of LOOKS) {
      const [x, y, w, h] = drawAvatar(look).view;
      for (const page of PAGES) {
        const view = pageView(look, page);
        if (!view) continue;
        expect(view[0]).toBeGreaterThanOrEqual(x - 1);
        expect(view[1]).toBeGreaterThanOrEqual(y);
        expect(view[0] + view[2]).toBeLessThanOrEqual(x + w + 1);
        expect(view[1] + view[3]).toBeLessThanOrEqual(y + h + 1);
      }
    }
  });

  test('rien ne dépasse du cadre en pied, du plus haut chapeau à l’ombre au sol', () => {
    const tall: AvatarLook[] = AVATAR_OPTIONS.hat.flatMap((hat) => (['short', 'afro', 'mohawk', 'bun'] as const).map((hair) => ({ ...PLAIN_LOOK, hat, hair })));
    for (const look of [...LOOKS, ...tall, ...AVATAR_OPTIONS.item.map((item) => ({ ...PLAIN_LOOK, item }))]) {
      const { shapes, view } = drawAvatar(look);
      const [x, y, w, h] = view;
      for (const { d, clip } of [...shapes, groundShadow(look)]) {
        if (clip) continue;
        for (const [, px, py] of d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
          expect(Number(py)).toBeGreaterThan(y);
          expect(Number(py)).toBeLessThan(y + h);
          expect(Number(px)).toBeGreaterThan(x - 4);
          expect(Number(px)).toBeLessThan(x + w + 4);
        }
      }
    }
  });

  test('une vignette ne dessine que ce qu’elle montre', () => {
    const { shapes } = drawAvatar(PLAIN_LOOK);
    const eyes = cropTo(shapes, tileView(PLAIN_LOOK, 'eyes') as [number, number, number, number]);
    expect(eyes.length).toBeGreaterThan(8);
    expect(eyes.length).toBeLessThan(shapes.length / 2 + 4);
    expect(cropTo(shapes, drawAvatar(PLAIN_LOOK).view)).toHaveLength(shapes.length);
  });

  test('chaque vignette a la bonne forme et montre le choix', () => {
    const base: AvatarLook = { ...PLAIN_LOOK, hat: 'cap', glasses: 'sunRound', jacket: 'puffer', neck: 'scarf', bag: 'backpack', item: 'map', beard: 'full', earrings: 'drops', top: 'dress' };
    for (const page of PAGES) {
      for (const { part, kind } of AVATAR_PAGES[page]) {
        if (kind !== 'tile' || part === 'backdrop') continue;
        const tiles = choicesOf(part).map((choice) => {
          const look = tileLook(base, part, choice);
          const view = tileView(look, part);
          if (Array.isArray(view)) expect(view[3] / view[2]).toBe(tileShape(part));
          return drawn(look);
        });
        expect([part, new Set(tiles).size]).toEqual([part, tiles.length]);
      }
    }
  });
});

describe('avatars tout faits', () => {
  test('douze départs, tous différents et relisibles', () => {
    expect(STARTERS).toHaveLength(12);
    expect(new Set(STARTERS.map(writeAvatar)).size).toBe(12);
    for (const look of STARTERS) {
      expect(readAvatar(writeAvatar(look))).toEqual(look);
      for (const part of AVATAR_PARTS) expect(choicesOf(part)).toContain(look[part]);
    }
  });

  test('les voyageurs de démonstration ont chacun le leur', () => {
    expect(Object.keys(DEMO_AVATARS)).toEqual(['Léa', 'Malik', 'Chloé', 'Nora', 'Théo', 'Sarah', 'Yanis']);
    for (const recipe of Object.values(DEMO_AVATARS)) expect(readAvatar(recipe)).not.toBeNull();
  });
});

describe('écrit en SVG', () => {
  const drawing = drawPortrait({ ...PLAIN_LOOK, hair: 'longCurly', glasses: 'round', pattern: 'checks', top: 'shirt' });

  test('une découpe par tracé de découpe, chacune trouvée', () => {
    const svg = avatarSvg(drawing);
    const made = [...svg.matchAll(/<clipPath id='(\w+)'/g)].map((found) => found[1]);
    const used = new Set([...svg.matchAll(/clip-path='url\(#(\w+)\)'/g)].map((found) => found[1]));
    expect(new Set(made).size).toBe(made.length);
    expect([...used].sort()).toEqual([...made].sort());
    expect(made.length).toBe(new Set(drawing.shapes.map((shape) => shape.clip).filter(Boolean)).size);
    expect(svg.match(/<path /g)).toHaveLength(drawing.shapes.length + made.length);
  });

  test('l’adresse de l’image ne contient aucun signe qui la couperait', () => {
    const uri = avatarUri(drawing);
    expect(uri.startsWith('data:image/svg+xml,%3Csvg')).toBe(true);
    expect(uri).not.toMatch(/["<>\n#]/);
    expect(decodeURIComponent(uri.slice('data:image/svg+xml,'.length))).toBe(avatarSvg(drawing));
  });

  test('cligner ne change que les yeux ouverts', () => {
    for (const eyes of AVATAR_OPTIONS.eyes) {
      const look: AvatarLook = { ...PLAIN_LOOK, eyes };
      const same = JSON.stringify(drawAvatar(look)) === JSON.stringify(drawAvatar(look, true));
      expect([eyes, same]).toEqual([eyes, eyes === 'smiling' || eyes === 'calm']);
    }
  });
});

describe('le casque audio (retour du propriétaire, 31/12)', () => {
  test('ni un modèle, ni le hasard n’en met jamais', () => {
    const looks = [...STARTERS, ...Array.from({ length: 400 }, (_, seed) => randomLook(dice(seed + 1)))];
    expect(looks.filter((look) => look.hat === 'headphones' || look.neck === 'headphones')).toEqual([]);
  });

  test('tout ce qui est porté en plus peut s’enlever, et rien d’autre', () => {
    expect(wornExtras(PLAIN_LOOK)).toEqual([]);
    const look: AvatarLook = { ...PLAIN_LOOK, neck: 'headphones', glasses: 'round', bag: 'backpack' };
    expect([...wornExtras(look)].sort()).toEqual(['bag', 'glasses', 'neck']);
    expect(wornExtras(wear(look, 'neck', 'none'))).not.toContain('neck');
  });
});
