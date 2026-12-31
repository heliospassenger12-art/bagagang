/**
 * Opérations d'édition d'une carte postale.
 *
 * Fonctions PURES : chacune reçoit un dessin et en rend un NOUVEAU (l'ancien n'est jamais modifié,
 * ce qui rend l'annulation triviale). Toutes gardent le dessin valide : positions dans la carte,
 * tailles dans leurs bornes, nombre de calques limité.
 */
import { BACK_PAPER_STYLES, luminanceOf } from './postcardPalette';
import { layoutSlotCount, type PhotoCrop } from './postcardLayouts';
import { STICKER_META } from './postcardStickers';
import { fitTextLayerSize, spreadTexts } from './postcardTexts';
import {
  POSTCARD_LIMITS,
  clampNumber,
  defaultStickerLayer,
  defaultTextLayer,
  emptyPhotoSlot,
  normalizeBack,
  normalizeBackground,
  normalizeLayer,
  normalizePhoto,
  normalizePhotoSlot,
  normalizeRotation,
  type PostcardBackDesign,
  type PostcardBackPaperId,
  type PostcardBackground,
  type PostcardDesign,
  type PostcardFilterId,
  type PostcardFrameId,
  type PostcardFrontDesign,
  type PostcardLayer,
  type PostcardLayoutId,
  type PostcardOrientation,
  type PostcardPhoto,
  type PostcardPhotoSlot,
  type PostcardPostmark,
  type PostcardRecipient,
  type PostcardStamp,
  type PostcardStickerLayer,
  type PostcardTextLayer,
} from './postcards';

// ---------------------------------------------------------------------------
// Recto : format, mise en page, cadre, fond
// ---------------------------------------------------------------------------

function withFront(design: PostcardDesign, front: Partial<PostcardFrontDesign>): PostcardDesign {
  return { ...design, front: { ...design.front, ...front } };
}

export function setOrientation(design: PostcardDesign, orientation: PostcardOrientation): PostcardDesign {
  if (design.orientation === orientation) return design;
  // La carte change de largeur : un titre qui ne tiendrait plus sur sa ligne est réduit juste ce qu'il faut.
  const fitted = design.front.layers.map((layer) => {
    if (layer.kind !== 'text') return layer;
    const size = fitTextLayerSize(layer, orientation);
    return size === layer.size ? layer : { ...layer, size };
  });
  // Elle change aussi de hauteur : deux textes l'un sous l'autre ne se retrouvent pas l'un sur l'autre.
  const layers = spreadTexts(fitted, orientation, { layers: design.front.layers, orientation: design.orientation });
  const changed = layers.some((layer, index) => layer !== design.front.layers[index]);
  return changed ? { ...design, orientation, front: { ...design.front, layers } } : { ...design, orientation };
}

/** Change la mise en page. Les photos déjà choisies restent à leur place (dans l'ordre). */
export function setLayout(design: PostcardDesign, layout: PostcardLayoutId): PostcardDesign {
  if (design.front.layout === layout) return design;
  return withFront(design, { layout });
}

export function setFrame(design: PostcardDesign, frame: PostcardFrameId, frameColor?: string): PostcardDesign {
  return withFront(design, { frame, frameColor: frameColor ?? design.front.frameColor });
}

export function setBackground(design: PostcardDesign, background: PostcardBackground): PostcardDesign {
  return withFront(design, { background: normalizeBackground(background) });
}

// ---------------------------------------------------------------------------
// Recto : photos
// ---------------------------------------------------------------------------

function validSlot(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < POSTCARD_LIMITS.photoSlots;
}

function withSlot(
  design: PostcardDesign,
  index: number,
  change: (slot: PostcardPhotoSlot) => PostcardPhotoSlot,
): PostcardDesign {
  if (!validSlot(index)) return design;
  const photos = design.front.photos.map((slot, position) => (position === index ? normalizePhotoSlot(change(slot)) : slot));
  return withFront(design, { photos });
}

/** Nombre d'emplacements visibles avec la mise en page actuelle. */
export function visibleSlotCount(design: PostcardDesign): number {
  return layoutSlotCount(design.front.layout);
}

/** Premier emplacement visible encore vide, ou -1 si tous ont une photo. */
export function firstEmptySlot(design: PostcardDesign): number {
  const count = visibleSlotCount(design);
  return design.front.photos.findIndex((slot, index) => index < count && !slot.photo);
}

/** Pose une photo dans un emplacement ; le recadrage repart de zéro, le filtre est gardé. */
export function setSlotPhoto(design: PostcardDesign, index: number, photo: PostcardPhoto): PostcardDesign {
  const clean = normalizePhoto(photo);
  if (!clean) return design;
  return withSlot(design, index, (slot) => ({ ...slot, photo: clean, zoom: 1, offsetX: 0, offsetY: 0 }));
}

