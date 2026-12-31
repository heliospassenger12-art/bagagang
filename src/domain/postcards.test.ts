/**
 * Tests du dessin des cartes postales : valeurs par défaut, relecture tolérante, mises en page,
 * filtres, modèles, plan du verso et liste des fichiers.
 */
import { ADDRESS_ROWS, backZoneAt, backZones } from './postcardBack';
import {
  IDENTITY_MATRIX,
  POSTCARD_FILTERS,
  applyMatrix,
  composeMatrices,
  contrastMatrix,
  filterMatrixValues,
  saturationMatrix,
} from './postcardFilters';
import { cropAfterPan, cropAfterZoom, layoutGeometry, layoutSlotCount, layoutSlots, photoPlacement } from './postcardLayouts';
import {
  BACK_PAPER_STYLES,
  POSTCARD_COLORS,
  POSTCARD_GRADIENTS,
  POSTCARD_INKS,
  POSTCARD_SHADES,
  hslToHex,
  inkOn,
  mixHex,
  seededRandom,
  withAlpha,
} from './postcardPalette';
import { EMOJI_GROUPS, STAMP_DEFAULT_COLORS, STICKER_META, firstEmoji } from './postcardStickers';
import {
  POSTCARD_TEMPLATE_IDS,
  applyTemplate,
  buildBlankDesign,
  buildTemplateDesign,
  compactPhotos,
  fitTitleSize,
  photoCount,
  surpriseDesign,
  type TemplateContext,
} from './postcardTemplates';
import {
  POSTCARD_BACK_PAPER_IDS,
  POSTCARD_DESIGN_VERSION,
  POSTCARD_FILTER_IDS,
  POSTCARD_FONT_IDS,
  POSTCARD_FRAME_IDS,
  POSTCARD_LAYOUT_IDS,
  POSTCARD_LIMITS,
  POSTCARD_STAMP_IDS,
  POSTCARD_STICKER_IDS,
  cardSize,
  createBlankDesign,
  isHexColor,
  normalizeDesign,
  normalizeRotation,
  postcardDesignFiles,
  postcardPhotoAuthors,
  printSize,
  sameDesign,
  type PostcardDesign,
} from './postcards';
import { fitTextLayerSize } from './postcardTexts';

const CTX: TemplateContext = {
  destination: 'Rome',
  dateLabel: 'mai 2027',
  dayLabel: '12.05.2027',
  name: 'Camille',
  lead: 'Bons baisers de',
  greeting: 'Bons baisers de Rome',
  closing: 'Je vous embrasse,',
  stampValue: 'Lettre verte',
};

const PHOTO = { file: 'postcards/a.jpg', width: 1600, height: 1200 };

function withPhotos(design: PostcardDesign, files: string[]): PostcardDesign {
  return {
    ...design,
    front: {
      ...design.front,
      photos: design.front.photos.map((slot, index) =>
        files[index] ? { ...slot, photo: { file: files[index], width: 1600, height: 1200 } } : slot,
      ),
    },
  };
}

/** Parcourt tout le dessin et vérifie que chaque nombre est fini et chaque couleur valide. */
function expectClean(design: PostcardDesign) {
  // Un dessin valide est un point fixe de `normalizeDesign`.
  expect(normalizeDesign(design)).toEqual(design);
  // Et il survit à un aller-retour en JSON (c'est ainsi qu'il est enregistré).
  expect(normalizeDesign(JSON.parse(JSON.stringify(design)))).toEqual(design);
}

describe('format de la carte', () => {
  it('respecte le format A6 dans les deux sens', () => {
    const landscape = cardSize('landscape', 148);
    expect(landscape.height).toBeCloseTo(105, 5);
    expect(landscape.unit).toBeCloseTo(105, 5);
    const portrait = cardSize('portrait', 105);
    expect(portrait.height).toBeCloseTo(148, 5);
    expect(portrait.unit).toBe(105);
    expect(cardSize('landscape', -3)).toEqual({ width: 0, height: 0, unit: 0 });
    expect(cardSize('landscape', Number.NaN).width).toBe(0);
  });

  it('donne la taille d’impression à 300 points par pouce', () => {
    expect(printSize('landscape')).toEqual({ width: 1748, height: 1240 });
    expect(printSize('portrait')).toEqual({ width: 1240, height: 1748 });
  });
});

describe('valeurs par défaut', () => {
  it('crée une carte vierge valide', () => {
    const design = createBlankDesign();
    expect(design.version).toBe(POSTCARD_DESIGN_VERSION);
    expect(design.orientation).toBe('landscape');
    expect(design.templateId).toBeNull();
    expect(design.front.layout).toBe('full');
    expect(design.front.photos).toHaveLength(POSTCARD_LIMITS.photoSlots);
    expect(design.front.photos.every((slot) => slot.photo === null && slot.zoom === 1 && slot.filter === 'none')).toBe(true);
    expect(design.front.layers).toEqual([]);
    expect(design.back.recipient).toEqual({ name: '', lines: [] });
    expect(design.back.postmark.enabled).toBe(true);
    expectClean(design);
    expectClean(createBlankDesign('portrait'));
  });

  it('une carte vierge n’utilise aucun fichier', () => {
    expect(postcardDesignFiles(createBlankDesign())).toEqual([]);
  });
});

