/**
 * Tests des opérations d'édition d'une carte postale et de l'historique annuler / rétablir.
 */
import {
  addSignatureStroke,
  addStickerLayer,
  addTextLayer,
  canAddLayer,
  canAddStroke,
  clearSignature,
  clearSlotPhoto,
  duplicateLayer,
  findLayer,
  firstEmptySlot,
  hasRecipient,
  layerPosition,
  moveLayer,
  nextLayerId,
  removeLayer,
  reorderLayer,
  rotateLayer,
  scaleLayer,
  setAllFilters,
  setBackPaper,
  setBackground,
  setFrame,
  setLayout,
  setOrientation,
  setSignaturePen,
  setSlotCrop,
  setSlotFilter,
  setSlotPhoto,
  simplifyStroke,
  strokePath,
  swapSlots,
  transformLayer,
  undoSignatureStroke,
  updateBack,
  updateLayer,
  updatePostmark,
  updateRecipient,
  updateStamp,
  visibleSlotCount,
} from './postcardEdit';
import {
  HISTORY_LIMIT,
  canRedo,
  canUndo,
  commitHistory,
  createHistory,
  pruneHistory,
  redoHistory,
  undoHistory,
} from './postcardHistory';
import {
  POSTCARD_LIMITS,
  createBlankDesign,
  normalizeDesign,
  postcardDesignFiles,
  sameDesign,
  type PostcardDesign,
  type PostcardTextLayer,
} from './postcards';
import { fitTextLayerSize } from './postcardTexts';

const PHOTO_A = { file: 'postcards/a.jpg', width: 1600, height: 1200 };
const PHOTO_B = { file: 'postcards/b.jpg', width: 900, height: 1200 };

/** Toute opération doit rendre un dessin déjà valide. */
function expectValid(design: PostcardDesign) {
  expect(normalizeDesign(design)).toEqual(design);
}