export function clearSlotPhoto(design: PostcardDesign, index: number): PostcardDesign {
  return withSlot(design, index, (slot) => ({ ...emptyPhotoSlot(), filter: slot.filter }));
}

export function setSlotCrop(design: PostcardDesign, index: number, crop: Partial<PhotoCrop>): PostcardDesign {
  return withSlot(design, index, (slot) => ({ ...slot, ...crop }));
}

export function setSlotFilter(design: PostcardDesign, index: number, filter: PostcardFilterId): PostcardDesign {
  return withSlot(design, index, (slot) => ({ ...slot, filter }));
}

/** Même filtre sur toutes les photos de la carte. */
export function setAllFilters(design: PostcardDesign, filter: PostcardFilterId): PostcardDesign {
  return withFront(design, { photos: design.front.photos.map((slot) => normalizePhotoSlot({ ...slot, filter })) });
}

/** Échange le contenu de deux emplacements (photo, recadrage et filtre). */
export function swapSlots(design: PostcardDesign, a: number, b: number): PostcardDesign {
  if (!validSlot(a) || !validSlot(b) || a === b) return design;
  const photos = [...design.front.photos];
  [photos[a], photos[b]] = [photos[b], photos[a]];
  return withFront(design, { photos });
}

// ---------------------------------------------------------------------------
// Recto : calques (textes et autocollants)
// ---------------------------------------------------------------------------

export function findLayer(design: PostcardDesign, id: string | null | undefined): PostcardLayer | undefined {
  return id ? design.front.layers.find((layer) => layer.id === id) : undefined;
}

/** Identifiant libre pour un nouveau calque : `l1`, `l2`… */
export function nextLayerId(design: PostcardDesign): string {
  const used = new Set(design.front.layers.map((layer) => layer.id));
  let counter = design.front.layers.length + 1;
  while (used.has(`l${counter}`)) counter += 1;
  return `l${counter}`;
}

export function canAddLayer(design: PostcardDesign): boolean {
  return design.front.layers.length < POSTCARD_LIMITS.layers;
}

export interface LayerResult {
  design: PostcardDesign;
  /** Identifiant du calque créé, ou `null` si la carte est pleine. */
  id: string | null;
}

function pushLayer(design: PostcardDesign, layer: PostcardLayer | null): LayerResult {
  if (!layer || !canAddLayer(design)) return { design, id: null };
  return { design: withFront(design, { layers: [...design.front.layers, layer] }), id: layer.id };
}

export function addTextLayer(design: PostcardDesign, patch: Partial<Omit<PostcardTextLayer, 'id' | 'kind'>> = {}): LayerResult {
  const id = nextLayerId(design);
  return pushLayer(design, normalizeLayer({ ...defaultTextLayer(id), ...patch, id, kind: 'text' }, id));
}

export function addStickerLayer(
  design: PostcardDesign,
  patch: Partial<Omit<PostcardStickerLayer, 'id' | 'kind'>> = {},
): LayerResult {
  const id = nextLayerId(design);
  const base = defaultStickerLayer(id);
  // Un dessin arrive dans sa couleur conseillée, sauf si l'appelant en choisit une.
  const art = patch.art ?? base.art;
  const color = patch.color ?? STICKER_META[art]?.defaultColor ?? base.color;
  return pushLayer(design, normalizeLayer({ ...base, ...patch, color, id, kind: 'sticker' }, id));
}

/** Modifie un calque (les valeurs sont ramenées dans leurs bornes). Sans effet si le calque n'existe pas. */
export function updateLayer(
  design: PostcardDesign,
  id: string,
  patch: Partial<Omit<PostcardTextLayer, 'id' | 'kind'>> | Partial<Omit<PostcardStickerLayer, 'id' | 'kind'>>,
): PostcardDesign {
  const index = design.front.layers.findIndex((layer) => layer.id === id);
  if (index < 0) return design;
  const current = design.front.layers[index];
  const next = normalizeLayer({ ...current, ...patch, id, kind: current.kind }, id);
  if (!next) return design;
  const layers = [...design.front.layers];
  layers[index] = next;
  return withFront(design, { layers });
}

export interface LayerTransform {
  /** Déplacement en fraction de la carte. */
  dx?: number;
  dy?: number;
  /** Agrandissement (1 = inchangé). */
  scale?: number;
  /** Rotation ajoutée, en degrés. */
  rotation?: number;
}