describe('normalizeDesign', () => {
  it('rend une carte vierge pour une valeur inutilisable', () => {
    const blank = createBlankDesign();
    for (const value of [undefined, null, 42, 'carte', [], true, { version: 99 }, { front: 3, back: [] }]) {
      expect(normalizeDesign(value)).toEqual(blank);
    }
  });

  it('relit l’ancien format minimal `{ version: 1 }`', () => {
    expect(normalizeDesign({ version: 1 })).toEqual(createBlankDesign());
  });

  it('complète les champs manquants et garde ceux qui sont corrects', () => {
    const design = normalizeDesign({
      orientation: 'portrait',
      templateId: 'vintage',
      front: { layout: 'grid', photos: [{ photo: PHOTO, zoom: 2 }], frame: 'polaroid' },
      back: { message: 'Coucou', paper: 'kraft' },
    });
    expect(design.orientation).toBe('portrait');
    expect(design.templateId).toBe('vintage');
    expect(design.front.layout).toBe('grid');
    expect(design.front.frame).toBe('polaroid');
    expect(design.front.photos).toHaveLength(POSTCARD_LIMITS.photoSlots);
    expect(design.front.photos[0]).toEqual({ photo: PHOTO, zoom: 2, offsetX: 0, offsetY: 0, filter: 'none' });
    expect(design.front.photos[1].photo).toBeNull();
    expect(design.back.message).toBe('Coucou');
    expect(design.back.paper).toBe('kraft');
    expect(design.back.font).toBe('caveat');
  });

  it('ramène chaque nombre dans ses bornes et refuse les valeurs inconnues', () => {
    const design = normalizeDesign({
      front: {
        layout: 'hexagone',
        frame: 'néon',
        frameColor: 'rouge',
        photos: [{ photo: PHOTO, zoom: 99, offsetX: -7, offsetY: Number.NaN, filter: 'disco' }],
        background: { kind: 'gradient', from: 'bleu', to: '#abc', angle: 9999 },
        layers: [
          { kind: 'text', id: 'a', text: 'x'.repeat(999), x: 4, y: -2, rotation: 725, size: 9, width: 0, font: 'comic', color: 'nope' },
          { kind: 'sticker', id: 'a', mode: 'emoji', emoji: '', art: 'licorne', size: -1 },
          { kind: 'vidéo' },
          'pas un calque',
        ],
      },
      back: { size: 4, ink: 12, align: 'justifié', stamp: { mode: 'emoji', emoji: '', photoSlot: 99 }, recipient: { lines: ['a', 'b', 'c', 'd', 'e', 7] } },
    });
    expect(design.front.layout).toBe('full');
    expect(design.front.frame).toBe('none');
    expect(design.front.frameColor).toBe('#FFFFFF');
    expect(design.front.photos[0]).toMatchObject({ zoom: POSTCARD_LIMITS.zoomMax, offsetX: -1, offsetY: 0, filter: 'none' });
    expect(design.front.background).toEqual({ kind: 'gradient', from: '#FFFFFF', to: '#ABC', angle: 360 });

    expect(design.front.layers).toHaveLength(2);
    const [textLayer, sticker] = design.front.layers;
    expect(textLayer).toMatchObject({ kind: 'text', id: 'a', x: 1, y: 0, rotation: 5, size: POSTCARD_LIMITS.textSizeMax, font: 'system' });
    expect(textLayer.kind === 'text' && textLayer.text).toHaveLength(POSTCARD_LIMITS.textLength);
    expect(textLayer.kind === 'text' && textLayer.width).toBe(POSTCARD_LIMITS.textWidthMin);
    // Identifiant en double : le second calque en reçoit un nouveau.
    expect(sticker.id).not.toBe('a');
    // Autocollant « émoji » sans émoji : il redevient un dessin connu.
    expect(sticker).toMatchObject({ kind: 'sticker', mode: 'art', art: 'heart', size: POSTCARD_LIMITS.stickerSizeMin });

    expect(design.back.size).toBe(POSTCARD_LIMITS.messageSizeMax);
    expect(design.back.align).toBe('left');
    expect(isHexColor(design.back.ink)).toBe(true);
    expect(design.back.stamp).toMatchObject({ mode: 'art', photoSlot: POSTCARD_LIMITS.photoSlots - 1 });
    expect(design.back.recipient.lines).toEqual(['a', 'b', 'c', 'd']);
    expectClean(design);
  });

  it('limite le nombre de calques et nettoie la signature', () => {
    const many = Array.from({ length: 80 }, () => ({ kind: 'sticker', art: 'star' }));
    const design = normalizeDesign({
      front: { layers: many },
      back: { signature: { strokes: [[0.1, 0.2, 0.3], [5, -5, 'a', 0.5, 0.5], 'trait', [0.4]], width: 3 } },
    });
    expect(design.front.layers).toHaveLength(POSTCARD_LIMITS.layers);
    expect(new Set(design.front.layers.map((layer) => layer.id)).size).toBe(POSTCARD_LIMITS.layers);
    // Valeur en trop retirée, valeurs hors zone ramenées entre 0 et 1, traits incomplets ignorés.
    expect(design.back.signature.strokes).toEqual([
      [0.1, 0.2],
      [1, 0, 0.5, 0.5],
    ]);
    expect(design.back.signature.width).toBe(POSTCARD_LIMITS.penWidthMax);
  });

  it('ne garde pas une photo sans fichier', () => {
    const design = normalizeDesign({ front: { photos: [{ photo: { file: '  ', width: 10, height: 10 } }, { photo: 'x' }] } });
    expect(design.front.photos[0].photo).toBeNull();
    expect(design.front.photos[1].photo).toBeNull();
  });

  it('normalise les angles entre -180 et 180', () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(190)).toBe(-170);
    expect(normalizeRotation(-190)).toBe(170);
    expect(normalizeRotation(540)).toBe(180);
    expect(normalizeRotation('x')).toBe(0);
  });
});