describe('format, mise en page, cadre et fond', () => {
  it('change le format sans toucher au reste', () => {
    const design = createBlankDesign();
    const portrait = setOrientation(design, 'portrait');
    expect(portrait.orientation).toBe('portrait');
    expect(portrait.front).toBe(design.front);
    // Même valeur : le dessin n'est pas recréé (pas d'étape inutile dans l'historique).
    expect(setOrientation(design, 'landscape')).toBe(design);
  });

  it('en portrait, réduit un titre qui ne tiendrait plus sur sa ligne', () => {
    const added = addTextLayer(createBlankDesign(), {
      text: 'ROME, ITALIE',
      font: 'playfair',
      size: 0.113,
      uppercase: true,
      spacing: 0.04,
    });
    const layerId = added.id as string;
    // En paysage, la carte est large : rien ne bouge.
    expect(fitTextLayerSize(findLayer(added.design, layerId) as PostcardTextLayer, 'landscape')).toBe(0.113);
    const portrait = setOrientation(added.design, 'portrait');
    const title = findLayer(portrait, layerId) as PostcardTextLayer;
    expect(title.size).toBeLessThan(0.113);
    expect(title.size).toBeGreaterThan(0.06);
    // Une fois ajusté, le titre tient : un second passage ne le réduit plus.
    expect(fitTextLayerSize(title, 'portrait')).toBe(title.size);
    expectValid(portrait);
    // Revenir en paysage ne grossit pas le texte tout seul (l'annulation est là pour ça).
    expect((findLayer(setOrientation(portrait, 'landscape'), layerId) as PostcardTextLayer).size).toBe(title.size);
  });

  it('ne réduit ni les textes longs, ni ceux sur plusieurs lignes, ni en dessous de la taille minimale', () => {
    const long = addTextLayer(createBlankDesign(), { text: 'Un petit mot plus long qui passe à la ligne tout seul', size: 0.12 });
    const lines = addTextLayer(long.design, { text: 'BONS BAISERS\nDE ROME', size: 0.2, uppercase: true });
    const portrait = setOrientation(lines.design, 'portrait');
    expect((findLayer(portrait, long.id as string) as PostcardTextLayer).size).toBe(0.12);
    expect((findLayer(portrait, lines.id as string) as PostcardTextLayer).size).toBe(0.2);
    const huge = addTextLayer(createBlankDesign(), { text: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWW', size: 0.4, uppercase: true, width: 0.15 });
    const tiny = findLayer(setOrientation(huge.design, 'portrait'), huge.id as string) as PostcardTextLayer;
    expect(tiny.size).toBe(POSTCARD_LIMITS.textSizeMin);
  });

  it('change la mise en page en gardant les photos', () => {
    let design = setSlotPhoto(createBlankDesign(), 0, PHOTO_A);
    design = setSlotPhoto(design, 3, PHOTO_B);
    const grid = setLayout(design, 'grid');
    expect(grid.front.layout).toBe('grid');
    expect(visibleSlotCount(grid)).toBe(4);
    expect(postcardDesignFiles(grid)).toEqual(['postcards/a.jpg', 'postcards/b.jpg']);
    // Revenir à une photo : la seconde est cachée, pas perdue.
    const full = setLayout(grid, 'full');
    expect(visibleSlotCount(full)).toBe(1);
    expect(full.front.photos[3].photo).toEqual(PHOTO_B);
    expect(setLayout(full, 'full')).toBe(full);
    expectValid(full);
  });

  it('change le cadre et sa couleur', () => {
    const design = createBlankDesign();
    expect(setFrame(design, 'polaroid').front).toMatchObject({ frame: 'polaroid', frameColor: '#FFFFFF' });
    expect(setFrame(design, 'tape', '#F3E3A6').front).toMatchObject({ frame: 'tape', frameColor: '#F3E3A6' });
  });

  it('remet un fond incorrect d’aplomb', () => {
    const design = setBackground(createBlankDesign(), { kind: 'gradient', from: 'x', to: '#000000', angle: 500 });
    expect(design.front.background).toEqual({ kind: 'gradient', from: '#FFFFFF', to: '#000000', angle: 360 });
    expect(setBackground(design, { kind: 'paper', paper: 'kraft' }).front.background).toEqual({ kind: 'paper', paper: 'kraft' });
    expectValid(design);
  });
});

describe('photos', () => {
  it('pose une photo, remet le recadrage à zéro et garde le filtre', () => {
    let design = setSlotFilter(createBlankDesign(), 0, 'sepia');
    design = setSlotPhoto(design, 0, PHOTO_A);
    design = setSlotCrop(design, 0, { zoom: 2.5, offsetX: 0.4, offsetY: -0.2 });
    expect(design.front.photos[0]).toEqual({ photo: PHOTO_A, zoom: 2.5, offsetX: 0.4, offsetY: -0.2, filter: 'sepia' });
    // Nouvelle photo au même endroit : le recadrage de l'ancienne ne s'applique plus.
    design = setSlotPhoto(design, 0, PHOTO_B);
    expect(design.front.photos[0]).toEqual({ photo: PHOTO_B, zoom: 1, offsetX: 0, offsetY: 0, filter: 'sepia' });
    expectValid(design);
  });

  it('borne le recadrage', () => {
    const design = setSlotCrop(setSlotPhoto(createBlankDesign(), 0, PHOTO_A), 0, { zoom: 50, offsetX: 3, offsetY: -3 });
    expect(design.front.photos[0]).toMatchObject({ zoom: POSTCARD_LIMITS.zoomMax, offsetX: 1, offsetY: -1 });
  });

  it('ignore un emplacement qui n’existe pas ou une photo sans fichier', () => {
    const design = createBlankDesign();
    expect(setSlotPhoto(design, 6, PHOTO_A)).toBe(design);
    expect(setSlotPhoto(design, -1, PHOTO_A)).toBe(design);
    expect(setSlotPhoto(design, 1.5, PHOTO_A)).toBe(design);
    expect(setSlotPhoto(design, 0, { file: '', width: 1, height: 1 })).toBe(design);
    expect(clearSlotPhoto(design, 99)).toBe(design);
  });

  it('retire une photo', () => {
    let design = setSlotPhoto(createBlankDesign(), 1, PHOTO_A);
    design = setSlotFilter(design, 1, 'mono');
    design = clearSlotPhoto(design, 1);
    expect(design.front.photos[1]).toEqual({ photo: null, zoom: 1, offsetX: 0, offsetY: 0, filter: 'mono' });
    expect(postcardDesignFiles(design)).toEqual([]);
  });

  it('trouve le premier emplacement visible encore vide', () => {
    let design = setLayout(createBlankDesign(), 'duo');
    expect(firstEmptySlot(design)).toBe(0);
    design = setSlotPhoto(design, 0, PHOTO_A);
    expect(firstEmptySlot(design)).toBe(1);
    design = setSlotPhoto(design, 1, PHOTO_B);
    // Les emplacements 2 à 5 sont vides mais cachés par la mise en page.
    expect(firstEmptySlot(design)).toBe(-1);
  });

  it('applique un filtre à une photo ou à toutes', () => {
    const one = setSlotFilter(createBlankDesign(), 2, 'warm');
    expect(one.front.photos.map((slot) => slot.filter)).toEqual(['none', 'none', 'warm', 'none', 'none', 'none']);
    const all = setAllFilters(one, 'noir');
    expect(all.front.photos.every((slot) => slot.filter === 'noir')).toBe(true);
    expect(setSlotFilter(one, 0, 'inconnu' as never).front.photos[0].filter).toBe('none');
  });

  it('échange deux emplacements', () => {
    let design = setSlotPhoto(createBlankDesign(), 0, PHOTO_A);
    design = setSlotCrop(design, 0, { zoom: 2 });
    design = setSlotPhoto(design, 1, PHOTO_B);
    const swapped = swapSlots(design, 0, 1);
    expect(swapped.front.photos[0].photo).toEqual(PHOTO_B);
    expect(swapped.front.photos[1]).toMatchObject({ photo: PHOTO_A, zoom: 2 });
    expect(swapSlots(design, 0, 0)).toBe(design);
    expect(swapSlots(design, 0, 9)).toBe(design);
  });
});

describe('calques', () => {
  it('ajoute un texte et un autocollant, chacun avec son identifiant', () => {
    const blank = createBlankDesign();
    const first = addTextLayer(blank, { text: 'Bons baisers', font: 'pacifico' });
    expect(first.id).toBe('l1');
    expect(findLayer(first.design, 'l1')).toMatchObject({ kind: 'text', text: 'Bons baisers', font: 'pacifico', x: 0.5, y: 0.5 });
    const second = addStickerLayer(first.design, { art: 'plane' });
    expect(second.id).toBe('l2');
    // Un dessin arrive dans sa couleur conseillée.
    expect(findLayer(second.design, 'l2')).toMatchObject({ kind: 'sticker', mode: 'art', art: 'plane', color: '#2D6CDF' });
    const emoji = addStickerLayer(second.design, { mode: 'emoji', emoji: '🍕' });
    expect(findLayer(emoji.design, emoji.id)).toMatchObject({ mode: 'emoji', emoji: '🍕' });
    expect(emoji.design.front.layers.map((layer) => layer.id)).toEqual(['l1', 'l2', 'l3']);
    // Le dessin d'origine n'a pas bougé.
    expect(blank.front.layers).toEqual([]);
    expectValid(emoji.design);
  });

  it('garde la couleur choisie par l’appelant', () => {
    const { design, id } = addStickerLayer(createBlankDesign(), { art: 'sun', color: '#000000' });
    expect(findLayer(design, id)).toMatchObject({ color: '#000000' });
  });

  it('ne réutilise jamais un identifiant encore présent', () => {
    let design = addTextLayer(createBlankDesign(), { text: 'a' }).design;
    design = addTextLayer(design, { text: 'b' }).design;
    design = addTextLayer(design, { text: 'c' }).design;
    design = removeLayer(design, 'l1');
    // Deux calques restants (l2, l3) : le suivant ne peut pas s'appeler l3.
    expect(nextLayerId(design)).toBe('l4');
    const added = addTextLayer(design, { text: 'd' });
    expect(new Set(added.design.front.layers.map((layer) => layer.id)).size).toBe(3);
  });

  it('refuse un calque de plus quand la carte est pleine', () => {
    let design = createBlankDesign();
    for (let index = 0; index < POSTCARD_LIMITS.layers; index += 1) design = addStickerLayer(design).design;
    expect(design.front.layers).toHaveLength(POSTCARD_LIMITS.layers);
    expect(canAddLayer(design)).toBe(false);
    expect(addTextLayer(design, { text: 'trop' })).toEqual({ design, id: null });
    expect(duplicateLayer(design, 'l1')).toEqual({ design, id: null });
  });

  it('modifie un calque en gardant les valeurs dans leurs bornes', () => {
    const { design, id } = addTextLayer(createBlankDesign(), { text: 'Rome' });
    const changed = updateLayer(design, id as string, { size: 5, color: 'rouge', uppercase: true, spacing: -9, text: 'x'.repeat(500) });
    const layer = findLayer(changed, id);
    expect(layer).toMatchObject({ size: POSTCARD_LIMITS.textSizeMax, color: '#1F2A33', uppercase: true, spacing: POSTCARD_LIMITS.spacingMin });
    expect(layer?.kind === 'text' && layer.text.length).toBe(POSTCARD_LIMITS.textLength);
    // On ne change ni la nature ni l'identifiant d'un calque.
    const sneaky = updateLayer(design, id as string, { kind: 'sticker', id: 'autre' } as never);
    expect(findLayer(sneaky, id)).toMatchObject({ kind: 'text', id });
    expect(updateLayer(design, 'absent', { x: 0 })).toBe(design);
    expectValid(changed);
  });

  it('déplace un calque sans jamais sortir son centre de la carte', () => {
    const { design, id } = addStickerLayer(createBlankDesign());
    const layerId = id as string;
    expect(findLayer(moveLayer(design, layerId, 0.2, -0.1), layerId)).toMatchObject({ x: 0.7, y: 0.4 });
    expect(findLayer(moveLayer(design, layerId, 5, 5), layerId)).toMatchObject({ x: 1, y: 1 });
    expect(findLayer(moveLayer(design, layerId, -5, -5), layerId)).toMatchObject({ x: 0, y: 0 });
    expect(findLayer(moveLayer(design, layerId, Number.NaN, 0), layerId)).toMatchObject({ x: 0.5 });
    expect(moveLayer(design, 'absent', 1, 1)).toBe(design);
  });

  it('agrandit et réduit dans les bornes', () => {
    const { design, id } = addStickerLayer(createBlankDesign(), { size: 0.2 });
    const layerId = id as string;
    expect(findLayer(scaleLayer(design, layerId, 2), layerId)?.size).toBeCloseTo(0.4, 5);
    expect(findLayer(scaleLayer(design, layerId, 100), layerId)?.size).toBe(POSTCARD_LIMITS.stickerSizeMax);
    expect(findLayer(scaleLayer(design, layerId, 0.001), layerId)?.size).toBe(POSTCARD_LIMITS.stickerSizeMin);
    // Facteur absurde : rien ne change.
    expect(findLayer(scaleLayer(design, layerId, 0), layerId)?.size).toBe(0.2);
    expect(findLayer(scaleLayer(design, layerId, Number.NaN), layerId)?.size).toBe(0.2);
  });

  it('un texte agrandi élargit sa zone pour garder ses retours à la ligne', () => {
    const { design, id } = addTextLayer(createBlankDesign(), { text: 'Rome', size: 0.1, width: 0.4 });
    const layerId = id as string;
    const bigger = findLayer(scaleLayer(design, layerId, 1.5), layerId);
    expect(bigger?.size).toBeCloseTo(0.15, 5);
    expect(bigger?.kind === 'text' && bigger.width).toBeCloseTo(0.6, 5);
    const huge = findLayer(scaleLayer(design, layerId, 50), layerId);
    expect(huge?.size).toBe(POSTCARD_LIMITS.textSizeMax);
    expect(huge?.kind === 'text' && huge.width).toBe(POSTCARD_LIMITS.textWidthMax);
  });

  it('tourne un calque et garde l’angle entre -180 et 180', () => {
    const { design, id } = addStickerLayer(createBlankDesign(), { rotation: 170 });
    const layerId = id as string;
    expect(findLayer(rotateLayer(design, layerId, 15), layerId)?.rotation).toBe(-175);
    expect(findLayer(rotateLayer(design, layerId, -350), layerId)?.rotation).toBe(180);
    expect(findLayer(rotateLayer(design, layerId, 720), layerId)?.rotation).toBe(170);
  });

  it('applique déplacement, taille et rotation en un seul geste', () => {
    const { design, id } = addStickerLayer(createBlankDesign(), { size: 0.2 });
    const layer = findLayer(transformLayer(design, id as string, { dx: 0.1, dy: 0.1, scale: 1.5, rotation: 30 }), id);
    expect(layer).toMatchObject({ x: 0.6, y: 0.6, rotation: 30 });
    expect(layer?.size).toBeCloseTo(0.3, 5);
  });

  it('change l’ordre d’empilement', () => {
    let design = createBlankDesign();
    for (const text of ['a', 'b', 'c', 'd']) design = addTextLayer(design, { text }).design;
    const order = (value: PostcardDesign) => value.front.layers.map((layer) => layer.id).join(',');
    expect(order(design)).toBe('l1,l2,l3,l4');
    expect(order(reorderLayer(design, 'l1', 'forward'))).toBe('l2,l1,l3,l4');
    expect(order(reorderLayer(design, 'l4', 'backward'))).toBe('l1,l2,l4,l3');
    expect(order(reorderLayer(design, 'l1', 'front'))).toBe('l2,l3,l4,l1');
    expect(order(reorderLayer(design, 'l3', 'back'))).toBe('l3,l1,l2,l4');
    // Déjà tout devant ou tout derrière : rien ne change.
    expect(reorderLayer(design, 'l4', 'forward')).toBe(design);
    expect(reorderLayer(design, 'l4', 'front')).toBe(design);
    expect(reorderLayer(design, 'l1', 'backward')).toBe(design);
    expect(reorderLayer(design, 'absent', 'front')).toBe(design);
    expect(layerPosition(design, 'l1')).toEqual({ index: 0, count: 4 });
    expect(layerPosition(design, 'l4')).toEqual({ index: 3, count: 4 });
    expect(layerPosition(design, 'absent')).toBeNull();
  });

  it('duplique un calque, décalé et posé au-dessus', () => {
    const { design, id } = addTextLayer(createBlankDesign(), { text: 'Rome', font: 'bebas', rotation: 12, x: 0.3, y: 0.3 });
    const copy = duplicateLayer(design, id as string);
    expect(copy.id).toBe('l2');
    expect(copy.design.front.layers).toHaveLength(2);
    const duplicated = findLayer(copy.design, 'l2');
    expect(duplicated).toMatchObject({ kind: 'text', text: 'Rome', font: 'bebas', rotation: 12 });
    expect(duplicated?.x).toBeCloseTo(0.34, 5);
    expect(duplicated?.y).toBeCloseTo(0.35, 5);
    // Modifier la copie ne touche pas l'original.
    const edited = updateLayer(copy.design, 'l2', { text: 'Florence' });
    expect(findLayer(edited, 'l1')).toMatchObject({ text: 'Rome' });
    expect(duplicateLayer(design, 'absent')).toEqual({ design, id: null });
  });

  it('une copie posée au bord reste dans la carte', () => {
    const { design, id } = addStickerLayer(createBlankDesign(), { x: 0.99, y: 0.99 });
    const copy = duplicateLayer(design, id as string);
    expect(findLayer(copy.design, copy.id)).toMatchObject({ x: 1, y: 1 });
    expectValid(copy.design);
  });

  it('supprime un calque', () => {
    let design = addTextLayer(createBlankDesign(), { text: 'a' }).design;
    design = addStickerLayer(design).design;
    const removed = removeLayer(design, 'l1');
    expect(removed.front.layers.map((layer) => layer.id)).toEqual(['l2']);
    expect(removeLayer(design, 'absent')).toBe(design);
    expect(findLayer(removed, 'l1')).toBeUndefined();
    expect(findLayer(removed, null)).toBeUndefined();
  });
});

describe('verso', () => {
  it('modifie le message et son style dans les bornes', () => {
    const design = updateBack(createBlankDesign(), { message: 'x'.repeat(2000), size: 1, font: 'elite', align: 'center', ink: '#1D3FA6' });
    expect(design.back.message).toHaveLength(POSTCARD_LIMITS.messageLength);
    expect(design.back).toMatchObject({ size: POSTCARD_LIMITS.messageSizeMax, font: 'elite', align: 'center', ink: '#1D3FA6' });
    expectValid(design);
  });

  it('changer de papier garde une encre lisible', () => {
    const design = createBlankDesign();
    const night = setBackPaper(design, 'night');
    expect(night.back.paper).toBe('night');
    // Encre foncée sur papier bleu nuit : elle passe au clair, ainsi que le cachet et la signature.
    expect(night.back.ink).toBe('#F4F1E8');
    expect(night.back.postmark.color).toBe('#F4F1E8');
    expect(night.back.signature.color).toBe('#F4F1E8');
    // Retour sur papier clair : l'encre claire redevient foncée.
    const cream = setBackPaper(night, 'cream');
    expect(cream.back.ink).toBe('#3B2F2A');
    // Une encre déjà lisible n'est pas touchée.
    const blue = setBackPaper(updateBack(design, { ink: '#1D3FA6' }), 'kraft');
    expect(blue.back.ink).toBe('#1D3FA6');
    expectValid(night);
  });

  it('modifie le timbre, le cachet et le destinataire', () => {
    let design = updateStamp(createBlankDesign(), { mode: 'emoji', emoji: '🍕', label: 'ROMA', value: '1,39 €' });
    expect(design.back.stamp).toMatchObject({ mode: 'emoji', emoji: '🍕', label: 'ROMA', value: '1,39 €' });
    // Timbre « émoji » vidé : il redevient un dessin plutôt que de disparaître.
    expect(updateStamp(design, { emoji: '' }).back.stamp.mode).toBe('art');
    design = updatePostmark(design, { enabled: false, place: 'Trastevere' });
    expect(design.back.postmark).toMatchObject({ enabled: false, place: 'Trastevere' });
    expect(hasRecipient(design)).toBe(false);
    design = updateRecipient(design, { name: 'Mamie', lines: ['3 rue des Lilas', '69001 Lyon', '', '', 'en trop'] });
    expect(design.back.recipient.lines).toHaveLength(POSTCARD_LIMITS.recipientLines);
    expect(hasRecipient(design)).toBe(true);
    expect(hasRecipient(updateRecipient(design, { name: '  ', lines: ['', ' '] }))).toBe(false);
    expectValid(design);
  });
});

describe('signature dessinée', () => {
  it('allège un trait en gardant son début et sa fin', () => {
    const points = [0.1, 0.1, 0.101, 0.1, 0.102, 0.1, 0.2, 0.1, 0.2005, 0.1, 0.3, 0.3];
    expect(simplifyStroke(points)).toEqual([0.1, 0.1, 0.2, 0.1, 0.3, 0.3]);
    // Nombre impair de valeurs : la dernière, orpheline, est ignorée.
    expect(simplifyStroke([0.1, 0.1, 0.5])).toEqual([0.1, 0.1]);
    expect(simplifyStroke([Number.NaN, 0.1, 0.4, 0.4])).toEqual([0.4, 0.4]);
    expect(simplifyStroke([])).toEqual([]);
  });

  it('ne dépasse jamais la limite enregistrable', () => {
    const long: number[] = [];
    for (let index = 0; index < 2000; index += 1) long.push((index % 100) / 100, Math.floor(index / 100) / 20);
    const simplified = simplifyStroke(long, 0);
    expect(simplified.length).toBeLessThanOrEqual(POSTCARD_LIMITS.strokeValues);
    expect(simplified.length % 2).toBe(0);
    expect(simplified.slice(0, 2)).toEqual(long.slice(0, 2));
    expect(simplified.slice(-2)).toEqual(long.slice(-2));
  });

  it('ajoute des traits, annule le dernier, efface tout', () => {
    let design = addSignatureStroke(createBlankDesign(), [0.1, 0.1, 0.5, 0.5, 0.9, 0.2]);
    design = addSignatureStroke(design, [0.2, 0.8, 0.8, 0.8]);
    expect(design.back.signature.strokes).toEqual([
      [0.1, 0.1, 0.5, 0.5, 0.9, 0.2],
      [0.2, 0.8, 0.8, 0.8],
    ]);
    // Un toucher sans mouvement ne laisse qu'un point : il est gardé (c'est un point sur un i).
    expect(addSignatureStroke(design, [0.5, 0.5]).back.signature.strokes).toHaveLength(3);
    expect(addSignatureStroke(design, [])).toBe(design);
    const undone = undoSignatureStroke(design);
    expect(undone.back.signature.strokes).toEqual([[0.1, 0.1, 0.5, 0.5, 0.9, 0.2]]);
    const cleared = clearSignature(design);
    expect(cleared.back.signature.strokes).toEqual([]);
    expect(undoSignatureStroke(cleared)).toBe(cleared);
    expect(clearSignature(cleared)).toBe(cleared);
    expectValid(design);
  });

  it('garde les points dans la zone et limite le nombre de traits', () => {
    let design = addSignatureStroke(createBlankDesign(), [-0.5, 1.5, 0.5, 0.5]);
    expect(design.back.signature.strokes[0]).toEqual([0, 1, 0.5, 0.5]);
    for (let index = 0; index < POSTCARD_LIMITS.signatureStrokes + 5; index += 1) design = addSignatureStroke(design, [0.1, 0.1, 0.9, 0.9]);
    expect(design.back.signature.strokes).toHaveLength(POSTCARD_LIMITS.signatureStrokes);
    expect(canAddStroke(design)).toBe(false);
  });

  it('règle le stylo', () => {
    const design = setSignaturePen(createBlankDesign(), { color: '#1D3FA6', width: 1 });
    expect(design.back.signature).toMatchObject({ color: '#1D3FA6', width: POSTCARD_LIMITS.penWidthMax });
    expect(setSignaturePen(design, { width: 0.012 }).back.signature).toMatchObject({ color: '#1D3FA6', width: 0.012 });
  });

  it('transforme un trait en chemin à dessiner', () => {
    expect(strokePath([0, 0, 0.5, 0.5, 1, 0], 200, 100)).toBe('M 0 0 L 100 50 L 200 0');
    expect(strokePath([0.5, 0.5], 200, 100)).toBe('M 100 50 l 0.01 0.01');
    expect(strokePath([], 200, 100)).toBe('');
  });
});

describe('historique annuler / rétablir', () => {
  it('annule puis rétablit dans l’ordre', () => {
    let history = createHistory('a');
    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
    history = commitHistory(history, 'b');
    history = commitHistory(history, 'c');
    expect(history).toEqual({ past: ['a', 'b'], present: 'c', future: [] });
    history = undoHistory(history);
    expect(history).toEqual({ past: ['a'], present: 'b', future: ['c'] });
    history = undoHistory(history);
    expect(history).toEqual({ past: [], present: 'a', future: ['b', 'c'] });
    // Plus rien à annuler : sans effet.
    expect(undoHistory(history)).toBe(history);
    history = redoHistory(history);
    expect(history).toEqual({ past: ['a'], present: 'b', future: ['c'] });
    history = redoHistory(history);
    expect(history.present).toBe('c');
    expect(redoHistory(history)).toBe(history);
  });

  it('une nouvelle modification efface ce qui avait été annulé', () => {
    let history = commitHistory(commitHistory(createHistory('a'), 'b'), 'c');
    history = undoHistory(history);
    history = commitHistory(history, 'd');
    expect(history).toEqual({ past: ['a', 'b'], present: 'd', future: [] });
    expect(canRedo(history)).toBe(false);
  });

  it('ignore une modification qui ne change rien', () => {
    const history = commitHistory(createHistory('a'), 'b');
    expect(commitHistory(history, 'b')).toBe(history);
    // Avec des dessins : même contenu = pas de nouvelle étape, même si l'objet est différent.
    const designs = createHistory(createBlankDesign());
    expect(commitHistory(designs, createBlankDesign(), { same: sameDesign })).toBe(designs);
    expect(commitHistory(designs, createBlankDesign('portrait'), { same: sameDesign }).past).toHaveLength(1);
  });

  it('garde au moins trente étapes et oublie les plus vieilles', () => {
    expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(30);
    let history = createHistory(0);
    for (let step = 1; step <= HISTORY_LIMIT + 25; step += 1) history = commitHistory(history, step);
    expect(history.past).toHaveLength(HISTORY_LIMIT);
    expect(history.present).toBe(HISTORY_LIMIT + 25);
    expect(history.past[0]).toBe(25);
    // On peut annuler exactement HISTORY_LIMIT fois.
    let undone = history;
    for (let step = 0; step < HISTORY_LIMIT; step += 1) undone = undoHistory(undone);
    expect(undone.present).toBe(25);
    expect(canUndo(undone)).toBe(false);
    expect(undone.future).toHaveLength(HISTORY_LIMIT);
    expect(commitHistory(createHistory(0), 1, { limit: 0 }).past).toEqual([0]);
  });

  it('rejoue une vraie séance d’édition', () => {
    let history = createHistory(createBlankDesign());
    const apply = (change: (design: PostcardDesign) => PostcardDesign) => {
      history = commitHistory(history, change(history.present), { same: sameDesign });
    };
    apply((design) => setSlotPhoto(design, 0, PHOTO_A));
    apply((design) => addTextLayer(design, { text: 'Rome' }).design);
    apply((design) => moveLayer(design, 'l1', 0.1, 0.1));
    apply((design) => removeLayer(design, 'l1'));
    expect(history.present.front.layers).toEqual([]);
    history = undoHistory(history);
    expect(findLayer(history.present, 'l1')).toMatchObject({ x: 0.6, y: 0.6 });
    history = undoHistory(history);
    expect(findLayer(history.present, 'l1')).toMatchObject({ x: 0.5, y: 0.5 });
    history = undoHistory(undoHistory(history));
    expect(postcardDesignFiles(history.present)).toEqual([]);
    history = redoHistory(history);
    expect(postcardDesignFiles(history.present)).toEqual(['postcards/a.jpg']);
  });

  it('retire les étapes devenues inutilisables sans toucher à l’état courant', () => {
    let history = createHistory(1);
    for (const value of [2, 3, 4, 5]) history = commitHistory(history, value);
    history = undoHistory(undoHistory(history));
    expect(history).toEqual({ past: [1, 2], present: 3, future: [4, 5] });
    const pruned = pruneHistory(history, (value) => value % 2 === 1);
    expect(pruned).toEqual({ past: [1], present: 3, future: [5] });
    // L'état courant reste, même s'il ne passe pas le filtre.
    expect(pruneHistory(history, () => false)).toEqual({ past: [], present: 3, future: [] });
    expect(pruneHistory(history, () => true)).toBe(history);
  });
});