function layerSizeBounds(layer: PostcardLayer): { min: number; max: number } {
  return layer.kind === 'text'
    ? { min: POSTCARD_LIMITS.textSizeMin, max: POSTCARD_LIMITS.textSizeMax }
    : { min: POSTCARD_LIMITS.stickerSizeMin, max: POSTCARD_LIMITS.stickerSizeMax };
}

/**
 * Déplace, agrandit et tourne un calque en une fois (gestes à un ou deux doigts).
 * Le centre du calque reste toujours dans la carte ; la taille reste dans ses bornes.
 */
export function transformLayer(design: PostcardDesign, id: string, transform: LayerTransform): PostcardDesign {
  const layer = findLayer(design, id);
  if (!layer) return design;
  const scale = Number.isFinite(transform.scale) && (transform.scale ?? 1) > 0 ? (transform.scale ?? 1) : 1;
  const bounds = layerSizeBounds(layer);
  const size = clampNumber(layer.size * scale, bounds.min, bounds.max, layer.size);
  const patch = {
    x: clampNumber(layer.x + (transform.dx ?? 0), 0, 1, layer.x),
    y: clampNumber(layer.y + (transform.dy ?? 0), 0, 1, layer.y),
    rotation: normalizeRotation(layer.rotation + (transform.rotation ?? 0)),
    size,
    // Un texte agrandi garde ses retours à la ligne : sa zone s'élargit d'autant.
    ...(layer.kind === 'text' && layer.size > 0
      ? { width: clampNumber(layer.width * (size / layer.size), POSTCARD_LIMITS.textWidthMin, POSTCARD_LIMITS.textWidthMax, layer.width) }
      : {}),
  };
  return updateLayer(design, id, patch);
}

export function moveLayer(design: PostcardDesign, id: string, dx: number, dy: number): PostcardDesign {
  return transformLayer(design, id, { dx, dy });
}

export function scaleLayer(design: PostcardDesign, id: string, factor: number): PostcardDesign {
  return transformLayer(design, id, { scale: factor });
}

export function rotateLayer(design: PostcardDesign, id: string, degrees: number): PostcardDesign {
  return transformLayer(design, id, { rotation: degrees });
}

export type LayerOrder = 'forward' | 'backward' | 'front' | 'back';

/** Change l'ordre d'empilement : `forward` monte d'un cran, `front` passe tout devant, etc. */
export function reorderLayer(design: PostcardDesign, id: string, order: LayerOrder): PostcardDesign {
  const layers = design.front.layers;
  const index = layers.findIndex((layer) => layer.id === id);
  if (index < 0) return design;
  const last = layers.length - 1;
  const target =
    order === 'forward' ? Math.min(last, index + 1) : order === 'backward' ? Math.max(0, index - 1) : order === 'front' ? last : 0;
  if (target === index) return design;
  const next = [...layers];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return withFront(design, { layers: next });
}

/** Place du calque dans la pile : `{ index: 0 }` = tout dessous. `null` s'il n'existe pas. */
export function layerPosition(design: PostcardDesign, id: string): { index: number; count: number } | null {
  const index = design.front.layers.findIndex((layer) => layer.id === id);
  return index < 0 ? null : { index, count: design.front.layers.length };
}

/** Copie un calque, légèrement décalée et posée au-dessus. */
export function duplicateLayer(design: PostcardDesign, id: string): LayerResult {
  const source = findLayer(design, id);
  if (!source) return { design, id: null };
  const copyId = nextLayerId(design);
  const copy = normalizeLayer(
    { ...source, id: copyId, x: Math.min(1, source.x + 0.04), y: Math.min(1, source.y + 0.05) },
    copyId,
  );
  return pushLayer(design, copy);
}

export function removeLayer(design: PostcardDesign, id: string): PostcardDesign {
  if (!findLayer(design, id)) return design;
  return withFront(design, { layers: design.front.layers.filter((layer) => layer.id !== id) });
}

// ---------------------------------------------------------------------------
// Verso
// ---------------------------------------------------------------------------

/** Modifie le verso (message, police, encre, formule…). Les valeurs sont ramenées dans leurs bornes. */
export function updateBack(design: PostcardDesign, patch: Partial<PostcardBackDesign>): PostcardDesign {
  return { ...design, back: normalizeBack({ ...design.back, ...patch }) };
}

/**
 * Change le papier du verso. Si l'encre deviendrait illisible (encre foncée sur papier foncé, ou
 * l'inverse), elle prend la couleur conseillée pour ce papier, ainsi que le cachet et la signature.
 */