describe('postcardDesignFiles', () => {
  it('rend chaque fichier une seule fois, emplacements cachés compris', () => {
    const design = withPhotos(createBlankDesign(), ['postcards/a.jpg', 'postcards/b.jpg', 'postcards/a.jpg']);
    // Mise en page à une seule photo : les deux autres restent en réserve, donc à conserver.
    expect(design.front.layout).toBe('full');
    expect(postcardDesignFiles(design)).toEqual(['postcards/a.jpg', 'postcards/b.jpg']);
  });

  it('tolère un dessin incomplet (vieille carte)', () => {
    expect(postcardDesignFiles({ version: 1 } as unknown as PostcardDesign)).toEqual([]);
    expect(postcardDesignFiles(null)).toEqual([]);
    expect(postcardDesignFiles({ front: { photos: [null, { photo: { file: 'x.jpg' } }, 3] } } as unknown as PostcardDesign)).toEqual(['x.jpg']);
  });

  it('retrouve les auteurs des photos empruntées à un album', () => {
    const design = normalizeDesign({
      front: {
        photos: [
          { photo: { file: 'a.jpg', width: 10, height: 10, authorId: 'lea' } },
          { photo: { file: 'b.jpg', width: 10, height: 10 } },
          { photo: { file: 'c.jpg', width: 10, height: 10, authorId: 'lea' } },
          { photo: { file: 'd.jpg', width: 10, height: 10, authorId: 'malik' } },
          { photo: { file: 'e.jpg', width: 10, height: 10, authorId: 42 } },
        ],
      },
    });
    expect(postcardPhotoAuthors(design)).toEqual(['lea', 'malik']);
    // Une photo à soi ne porte pas le champ du tout.
    expect(design.front.photos[1].photo).toEqual({ file: 'b.jpg', width: 10, height: 10 });
    expect(design.front.photos[4].photo).toEqual({ file: 'e.jpg', width: 10, height: 10 });
    expect(postcardPhotoAuthors(createBlankDesign())).toEqual([]);
    expect(postcardPhotoAuthors(null)).toEqual([]);
    expect(normalizeDesign(design)).toEqual(design);
  });

  it('compare deux dessins par leur contenu', () => {
    expect(sameDesign(createBlankDesign(), createBlankDesign())).toBe(true);
    expect(sameDesign(createBlankDesign(), createBlankDesign('portrait'))).toBe(false);
  });
});

describe('mises en page', () => {
  it('en propose au moins dix', () => {
    expect(POSTCARD_LAYOUT_IDS.length).toBeGreaterThanOrEqual(10);
  });

  it.each(POSTCARD_LAYOUT_IDS)('« %s » a des emplacements cohérents en paysage et en portrait', (layout) => {
    const count = layoutSlotCount(layout);
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBeLessThanOrEqual(POSTCARD_LIMITS.photoSlots);
    for (const orientation of ['landscape', 'portrait'] as const) {
      const { slots, band } = layoutGeometry(layout, orientation);
      // Même nombre de photos dans les deux formats : changer de format ne cache aucune photo.
      expect(slots).toHaveLength(count);
      const size = cardSize(orientation, 1000);
      for (const slot of slots) {
        expect(slot.w).toBeGreaterThan(0.05);
        expect(slot.h).toBeGreaterThan(0.05);
        expect(slot.x).toBeGreaterThanOrEqual(0);
        expect(slot.y).toBeGreaterThanOrEqual(0);
        expect(slot.x + slot.w).toBeLessThanOrEqual(1.0001);
        expect(slot.y + slot.h).toBeLessThanOrEqual(1.0001);
        expect(Math.abs(slot.rotation)).toBeLessThanOrEqual(15);
        if (slot.shape === 'circle') {
          // Un rond doit rester rond une fois dessiné.
          expect(slot.w * size.width).toBeCloseTo(slot.h * size.height, 0);
        }
      }
      if (band) {
        expect(band.x).toBeGreaterThanOrEqual(0);
        expect(band.x + band.w).toBeLessThanOrEqual(1.0001);
        expect(band.y + band.h).toBeLessThanOrEqual(1.0001);
        // Les vues de la pellicule tiennent dans la bande.
        for (const slot of slots) {
          expect(slot.x).toBeGreaterThanOrEqual(band.x - 0.0001);
          expect(slot.y).toBeGreaterThanOrEqual(band.y - 0.0001);
          expect(slot.x + slot.w).toBeLessThanOrEqual(band.x + band.w + 0.0001);
          expect(slot.y + slot.h).toBeLessThanOrEqual(band.y + band.h + 0.0001);
        }
      }
    }
  });

  it('les grilles ne se chevauchent pas', () => {
    for (const layout of ['duo', 'trio', 'grid', 'six', 'mosaic', 'strips'] as const) {
      for (const orientation of ['landscape', 'portrait'] as const) {
        const slots = layoutSlots(layout, orientation);
        for (let a = 0; a < slots.length; a += 1) {
          for (let b = a + 1; b < slots.length; b += 1) {
            const apart =
              slots[a].x + slots[a].w <= slots[b].x + 0.0002 ||
              slots[b].x + slots[b].w <= slots[a].x + 0.0002 ||
              slots[a].y + slots[a].h <= slots[b].y + 0.0002 ||
              slots[b].y + slots[b].h <= slots[a].y + 0.0002;
            expect(apart).toBe(true);
          }
        }
      }
    }
  });

  it('une mise en page inconnue retombe sur la photo plein cadre', () => {
    expect(layoutSlots('inconnue' as never, 'landscape')).toEqual([{ x: 0, y: 0, w: 1, h: 1, rotation: 0, shape: 'rect' }]);
  });
});

describe('recadrage', () => {
  const crop = { zoom: 1, offsetX: 0, offsetY: 0 };

  it('remplit l’emplacement sans déformer la photo', () => {
    // Photo 4:3 dans un carré : la hauteur colle, la largeur dépasse des deux côtés.
    expect(photoPlacement(100, 100, { width: 400, height: 300 }, crop)).toEqual({
      left: expect.closeTo(-16.667, 2),
      top: 0,
      width: expect.closeTo(133.333, 2),
      height: 100,
    });
    // Photo en hauteur dans un emplacement large : la largeur colle.
    const tall = photoPlacement(200, 100, { width: 300, height: 600 }, crop);
    expect(tall.width).toBe(200);
    expect(tall.height).toBe(400);
    expect(tall.top).toBe(-150);
  });

  it('déplace la photo d’un bord à l’autre sans jamais montrer de vide', () => {
    const left = photoPlacement(100, 100, { width: 400, height: 300 }, { zoom: 1, offsetX: 1, offsetY: 0 });
    expect(left.left).toBeCloseTo(0, 5);
    const right = photoPlacement(100, 100, { width: 400, height: 300 }, { zoom: 1, offsetX: -1, offsetY: 0 });
    expect(right.left + right.width).toBeCloseTo(100, 5);
    const zoomed = photoPlacement(100, 100, { width: 400, height: 300 }, { zoom: 2, offsetX: 1, offsetY: -1 });
    expect(zoomed.left).toBeCloseTo(0, 5);
    expect(zoomed.top + zoomed.height).toBeCloseTo(100, 5);
  });

  it('une photo de taille inconnue remplit simplement l’emplacement', () => {
    expect(photoPlacement(120, 80, { width: 0, height: 0 }, crop)).toEqual({ left: 0, top: 0, width: 120, height: 80 });
    expect(photoPlacement(120, 80, null, crop)).toEqual({ left: 0, top: 0, width: 120, height: 80 });
    expect(photoPlacement(0, 80, null, crop)).toEqual({ left: 0, top: 0, width: 0, height: 0 });
  });

  it('convertit un glissement en déplacement, borné', () => {
    // 133 de large dans 100 : 16,67 de marge de chaque côté.
    const moved = cropAfterPan(100, 100, { width: 400, height: 300 }, crop, 8.333, 50);
    expect(moved.offsetX).toBeCloseTo(0.5, 2);
    // Rien ne dépasse en hauteur : le glissement vertical est sans effet.
    expect(moved.offsetY).toBe(0);
    expect(cropAfterPan(100, 100, { width: 400, height: 300 }, crop, 900, 0).offsetX).toBe(1);
    expect(cropAfterPan(100, 100, { width: 400, height: 300 }, crop, -900, 0).offsetX).toBe(-1);
  });

  it('borne le zoom', () => {
    expect(cropAfterZoom(crop, 2).zoom).toBe(2);
    expect(cropAfterZoom(crop, 99).zoom).toBe(POSTCARD_LIMITS.zoomMax);
    expect(cropAfterZoom(crop, 0.1).zoom).toBe(POSTCARD_LIMITS.zoomMin);
    expect(cropAfterZoom(crop, Number.NaN).zoom).toBe(1);
  });
});