export function setBackPaper(design: PostcardDesign, paper: PostcardBackPaperId): PostcardDesign {
  const style = BACK_PAPER_STYLES[paper] ?? BACK_PAPER_STYLES.white;
  const unreadable = (ink: string) => (luminanceOf(ink) > 0.6) !== style.dark;
  const fix = (ink: string) => (unreadable(ink) ? style.ink : ink);
  return updateBack(design, {
    paper,
    ink: fix(design.back.ink),
    postmark: { ...design.back.postmark, color: fix(design.back.postmark.color) },
    signature: { ...design.back.signature, color: fix(design.back.signature.color) },
  });
}

export function updateStamp(design: PostcardDesign, patch: Partial<PostcardStamp>): PostcardDesign {
  return updateBack(design, { stamp: { ...design.back.stamp, ...patch } });
}

export function updatePostmark(design: PostcardDesign, patch: Partial<PostcardPostmark>): PostcardDesign {
  return updateBack(design, { postmark: { ...design.back.postmark, ...patch } });
}

export function updateRecipient(design: PostcardDesign, patch: Partial<PostcardRecipient>): PostcardDesign {
  return updateBack(design, { recipient: { ...design.back.recipient, ...patch } });
}

/** Vrai si une adresse (nom ou ligne) a été saisie. */
export function hasRecipient(design: PostcardDesign): boolean {
  const { name, lines } = design.back.recipient;
  return name.trim() !== '' || lines.some((line) => line.trim() !== '');
}

// --- Signature dessinée ------------------------------------------------------

export function canAddStroke(design: PostcardDesign): boolean {
  return design.back.signature.strokes.length < POSTCARD_LIMITS.signatureStrokes;
}

/**
 * Allège un trait dessiné au doigt : on ne garde un point que s'il s'éloigne assez du précédent
 * (`minDistance`, en fraction de la zone), et jamais plus que la limite enregistrable.
 */
export function simplifyStroke(points: readonly number[], minDistance = 0.008): number[] {
  const out: number[] = [];
  const even = points.length - (points.length % 2);
  for (let index = 0; index < even; index += 2) {
    const x = points[index];
    const y = points[index + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const last = out.length - 2;
    const isEnd = index === even - 2;
    if (out.length === 0 || isEnd || Math.hypot(x - out[last], y - out[last + 1]) >= minDistance) out.push(x, y);
  }
  if (out.length <= POSTCARD_LIMITS.strokeValues) return out;
  // Trait très long : on garde un point sur N, et toujours le dernier.
  const step = Math.ceil(out.length / POSTCARD_LIMITS.strokeValues);
  const thinned: number[] = [];
  for (let index = 0; index < out.length; index += 2 * step) thinned.push(out[index], out[index + 1]);
  thinned.splice(Math.max(0, POSTCARD_LIMITS.strokeValues - 2));
  thinned.push(out[out.length - 2], out[out.length - 1]);
  return thinned;
}

/** Ajoute un trait à la signature (ignoré s'il est vide ou si la limite est atteinte). */
export function addSignatureStroke(design: PostcardDesign, points: readonly number[]): PostcardDesign {
  const stroke = simplifyStroke(points);
  if (stroke.length < 2 || !canAddStroke(design)) return design;
  return updateBack(design, { signature: { ...design.back.signature, strokes: [...design.back.signature.strokes, stroke] } });
}

/** Retire le dernier trait dessiné. */
export function undoSignatureStroke(design: PostcardDesign): PostcardDesign {
  const strokes = design.back.signature.strokes;
  if (strokes.length === 0) return design;
  return updateBack(design, { signature: { ...design.back.signature, strokes: strokes.slice(0, -1) } });
}

export function clearSignature(design: PostcardDesign): PostcardDesign {
  if (design.back.signature.strokes.length === 0) return design;
  return updateBack(design, { signature: { ...design.back.signature, strokes: [] } });
}

export function setSignaturePen(design: PostcardDesign, pen: { color?: string; width?: number }): PostcardDesign {
  return updateBack(design, { signature: { ...design.back.signature, ...pen } });
}

/** Chemin SVG (`M … L …`) d'un trait, dans une zone de `width` × `height`. Un point seul devient un petit trait. */
export function strokePath(stroke: readonly number[], width: number, height: number): string {
  if (stroke.length < 2) return '';
  const point = (index: number) => `${Math.round(stroke[index] * width * 100) / 100} ${Math.round(stroke[index + 1] * height * 100) / 100}`;
  if (stroke.length === 2) return `M ${point(0)} l 0.01 0.01`;
  let path = `M ${point(0)}`;
  for (let index = 2; index < stroke.length - 1; index += 2) path += ` L ${point(index)}`;
  return path;
}