describe('filtres', () => {
  it('propose au moins huit filtres, chacun avec une matrice de 20 nombres', () => {
    expect(POSTCARD_FILTER_IDS.length).toBeGreaterThanOrEqual(8);
    for (const id of POSTCARD_FILTER_IDS) {
      const filter = POSTCARD_FILTERS[id];
      expect(filter.id).toBe(id);
      expect(filter.matrix).toHaveLength(20);
      expect(filter.matrix.every((value) => Number.isFinite(value))).toBe(true);
      // L'opacité n'est jamais modifiée.
      expect(filter.matrix.slice(15)).toEqual([0, 0, 0, 1, 0]);
      expect(filterMatrixValues(id).split(' ')).toHaveLength(20);
      if (filter.veil) {
        expect(isHexColor(filter.veil.color)).toBe(true);
        expect(filter.veil.opacity).toBeGreaterThan(0);
        expect(filter.veil.opacity).toBeLessThan(0.6);
      }
    }
  });

  it('« original » ne change rien', () => {
    expect(POSTCARD_FILTERS.none.matrix).toEqual(IDENTITY_MATRIX);
    expect(applyMatrix(POSTCARD_FILTERS.none.matrix, [0.2, 0.5, 0.9])).toEqual([0.2, 0.5, 0.9]);
    expect(filterMatrixValues('inconnu' as never)).toBe(IDENTITY_MATRIX.join(' '));
  });

  it('le noir et blanc rend trois couleurs égales', () => {
    for (const id of ['mono', 'noir'] as const) {
      const [r, g, b] = applyMatrix(POSTCARD_FILTERS[id].matrix, [0.9, 0.3, 0.1]);
      expect(r).toBeCloseTo(g, 3);
      expect(g).toBeCloseTo(b, 3);
    }
  });

  it('le sépia tire vers le brun, le chaud vers le rouge, le froid vers le bleu', () => {
    const grey: [number, number, number] = [0.5, 0.5, 0.5];
    const sepia = applyMatrix(POSTCARD_FILTERS.sepia.matrix, grey);
    expect(sepia[0]).toBeGreaterThan(sepia[1]);
    expect(sepia[1]).toBeGreaterThan(sepia[2]);
    const warm = applyMatrix(POSTCARD_FILTERS.warm.matrix, grey);
    expect(warm[0]).toBeGreaterThan(warm[2]);
    const cool = applyMatrix(POSTCARD_FILTERS.cool.matrix, grey);
    expect(cool[2]).toBeGreaterThan(cool[0]);
  });

  it('« éclatant » renforce les couleurs, « doux » adoucit le contraste', () => {
    const vivid = applyMatrix(POSTCARD_FILTERS.vivid.matrix, [0.7, 0.4, 0.3]);
    expect(vivid[0] - vivid[2]).toBeGreaterThan(0.4);
    const softDark = applyMatrix(POSTCARD_FILTERS.soft.matrix, [0.05, 0.05, 0.05]);
    expect(softDark[0]).toBeGreaterThan(0.05);
  });

  it('compose deux matrices dans l’ordre', () => {
    expect(composeMatrices(IDENTITY_MATRIX, saturationMatrix(0.5))).toEqual(
      saturationMatrix(0.5).map((value) => Math.round(value * 10000) / 10000),
    );
    // Contraste puis noir et blanc : le décalage du contraste est conservé.
    const both = composeMatrices(contrastMatrix(2), saturationMatrix(0));
    const [r] = applyMatrix(both, [0.75, 0.75, 0.75]);
    expect(r).toBeCloseTo(1, 2);
  });
});

describe('palettes et matières', () => {
  it('ne contient que des couleurs valides', () => {
    const all = [
      ...POSTCARD_COLORS,
      ...POSTCARD_INKS,
      ...POSTCARD_SHADES.flat(),
      ...POSTCARD_GRADIENTS.flatMap((item) => [item.from, item.to]),
      ...Object.values(STAMP_DEFAULT_COLORS),
      ...Object.values(STICKER_META).map((meta) => meta.defaultColor),
      ...POSTCARD_BACK_PAPER_IDS.flatMap((id) => [BACK_PAPER_STYLES[id].base, BACK_PAPER_STYLES[id].line, BACK_PAPER_STYLES[id].ink]),
    ];
    expect(all.every((value) => isHexColor(value))).toBe(true);
    expect(POSTCARD_SHADES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(POSTCARD_SHADES.map((row) => row.length)).size).toBe(1);
  });

  it('calcule mélanges, transparence et encre lisible', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixHex('#FF0000', '#0000FF', 0)).toBe('#FF0000');
    expect(withAlpha('#fff', 0.5)).toBe('#FFFFFF80');
    expect(hslToHex(0, 100, 50)).toBe('#FF0000');
    expect(hslToHex(120, 100, 50)).toBe('#00FF00');
    expect(hslToHex(240, 100, 50)).toBe('#0000FF');
    expect(inkOn('#FFFFFF')).toBe('#1F2A33');
    expect(inkOn('#14233F')).toBe('#FFFFFF');
  });

  it('l’encre conseillée est lisible sur chaque papier du verso', () => {
    for (const id of POSTCARD_BACK_PAPER_IDS) {
      const style = BACK_PAPER_STYLES[id];
      expect(inkOn(style.base) === '#FFFFFF').toBe(style.dark);
    }
  });

  it('le hasard à graine est reproductible et reste entre 0 et 1', () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    const values = Array.from({ length: 50 }, () => a());
    expect(values).toEqual(Array.from({ length: 50 }, () => b()));
    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(seededRandom(8)()).not.toBe(values[0]);
  });
});

describe('autocollants, timbres et émojis', () => {
  it('propose au moins 16 autocollants dessinés et 8 timbres', () => {
    expect(POSTCARD_STICKER_IDS.length).toBeGreaterThanOrEqual(16);
    expect(POSTCARD_STAMP_IDS.length).toBeGreaterThanOrEqual(8);
    expect(POSTCARD_FONT_IDS).toHaveLength(9);
    expect(POSTCARD_FRAME_IDS.length).toBeGreaterThanOrEqual(8);
    for (const id of POSTCARD_STICKER_IDS) {
      const meta = STICKER_META[id];
      expect(meta.id).toBe(id);
      expect(meta.aspect).toBeGreaterThan(0);
      // Un autocollant à texte sait où l'écrire.
      expect(meta.textBox !== null).toBe(meta.hasText);
      if (meta.textBox) {
        expect(meta.textBox.x + meta.textBox.w).toBeLessThanOrEqual(1);
        expect(meta.textBox.y + meta.textBox.h).toBeLessThanOrEqual(1);
      }
    }
    for (const id of POSTCARD_STAMP_IDS) expect(isHexColor(STAMP_DEFAULT_COLORS[id])).toBe(true);
  });

  it('la palette d’émojis est classée et sans doublon', () => {
    const all = EMOJI_GROUPS.flatMap((group) => group.emojis);
    expect(EMOJI_GROUPS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(all).size).toBe(all.length);
    // Chaque entrée est un seul émoji complet.
    expect(all.every((emoji) => firstEmoji(emoji) === emoji)).toBe(true);
  });

  it('lit le premier émoji saisi au clavier, même composé', () => {
    expect(firstEmoji('🍕')).toBe('🍕');
    expect(firstEmoji('abc 🏖️ def')).toBe('🏖️');
    expect(firstEmoji('🇮🇹🇫🇷')).toBe('🇮🇹');
    expect(firstEmoji('👍🏽!')).toBe('👍🏽');
    expect(firstEmoji('👨‍👩‍👧 famille')).toBe('👨‍👩‍👧');
    expect(firstEmoji('🏴󠁧󠁢󠁳󠁣󠁴󠁿')).toBe('🏴󠁧󠁢󠁳󠁣󠁴󠁿');
    expect(firstEmoji('1️⃣ premier')).toBe('1️⃣');
    expect(firstEmoji('Rome 2027')).toBe('');
    expect(firstEmoji('')).toBe('');
    expect(firstEmoji(undefined as unknown as string)).toBe('');
  });
});

describe('modèles', () => {
  it('en propose au moins huit', () => {
    expect(POSTCARD_TEMPLATE_IDS.length).toBeGreaterThanOrEqual(8);
  });

  it.each(POSTCARD_TEMPLATE_IDS)('« %s » donne une carte valide et pré-remplie, en paysage et en portrait', (id) => {
    for (const orientation of ['landscape', 'portrait'] as const) {
      const design = buildTemplateDesign(id, CTX, orientation);
      expectClean(design);
      expect(design.templateId).toBe(id);
      expect(design.orientation).toBe(orientation);
      expect(postcardDesignFiles(design)).toEqual([]);
      // Chaque calque a son centre dans la carte et un identifiant unique.
      const ids = design.front.layers.map((layer) => layer.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const layer of design.front.layers) {
        expect(layer.x).toBeGreaterThan(0);
        expect(layer.x).toBeLessThan(1);
        expect(layer.y).toBeGreaterThan(0);
        expect(layer.y).toBeLessThan(1);
        if (layer.kind === 'text') expect(layer.text.trim()).not.toBe('');
      }
      // Pré-remplissage depuis le voyage : destination au recto, cachet, timbre et signature au verso.
      const texts = design.front.layers.map((layer) => (layer.kind === 'text' ? layer.text : layer.text)).join(' | ');
      expect(texts).toMatch(/Rome|mai 2027/);
      expect(design.back.postmark).toMatchObject({ enabled: true, place: 'Rome', date: '12.05.2027' });
      expect(design.back.stamp).toMatchObject({ mode: 'art', label: 'ROME', value: 'Lettre verte' });
      expect(design.back.signatureText).toBe('Camille');
      expect(design.back.closing).toBe('Je vous embrasse,');
      // L'encre du verso se lit sur son papier.
      expect(inkOn(BACK_PAPER_STYLES[design.back.paper].base) === '#FFFFFF').toBe(inkOn(design.back.ink) !== '#FFFFFF');
    }
  });

  it('timbre et cachet d’un road trip : des noms entiers, jamais « SAGRES FA »', () => {
    const marks = (destination: string) => {
      const { stamp, postmark } = buildTemplateDesign('roadtrip', { ...CTX, destination }, 'landscape').back;
      return [stamp.label, postmark.place];
    };
    expect(marks('Lisbonne → Evora → Sagres')).toEqual(['LISBONNE → SAGRES', 'Lisbonne → Sagres']);
    expect(marks('Nice → Gênes')).toEqual(['NICE → GÊNES', 'Nice → Gênes']);
    expect(marks('Saint-Quentin-en-Yvelines')).toEqual(['SAINT-QUENTIN', 'Saint-Quentin-en-Yvelines']);
    expect(buildBlankDesign({ ...CTX, destination: 'Lisbonne → Evora → Sagres' }).back.postmark.place).toBe('Lisbonne → Sagres');
  });

  it('un voyage sans destination ne crée pas de texte vide', () => {
    const design = buildTemplateDesign('minimal', { ...CTX, destination: '', greeting: '', dateLabel: '' }, 'landscape');
    expect(design.front.layers).toEqual([]);
    expectClean(design);
  });

  it('réduit un titre trop long', () => {
    expect(fitTitleSize('Rome', 0.2, 8)).toBe(0.2);
    expect(fitTitleSize('Saint-Jean-de-Luz', 0.2, 8)).toBeCloseTo(0.094, 3);
    expect(fitTitleSize('x'.repeat(200), 0.2, 8)).toBeCloseTo(0.09, 3);
  });

  it('en portrait, le titre d’un modèle tient sur une ligne', () => {
    const long = { ...CTX, destination: 'Rome, Italie' };
    for (const id of POSTCARD_TEMPLATE_IDS) {
      const portrait = buildTemplateDesign(id, long, 'portrait');
      for (const layer of portrait.front.layers) {
        // Chaque texte du modèle est déjà à la bonne taille : le réajuster ne change rien.
        if (layer.kind === 'text') expect(fitTextLayerSize(layer, 'portrait')).toBe(layer.size);
      }
      expectClean(portrait);
    }
    const title = (design: PostcardDesign) => design.front.layers.find((layer) => layer.kind === 'text' && layer.text === 'Rome, Italie');
    const wide = title(buildTemplateDesign('vintage', long, 'landscape'));
    const narrow = title(buildTemplateDesign('vintage', long, 'portrait'));
    expect(wide?.kind === 'text' && narrow?.kind === 'text' && narrow.size < wide.size).toBe(true);
  });

  it('appliquer un modèle garde les photos, le message, la signature et le destinataire', () => {
    let design = withPhotos(buildTemplateDesign('minimal', CTX), ['postcards/a.jpg', 'postcards/b.jpg']);
    design = {
      ...design,
      orientation: 'portrait',
      front: { ...design.front, photos: design.front.photos.map((slot, index) => (index === 0 ? { ...slot, zoom: 2, offsetX: 0.4 } : slot)) },
      back: {
        ...design.back,
        message: 'Il fait beau !',
        closing: 'Bises,',
        signature: { ...design.back.signature, strokes: [[0.1, 0.1, 0.9, 0.9]] },
        stamp: { ...design.back.stamp, mode: 'emoji', emoji: '🍕', label: 'PIZZA' },
        postmark: { ...design.back.postmark, enabled: false, place: 'Trastevere' },
        recipient: { name: 'Mamie', lines: ['3 rue des Lilas', '69001 Lyon'] },
      },
    };
    const themed = applyTemplate(design, 'pop', CTX);
    expectClean(themed);
    expect(themed.templateId).toBe('pop');
    expect(themed.orientation).toBe('portrait');
    expect(themed.front.layout).toBe('grid');
    expect(postcardDesignFiles(themed)).toEqual(['postcards/a.jpg', 'postcards/b.jpg']);
    expect(themed.front.photos[0]).toMatchObject({ zoom: 2, offsetX: 0.4, filter: 'vivid' });
    expect(themed.back.message).toBe('Il fait beau !');
    expect(themed.back.closing).toBe('Bises,');
    expect(themed.back.signature.strokes).toEqual([[0.1, 0.1, 0.9, 0.9]]);
    expect(themed.back.stamp).toMatchObject({ mode: 'emoji', emoji: '🍕', label: 'PIZZA' });
    expect(themed.back.postmark).toMatchObject({ enabled: false, place: 'Trastevere' });
    expect(themed.back.recipient).toEqual({ name: 'Mamie', lines: ['3 rue des Lilas', '69001 Lyon'] });
    // Le style, lui, vient du modèle.
    expect(themed.back.paper).toBe('grid');
    expect(themed.back.font).toBe('marker');
  });

  it('« Surprends-moi » est reproductible, change de modèle et ne cache aucune photo', () => {
    const start = withPhotos(buildTemplateDesign('minimal', CTX), ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg']);
    for (let seed = 1; seed <= 40; seed += 1) {
      const result = surpriseDesign(start, CTX, seededRandom(seed));
      expectClean(result);
      expect(result).toEqual(surpriseDesign(start, CTX, seededRandom(seed)));
      expect(result.templateId).not.toBe('minimal');
      expect(postcardDesignFiles(result).sort()).toEqual(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg']);
      expect(layoutSlotCount(result.front.layout)).toBeGreaterThanOrEqual(4);
      expect(result.front.photos.slice(0, 4).every((slot) => slot.photo)).toBe(true);
    }
  });

  it('« Surprends-moi » trouve une mise en page assez grande pour six photos', () => {
    const start = withPhotos(createBlankDesign(), ['1', '2', '3', '4', '5', '6']);
    const result = surpriseDesign(start, CTX, seededRandom(3));
    expect(layoutSlotCount(result.front.layout)).toBe(6);
    expect(photoCount(result)).toBe(6);
  });

  it('« Surprends-moi » accepte un hasard défaillant', () => {
    const start = buildTemplateDesign('vintage', CTX);
    expectClean(surpriseDesign(start, CTX, () => 1));
    expectClean(surpriseDesign(start, CTX, () => Number.NaN));
    expectClean(surpriseDesign(start, CTX, () => 0));
  });

  it('la carte vierge a un recto nu et un verso pré-rempli avec le voyage', () => {
    for (const orientation of ['landscape', 'portrait'] as const) {
      const design = buildBlankDesign(CTX, orientation);
      expectClean(design);
      expect(design.orientation).toBe(orientation);
      expect(design.templateId).toBeNull();
      expect(design.front.layers).toEqual([]);
      expect(design.front.layout).toBe('full');
      expect(design.back.closing).toBe('Je vous embrasse,');
      expect(design.back.signatureText).toBe('Camille');
      expect(design.back.postmark).toMatchObject({ enabled: true, place: 'Rome', date: '12.05.2027' });
      expect(design.back.stamp).toMatchObject({ label: 'ROME', value: 'Lettre verte' });
      expect(design.back.message).toBe('');
      expect(design.back.recipient).toEqual({ name: '', lines: [] });
    }
  });

  it('la carte vierge reste valide sans destination ni date', () => {
    const design = buildBlankDesign({ ...CTX, destination: '', dayLabel: '', name: '' });
    expectClean(design);
    expect(design.back.postmark.place).toBe('');
    expect(design.back.stamp.label).toBe('');
  });

  it('range les photos sans trou', () => {
    const design = createBlankDesign();
    const spread = {
      ...design,
      front: {
        ...design.front,
        photos: design.front.photos.map((slot, index) => (index === 2 || index === 5 ? { ...slot, photo: { file: `p${index}`, width: 1, height: 1 } } : slot)),
      },
    };
    const compact = compactPhotos(spread);
    expect(compact.front.photos.map((slot) => slot.photo?.file ?? null)).toEqual(['p2', 'p5', null, null, null, null]);
  });
});

describe('plan du verso', () => {
  it.each(['landscape', 'portrait'] as const)('les zones tiennent dans la carte (%s)', (orientation) => {
    const zones = backZones(orientation);
    for (const rect of [zones.message, zones.signature, zones.stamp, zones.postmark, zones.airmail, zones.address]) {
      expect(rect.w).toBeGreaterThan(0);
      expect(rect.h).toBeGreaterThan(0);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.w).toBeLessThanOrEqual(1);
      expect(rect.y + rect.h).toBeLessThanOrEqual(1);
    }
    expect(ADDRESS_ROWS).toBe(5);
    // Le message et l'adresse ne se chevauchent jamais.
    const overlap =
      zones.message.x < zones.address.x + zones.address.w &&
      zones.address.x < zones.message.x + zones.message.w &&
      zones.message.y < zones.address.y + zones.address.h &&
      zones.address.y < zones.message.y + zones.message.h;
    expect(overlap).toBe(false);
    // Le timbre garde ses proportions dans les deux formats.
    const size = cardSize(orientation, 1000);
    expect((zones.stamp.w * size.width) / (zones.stamp.h * size.height)).toBeCloseTo(0.215 / 0.265, 2);
  });

  it('retrouve la zone touchée', () => {
    const zones = backZones('landscape');
    const center = (rect: { x: number; y: number; w: number; h: number }) => [rect.x + rect.w / 2, rect.y + rect.h / 2] as const;
    expect(backZoneAt('landscape', ...center(zones.message))).toBe('message');
    expect(backZoneAt('landscape', ...center(zones.stamp))).toBe('stamp');
    expect(backZoneAt('landscape', ...center(zones.address))).toBe('address');
    expect(backZoneAt('landscape', ...center(zones.signature))).toBe('signature');
    expect(backZoneAt('landscape', zones.postmark.x + 0.01, zones.postmark.y + 0.01)).toBe('postmark');
    expect(backZoneAt('landscape', 0.001, 0.999)).toBeNull();
    expect(backZoneAt('portrait', ...center(backZones('portrait').message))).toBe('message');
  });
});
