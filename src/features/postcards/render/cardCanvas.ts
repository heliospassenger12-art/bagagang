/**
 * La carte postale dessinée dans un `<canvas>`, pour le site : un navigateur ne sait pas photographier une vue. Mêmes
 * mesures que `PostcardFront` et `PostcardBack`, qui restent la référence : toute nouveauté s'ajoute des deux côtés.
 * Tout se passe sur l'appareil : rien n'est envoyé.
 */
import { Asset } from 'expo-asset';

import { ADDRESS_ROWS, backZones, type ZoneRect } from '@/domain/postcardBack';
import { combinedLayout, postcardRenderFonts, type DrawnPostcard } from '@/domain/postcardDelivery';
import { strokePath } from '@/domain/postcardEdit';
import { POSTCARD_FILTERS, type ColorMatrix } from '@/domain/postcardFilters';
import { layoutGeometry, photoPlacement, type LayoutSlot } from '@/domain/postcardLayouts';
import { BACK_PAPER_STYLES, CARD_MATERIALS, CARD_WHITE, PAPER_STYLES, inkOn, shadeOf, tintOf } from '@/domain/postcardPalette';
import { isPictureSticker } from '@/domain/postcardPictures';
import { circlePath, fiberPath, filmHolesPath, patternLayers, perforatedPath, postmarkWavesPath, roundRectPath, starPath } from '@/domain/postcardShapes';
import {
  cardSize,
  printSize,
  type CardSize,
  type PostcardDesign,
  type PostcardFontId,
  type PostcardPhotoSlot,
  type PostcardStickerLayer,
  type PostcardTextLayer,
} from '@/domain/postcards';
import { STICKER_META, stickerTextFont } from '@/domain/postcardStickers';
import { t } from '@/i18n';
import { layColumn, layText, writeText, type LaidText, type Writing } from '@/services/canvasText';
import { loadImage } from '@/services/canvasTools';
import { localUri } from '@/services/files';
import { STICKER_PICTURES } from '@/ui/stickers';

import { artColor } from './ArtSvg';
import { STAMP_ART, STAMP_BOX, STICKER_ART, type ArtShape } from './artShapes';
import { patternBox } from './CardBackground';
import { fitSingleLine, postcardFontStyle, POSTCARD_FONTS, writingSize } from './fonts';
import { frameMetrics } from './PhotoSlotView';
import { stickerSize } from './StickerLayerView';
import { TEXT_OUTLINE } from './TextLayerView';

type Pen = CanvasRenderingContext2D;

/** Pixels par point : les traits fins gardent l'épaisseur qu'ils ont sur un iPhone. */
const DENSITY = 3;
const FACE_QUALITY = 0.92;
const BOTH_QUALITY = 0.85;
export const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

/** Dessine dans une boîte posée en (`x`, `y`), tournée autour de son centre. */
function inBox(pen: Pen, box: { x: number; y: number; w: number; h: number; rotation?: number }, draw: () => void): void {
  pen.save();
  pen.translate(box.x + box.w / 2, box.y + box.h / 2);
  pen.rotate(((box.rotation ?? 0) * Math.PI) / 180);
  pen.translate(-box.w / 2, -box.h / 2);
  draw();
  pen.restore();
}

/** Une ombre de canvas ignore l'échelle et la rotation en cours : on les lui applique. */
function castShadow(pen: Pen, down: number, blur: number, color: string): void {
  const { a, b, c, d } = pen.getTransform();
  pen.shadowColor = color;
  pen.shadowOffsetX = c * down;
  pen.shadowOffsetY = d * down;
  pen.shadowBlur = blur * Math.hypot(a, b);
}

function stopShadow(pen: Pen): void {
  pen.shadowColor = 'transparent';
}

function fillShape(pen: Pen, path: string, color: string): void {
  pen.fillStyle = color;
  pen.fill(new Path2D(path));
}

function strokeShape(pen: Pen, path: string, color: string, width: number, round = true): void {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = round ? 'round' : 'butt';
  pen.lineJoin = round ? 'round' : 'miter';
  pen.stroke(new Path2D(path));
}

/** Bordure à l'intérieur d'une boîte, comme en CSS. */
function border(pen: Pen, x: number, y: number, w: number, h: number, radius: number, width: number, color: string): void {
  strokeShape(pen, roundRectPath(x + width / 2, y + width / 2, w - width, h - width, Math.max(0, radius - width / 2)), color, width, false);
}

function clipTo(pen: Pen, path: string): void {
  pen.clip(new Path2D(path));
}

export function newSheet(width: number, height: number): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = Math.max(1, Math.round(width));
  sheet.height = Math.max(1, Math.round(height));
  return sheet;
}

export function penOf(sheet: HTMLCanvasElement): Pen {
  const pen = sheet.getContext('2d');
  if (!pen) throw new Error('canvas indisponible');
  pen.imageSmoothingQuality = 'high';
  return pen;
}

/** Un dessin à demi transparent dans son ensemble : ses traits qui se croisent ne se renforcent pas. */
function faded(pen: Pen, width: number, height: number, opacity: number, draw: (inner: Pen) => void): void {
  const { a, b } = pen.getTransform();
  const zoom = Math.hypot(a, b);
  const sheet = newSheet(Math.ceil(width * zoom), Math.ceil(height * zoom));
  const inner = penOf(sheet);
  inner.scale(zoom, zoom);
  draw(inner);
  pen.globalAlpha = opacity;
  pen.drawImage(sheet, 0, 0, sheet.width / zoom, sheet.height / zoom);
  pen.globalAlpha = 1;
  sheet.width = 0;
}

function writingOf(font: PostcardFontId, size: number, extra: Pick<Writing, 'align' | 'spacing'> = {}): Writing {
  const style = postcardFontStyle(font, size, true);
  return { family: style.fontFamily ?? SYSTEM_FONT, weight: String(style.fontWeight), size, lineHeight: style.lineHeight ?? size, ...extra };
}

/** Une ligne de texte, au milieu de la hauteur `h`, dans la largeur `w`. */
function writeMiddle(pen: Pen, text: string, writing: Writing, color: string, x: number, y: number, w: number, h: number): void {
  const laid = layColumn(text, { align: 'center', ...writing }, w, 1);
  writeText(pen, laid, writing, color, x, y + (h - laid.height) / 2);
}

/** Un émoji au milieu de sa place : son dessin peut dépasser un peu, comme à l'écran. */
function writeEmoji(pen: Pen, emoji: string, size: number, lineHeight: number, box: ZoneRect): void {
  const writing: Writing = { ...writingOf('system', size), weight: '400', lineHeight };
  const laid = layText(emoji, writing);
  writeText(pen, laid, writing, CARD_WHITE, box.x + (box.w - laid.width) / 2, box.y + (box.h - laid.height) / 2);
}

function drawShapes(pen: Pen, shapes: readonly ArtShape[], color: string): void {
  for (const shape of shapes) {
    pen.globalAlpha = shape.opacity ?? 1;
    if (shape.fill) fillShape(pen, shape.d, artColor(shape.fill, color));
    if (shape.stroke) {
      pen.setLineDash(shape.dash ?? []);
      strokeShape(pen, shape.d, artColor(shape.stroke, color), shape.width ?? 1);
      pen.setLineDash([]);
    }
  }
  pen.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

/** Les filtres d'un navigateur se calculent en lumière réelle : même résultat que l'aperçu à l'écran. */
const TO_LIGHT = Float32Array.from({ length: 256 }, (_, index) => {
  const value = index / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});
const FROM_LIGHT = Uint8ClampedArray.from({ length: 4097 }, (_, index) => {
  const value = index / 4096;
  return Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055));
});

function recolor(pixels: Uint8ClampedArray, matrix: ColorMatrix): void {
  const shown = (row: number, red: number, green: number, blue: number) => {
    const at = row * 5;
    const value = matrix[at] * red + matrix[at + 1] * green + matrix[at + 2] * blue + matrix[at + 3] + matrix[at + 4];
    return FROM_LIGHT[value <= 0 ? 0 : value >= 1 ? 4096 : Math.round(value * 4096)];
  };
  for (let index = 0; index < pixels.length; index += 4) {
    const red = TO_LIGHT[pixels[index]];
    const green = TO_LIGHT[pixels[index + 1]];
    const blue = TO_LIGHT[pixels[index + 2]];
    pixels[index] = shown(0, red, green, blue);
    pixels[index + 1] = shown(1, red, green, blue);
    pixels[index + 2] = shown(2, red, green, blue);
  }
}

/** La photo d'un emplacement, recadrée et filtrée, dans la zone (0, 0, `width`, `height`). */
async function drawPhoto(pen: Pen, slot: PostcardPhotoSlot, width: number, height: number): Promise<void> {
  const uri = slot.photo ? await localUri(slot.photo.file) : null;
  const image = uri ? await loadImage(uri).catch(() => null) : null;
  if (!image || !slot.photo) return;
  const known = slot.photo.width > 0 && slot.photo.height > 0;
  const placed = photoPlacement(width, height, known ? slot.photo : { width: image.naturalWidth, height: image.naturalHeight }, known ? slot : { zoom: 1, offsetX: 0, offsetY: 0 });
  const { a, b } = pen.getTransform();
  const zoom = Math.hypot(a, b);
  const sheet = newSheet(width * zoom, height * zoom);
  const inner = penOf(sheet);
  inner.scale(sheet.width / width, sheet.height / height);
  inner.drawImage(image, placed.left, placed.top, placed.width, placed.height);
  if (slot.filter !== 'none') {
    const pixels = inner.getImageData(0, 0, sheet.width, sheet.height);
    recolor(pixels.data, (POSTCARD_FILTERS[slot.filter] ?? POSTCARD_FILTERS.none).matrix);
    inner.putImageData(pixels, 0, 0);
  }
  pen.drawImage(sheet, 0, 0, width, height);
  sheet.width = 0;
}

async function drawSlot(pen: Pen, design: PostcardDesign, card: CardSize, geometry: LayoutSlot, index: number): Promise<void> {
  const { frame, frameColor, photos } = design.front;
  const { unit } = card;
  const width = geometry.w * card.width;
  const height = geometry.h * card.height;
  const circle = geometry.shape === 'circle';
  const metrics = frameMetrics(frame, frameColor, unit, circle);
  const photoWidth = Math.max(1, width - metrics.side * 2);
  const photoHeight = Math.max(1, height - metrics.top - metrics.bottom);
  const outerRadius = circle ? Math.min(width, height) / 2 : metrics.radius;
  const photoRadius = circle ? Math.min(photoWidth, photoHeight) / 2 : metrics.radius;

  pen.save();
  pen.translate(geometry.x * card.width + width / 2, geometry.y * card.height + height / 2);
  pen.rotate((geometry.rotation * Math.PI) / 180);
  pen.translate(-width / 2, -height / 2);
  if (metrics.shadow) castShadow(pen, unit * 0.012, unit * 0.04, CARD_MATERIALS.shadow);
  if (metrics.mat || metrics.shadow) fillShape(pen, roundRectPath(0, 0, width, height, outerRadius), metrics.mat ?? CARD_WHITE);
  stopShadow(pen);
  if (frame === 'stamp' && !circle) fillShape(pen, perforatedPath(width, height, unit * 0.011), frameColor);
  if (frame === 'double') {
    const line = Math.max(0.5, unit * 0.006);
    const inset = unit * 0.014;
    border(pen, 0, 0, width, height, outerRadius, line, frameColor);
    border(pen, inset, inset, width - inset * 2, height - inset * 2, circle ? outerRadius : 0, line, frameColor);
  }

  pen.save();
  pen.translate(metrics.side, metrics.top);
  clipTo(pen, roundRectPath(0, 0, photoWidth, photoHeight, photoRadius));
  pen.fillStyle = CARD_MATERIALS.emptySlots[index % CARD_MATERIALS.emptySlots.length] ?? CARD_WHITE;
  pen.fillRect(0, 0, photoWidth, photoHeight);
  const content = photos[index];
  if (content) await drawPhoto(pen, content, photoWidth, photoHeight);
  pen.restore();

  if (frame === 'tape') {
    const [w, h] = [unit * 0.13, unit * 0.042];
    for (const side of [-1, 1]) {
      const x = side < 0 ? -unit * 0.035 : width + unit * 0.035 - w;
      inBox(pen, { x, y: -unit * 0.012, w, h, rotation: side * 38 }, () => {
        pen.globalAlpha = 0.86;
        pen.fillStyle = frameColor;
        pen.fillRect(0, 0, w, h);
      });
    }
  }
  pen.restore();
}

// ---------------------------------------------------------------------------
// Recto
// ---------------------------------------------------------------------------

function drawBackground(pen: Pen, design: PostcardDesign, card: CardSize): void {
  const { background } = design.front;
  const { vw, vh } = patternBox(design.orientation);
  const cover = (color: string) => {
    pen.fillStyle = color;
    pen.fillRect(0, 0, card.width, card.height);
  };
  const scaled = (draw: () => void) => {
    pen.save();
    pen.scale(card.width / vw, card.height / vh);
    draw();
    pen.restore();
  };
  if (background.kind === 'color') {
    cover(background.color);
  } else if (background.kind === 'gradient') {
    // L'angle donné vaut pour un carré : la carte est plus longue, il s'ouvre avec elle (comme à l'écran).
    const given = (background.angle * Math.PI) / 180;
    const angle = Math.PI / 2 + Math.atan2(-Math.cos(given) * card.height, Math.sin(given) * card.width);
    const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
    const reach = (Math.abs(card.width * dx) + Math.abs(card.height * dy)) / 2;
    const [cx, cy] = [card.width / 2, card.height / 2];
    const light = pen.createLinearGradient(cx - dx * reach, cy - dy * reach, cx + dx * reach, cy + dy * reach);
    light.addColorStop(0, background.from);
    light.addColorStop(1, background.to);
    pen.fillStyle = light;
    pen.fillRect(0, 0, card.width, card.height);
  } else if (background.kind === 'paper') {
    const style = PAPER_STYLES[background.paper] ?? PAPER_STYLES.cream;
    cover(style.base);
    pen.globalAlpha = 0.75;
    scaled(() => strokeShape(pen, fiberPath(vw, vh), style.fiber, 0.5));
    pen.globalAlpha = 1;
  } else {
    const shades = { main: background.color, light: tintOf(background.color, 0.5), dark: shadeOf(background.color, 0.3) };
    cover(background.ground);
    scaled(() => {
      for (const layer of patternLayers(background.pattern, vw, vh)) {
        pen.globalAlpha = layer.opacity ?? 1;
        if (layer.mode === 'fill') fillShape(pen, layer.d, shades[layer.shade]);
        else strokeShape(pen, layer.d, shades[layer.shade], layer.width ?? 1);
      }
      pen.globalAlpha = 1;
    });
  }
}

function drawTextLayer(pen: Pen, layer: PostcardTextLayer, card: CardSize): void {
  const size = layer.size * card.unit;
  const writing = writingOf(layer.font, size, { align: layer.align, spacing: layer.spacing * size });
  const content = layer.uppercase ? layer.text.toUpperCase() : layer.text;
  const line = layer.plate === 'label' ? Math.max(0.5, size * 0.02) : 0;
  const sides = { none: [0, 0], pill: [0.55, 0.16], label: [0.42, 0.14], ribbon: [0.85, 0.16] }[layer.plate];
  const [padX, padY] = [(sides[0] ?? 0) * size + line, (sides[1] ?? 0) * size + line];
  const room = layer.width * card.width;
  const laid = layText(content, writing, Math.max(1, room - padX * 2));
  const [w, h] = [laid.width + padX * 2, laid.height + padY * 2];
  const slide = layer.align === 'center' ? (room - w) / 2 : layer.align === 'right' ? room - w : 0;

  inBox(pen, { x: layer.x * card.width - room / 2, y: layer.y * card.height - h / 2, w: room, h, rotation: layer.rotation }, () => {
    pen.translate(slide, 0);
    if (layer.plate === 'pill') fillShape(pen, roundRectPath(0, 0, w, h, size * 2), layer.plateColor);
    if (layer.plate === 'ribbon') fillShape(pen, `M0 0 H${w} L${w * 0.95} ${h / 2} L${w} ${h} H0 L${w * 0.05} ${h / 2} Z`, layer.plateColor);
    if (layer.plate === 'label') {
      castShadow(pen, size * 0.05, size * 0.12, CARD_MATERIALS.shadow);
      fillShape(pen, roundRectPath(0, 0, w, h, size * 0.12), layer.plateColor);
      stopShadow(pen);
      border(pen, 0, 0, w, h, size * 0.12, line, shadeOf(layer.plateColor, 0.14));
    }
    if (layer.effect === 'outline') {
      const thickness = Math.max(0.6, size * 0.055);
      for (const [dx, dy] of TEXT_OUTLINE) writeText(pen, laid, writing, layer.effectColor, padX + dx * thickness, padY + dy * thickness);
    }
    if (layer.effect === 'shadow') {
      // Toutes les ombres d'abord : celle d'une lettre ne doit pas salir la précédente.
      castShadow(pen, size * 0.045, size * 0.09, layer.effectColor);
      writeText(pen, laid, writing, layer.color, padX, padY);
      stopShadow(pen);
    }
    writeText(pen, laid, writing, layer.color, padX, padY);
  });
}

function drawStickerArt(pen: Pen, layer: PostcardStickerLayer, width: number, height: number): void {
  const spec = STICKER_ART[layer.art as keyof typeof STICKER_ART] ?? STICKER_ART.heart;
  pen.save();
  clipTo(pen, roundRectPath(0, 0, width, height, 0));
  pen.scale(width / spec.box[0], width / spec.box[0]);
  if (spec.halo) {
    // Les mêmes formes en blanc, épaissies : le liseré d'un vrai autocollant.
    for (const shape of spec.shapes) {
      if (shape.fill) fillShape(pen, shape.d, CARD_WHITE);
      strokeShape(pen, shape.d, CARD_WHITE, (shape.stroke ? (shape.width ?? 1) : 0) + 7);
    }
  }
  drawShapes(pen, spec.shapes, layer.color);
  pen.restore();

  const meta = STICKER_META[layer.art] ?? STICKER_META.heart;
  const box = meta.textBox;
  const text = layer.text.trim();
  const subtext = meta.hasSubtext ? layer.subtext.trim() : '';
  if (!box || (text === '' && subtext === '')) return;
  const seal = layer.art === 'seal';
  const ink = seal ? layer.color : inkOn(layer.color);
  const font = stickerTextFont(layer.art);
  const [boxWidth, boxHeight] = [box.w * width, box.h * height];
  const shown = seal ? text.toUpperCase() : text;
  const lines: LaidText[] = [];
  const styles: Writing[] = [];
  const add = (value: string, writing: Writing) => {
    styles.push(writing);
    lines.push(layColumn(value, writing, boxWidth, 1));
  };
  if (shown !== '') {
    const size = fitSingleLine(shown, font, boxWidth, subtext !== '' ? boxHeight * 0.6 : boxHeight, seal ? 0.06 : 0);
    add(shown, writingOf(font, size, { align: 'center', spacing: seal ? size * 0.06 : 0 }));
  }
  if (subtext !== '') add(subtext, writingOf('elite', fitSingleLine(subtext, 'elite', boxWidth * 0.86, boxHeight * 0.3), { align: 'center' }));
  let y = box.y * height + (boxHeight - lines.reduce((sum, line) => sum + line.height, 0)) / 2;
  lines.forEach((line, index) => {
    writeText(pen, line, styles[index] as Writing, ink, box.x * width, y);
    y += line.height;
  });
}

async function drawSticker(pen: Pen, layer: PostcardStickerLayer, card: CardSize): Promise<void> {
  const { width, height } = stickerSize(layer, card);
  const picture = layer.mode === 'art' && isPictureSticker(layer.art) ? await loadImage(Asset.fromModule(STICKER_PICTURES[layer.art] as number).uri).catch(() => null) : null;
  inBox(pen, { x: layer.x * card.width - width / 2, y: layer.y * card.height - height / 2, w: width, h: height, rotation: layer.rotation }, () => {
    if (picture) pen.drawImage(picture, 0, 0, width, height);
    else if (layer.mode === 'emoji') {
      const size = width * 0.82;
      writeEmoji(pen, layer.emoji, size, size * 1.18, { x: 0, y: 0, w: width, h: height });
    } else if (layer.art === 'seal') faded(pen, width, height, 0.92, (inner) => drawStickerArt(inner, layer, width, height));
    else if (!isPictureSticker(layer.art)) drawStickerArt(pen, layer, width, height);
  });
}

async function drawFront(pen: Pen, design: PostcardDesign, card: CardSize): Promise<void> {
  pen.fillStyle = CARD_WHITE;
  pen.fillRect(0, 0, card.width, card.height);
  drawBackground(pen, design, card);
  const { slots, band } = layoutGeometry(design.front.layout, design.orientation);
  if (band) {
    const [w, h] = [band.w * card.width, band.h * card.height];
    const holes = card.unit * 0.085;
    inBox(pen, { x: band.x * card.width, y: band.y * card.height, w, h }, () => {
      pen.fillStyle = CARD_MATERIALS.film;
      pen.fillRect(0, 0, w, h);
      const flat = band.direction === 'horizontal';
      const row = filmHolesPath(flat ? w : h, holes, flat);
      fillShape(pen, row, CARD_MATERIALS.filmHole);
      pen.translate(flat ? 0 : w - holes, flat ? h - holes : 0);
      fillShape(pen, row, CARD_MATERIALS.filmHole);
    });
  }
  for (const [index, slot] of slots.entries()) await drawSlot(pen, design, card, slot, index);
  for (const layer of design.front.layers) {
    if (layer.kind === 'text') drawTextLayer(pen, layer, card);
    else await drawSticker(pen, layer, card);
  }
}

// ---------------------------------------------------------------------------
// Verso
// ---------------------------------------------------------------------------

async function drawStamp(pen: Pen, design: PostcardDesign, width: number, lineColor: string): Promise<void> {
  const { stamp } = design.back;
  const scale = width / STAMP_BOX.width;
  const height = STAMP_BOX.height * scale;
  if (stamp.mode === 'none') {
    const line = Math.max(0.5, scale * 1.2);
    pen.setLineDash([line * 3, line * 3]);
    border(pen, 0, 0, width, height, scale * 3, line, lineColor);
    pen.setLineDash([]);
    return;
  }
  const { picture } = STAMP_BOX;
  const dark = shadeOf(stamp.color, 0.3);
  const slot = stamp.mode === 'photo' ? (design.front.photos[stamp.photoSlot] ?? null) : null;
  pen.scale(scale, scale);
  const outline = perforatedPath(STAMP_BOX.width, STAMP_BOX.height, 3);
  pen.save();
  clipTo(pen, roundRectPath(0, 0, STAMP_BOX.width, STAMP_BOX.height, 0));
  fillShape(pen, outline, CARD_WHITE);
  strokeShape(pen, outline, tintOf(dark, 0.6), 0.5, false);
  fillShape(pen, roundRectPath(picture.x, picture.y, picture.w, picture.h, 2), tintOf(stamp.color, 0.78));
  if (stamp.mode === 'art' || (stamp.mode === 'photo' && !slot?.photo)) drawShapes(pen, STAMP_ART[stamp.art] ?? STAMP_ART.lighthouse, stamp.color);
  pen.restore();
  if (slot?.photo) {
    pen.save();
    pen.translate(picture.x, picture.y);
    clipTo(pen, roundRectPath(0, 0, picture.w, picture.h, 2));
    await drawPhoto(pen, slot, picture.w, picture.h);
    pen.restore();
  }
  if (stamp.mode === 'emoji') {
    writeEmoji(pen, stamp.emoji, 46, 58, picture);
  }
  border(pen, picture.x, picture.y, picture.w, picture.h, 2, Math.max(0.5 / scale, 0.9), stamp.color);

  const value = stamp.value.trim();
  if (value !== '') {
    const writing = writingOf('bebas', fitSingleLine(value, 'bebas', 44, 12));
    const wide = layText(value, writing, STAMP_BOX.width).width;
    const x = picture.x + picture.w - 3 - wide - 6;
    fillShape(pen, roundRectPath(x, picture.y + 3, wide + 6, 13, 2), CARD_WHITE);
    writeMiddle(pen, value, writing, dark, x + 3, picture.y + 3, wide, 13);
  }
  const label = stamp.label.trim().toUpperCase();
  if (label !== '') {
    const size = fitSingleLine(label, 'bebas', 78, 17, 0.08);
    writeMiddle(pen, label, writingOf('bebas', size, { spacing: size * 0.08 }), dark, 11, 97, 78, 19);
  }
}

function drawPostmark(pen: Pen, design: PostcardDesign, width: number, height: number): void {
  const { color, place: rawPlace, date: rawDate } = design.back.postmark;
  const radius = height / 2;
  const stroke = Math.max(0.6, height * 0.022);
  const wavesLeft = height * 0.96;
  const wavesHeight = height * 0.56;
  faded(pen, width, height, 0.78, (inner) => {
    strokeShape(inner, circlePath(radius, radius, radius - stroke), color, stroke, false);
    strokeShape(inner, circlePath(radius, radius, radius * 0.8), color, stroke * 0.5, false);
    fillShape(inner, starPath(radius, radius * 1.58, radius * 0.11, radius * 0.045), color);
    if (width > wavesLeft) {
      inner.save();
      inner.translate(wavesLeft, (height - wavesHeight) / 2);
      strokeShape(inner, postmarkWavesPath(width - wavesLeft, wavesHeight), color, stroke * 0.8);
      inner.restore();
    }
    const place = rawPlace.trim().toUpperCase();
    const date = rawDate.trim();
    const room = radius * 1.36;
    const lines: { text: string; writing: Writing }[] = [];
    if (place !== '') {
      const size = fitSingleLine(place, 'bebas', room, radius * 0.34, 0.06);
      lines.push({ text: place, writing: writingOf('bebas', size, { spacing: size * 0.06 }) });
    }
    if (date !== '') lines.push({ text: date, writing: writingOf('elite', fitSingleLine(date, 'elite', room * 1.08, radius * 0.4)) });
    let y = (height - radius * 0.2 - lines.reduce((sum, { writing }) => sum + writing.lineHeight, 0)) / 2;
    for (const { text, writing } of lines) {
      writeMiddle(inner, text, writing, color, 0, y, height, writing.lineHeight);
      y += writing.lineHeight;
    }
  });
}

async function drawBack(pen: Pen, design: PostcardDesign, card: CardSize): Promise<void> {
  const { back, orientation } = design;
  const paper = BACK_PAPER_STYLES[back.paper] ?? BACK_PAPER_STYLES.white;
  const zones = backZones(orientation);
  const { vw, vh } = patternBox(orientation);
  const hairline = Math.max(0.5, card.unit * 0.004);
  const place = (zone: ZoneRect) => ({ x: zone.x * card.width, y: zone.y * card.height, w: zone.w * card.width, h: zone.h * card.height });

  pen.fillStyle = paper.base;
  pen.fillRect(0, 0, card.width, card.height);
  pen.save();
  pen.scale(card.width / vw, card.height / vh);
  if (paper.fiber) {
    pen.globalAlpha = 0.7;
    strokeShape(pen, fiberPath(vw, vh, 7), paper.fiber, 0.5);
    pen.globalAlpha = 1;
  }
  if (paper.rule === 'grid') {
    let grid = '';
    for (let x = 9; x < vw; x += 9) grid += `M ${x} 0 V ${vh} `;
    for (let y = 9; y < vh; y += 9) grid += `M 0 ${y} H ${vw} `;
    strokeShape(pen, grid, paper.ruleColor, 0.5, false);
  }
  pen.restore();

  const { divider } = zones;
  pen.fillStyle = paper.line;
  pen.fillRect(
    divider.x1 * card.width,
    divider.y1 * card.height,
    Math.max(hairline, (divider.x2 - divider.x1) * card.width),
    Math.max(hairline, (divider.y2 - divider.y1) * card.height),
  );

  // --- Message, formule de fin et signature en texte ---
  const messageSize = writingSize(design) * card.unit;
  const message = writingOf(back.font, messageSize, { align: back.align });
  const ending = { ...message, align: back.align === 'center' ? ('center' as const) : ('right' as const) };
  const signature = { ...writingOf(back.font, messageSize * 1.18), align: ending.align };
  const closing = back.closing.trim();
  const signatureText = back.signatureText.trim();
  const area = place(zones.message);
  const reserved = (closing ? message.lineHeight : 0) + (signatureText ? signature.lineHeight : 0);
  const most = Math.max(1, Math.floor((area.h - reserved) / message.lineHeight));
  inBox(pen, area, () => {
    clipTo(pen, roundRectPath(0, 0, area.w, area.h, 0));
    if (paper.rule === 'lines') {
      let rules = '';
      for (let y = message.lineHeight; y < area.h + 0.5; y += message.lineHeight) rules += `M 0 ${y.toFixed(2)} H ${area.w.toFixed(2)} `;
      strokeShape(pen, rules, paper.ruleColor, Math.max(0.5, card.unit * 0.005), false);
    }
    let y = 0;
    const write = (text: string, writing: Writing, lines: number) => {
      const laid = layColumn(text, writing, area.w, lines);
      writeText(pen, laid, writing, back.ink, 0, y);
      y += laid.height;
    };
    if (back.message.trim() !== '') write(back.message, message, most);
    if (closing !== '') write(closing, ending, 1);
    if (signatureText !== '') write(signatureText, signature, 1);
  });

  // --- Signature au doigt ---
  const sign = place(zones.signature);
  inBox(pen, sign, () => {
    clipTo(pen, roundRectPath(0, 0, sign.w, sign.h, 0));
    for (const stroke of back.signature.strokes) {
      strokeShape(pen, strokePath(stroke, sign.w, sign.h), back.signature.color, Math.max(0.6, back.signature.width * card.unit));
    }
  });

  // --- Adresse ---
  const address = place(zones.address);
  const rowHeight = address.h / ADDRESS_ROWS;
  const rows = [back.recipient.name, ...back.recipient.lines];
  for (let row = 0; row < ADDRESS_ROWS; row += 1) {
    const bottom = address.y + rowHeight * (row + 1);
    pen.fillStyle = paper.line;
    pen.fillRect(address.x, bottom - hairline, address.w, hairline);
    const value = (rows[row] ?? '').trim();
    if (value === '') continue;
    const size = Math.min(back.size * card.unit * 0.95, rowHeight * 0.62, fitSingleLine(value, back.font, address.w * 0.98, rowHeight));
    const writing = writingOf(back.font, size);
    writeText(pen, layColumn(value, writing, address.w, 1), writing, back.ink, address.x, bottom - hairline - writing.lineHeight);
  }

  // --- « PAR AVION », timbre, cachet ---
  if (back.airmail) {
    const tag = place(zones.airmail);
    inBox(pen, tag, () => {
      clipTo(pen, roundRectPath(0, 0, tag.w, tag.h, tag.h * 0.14));
      pen.fillStyle = CARD_MATERIALS.airmail;
      pen.fillRect(0, 0, tag.w, tag.h);
      pen.fillStyle = CARD_MATERIALS.airmailAccent;
      pen.fillRect(0, 0, tag.w, tag.h * 0.1);
      pen.fillRect(0, tag.h * 0.9, tag.w, tag.h * 0.1);
      const text = t('postcards.render.airmail');
      const size = fitSingleLine(text, 'bebas', tag.w * 0.84, tag.h * 0.74, 0.1);
      writeMiddle(pen, text, writingOf('bebas', size, { spacing: size * 0.1 }), CARD_WHITE, 0, 0, tag.w, tag.h);
    });
  }
  const stampZone = place(zones.stamp);
  pen.save();
  pen.translate(stampZone.x, stampZone.y);
  await drawStamp(pen, design, stampZone.w, paper.line);
  pen.restore();
  if (back.postmark.enabled) {
    const mark = place(zones.postmark);
    inBox(pen, { ...mark, rotation: -7 }, () => drawPostmark(pen, design, mark.w, mark.h));
  }
}

// ---------------------------------------------------------------------------
// Images finales
// ---------------------------------------------------------------------------

export async function photograph(sheet: HTMLCanvasElement, quality: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('image non fabriquée');
  return blob;
}

export function dropCard(drawn: DrawnPostcard): void {
  for (const uri of Object.values(drawn)) URL.revokeObjectURL(uri);
}

/** Dessine les deux faces à la taille d'impression (A6 à 300 points par pouce) et leur réunion ; à libérer avec `dropCard`. `null` : impossible ici. */
export async function drawCard(design: PostcardDesign): Promise<DrawnPostcard | null> {
  const pixels = printSize(design.orientation);
  const card = cardSize(design.orientation, pixels.width / DENSITY);
  const layout = combinedLayout(design.orientation);
  const sheets = [newSheet(pixels.width, pixels.height), newSheet(pixels.width, pixels.height), newSheet(layout.width, layout.height)];
  const [front, back, both] = sheets as [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  try {
    await Promise.all(postcardRenderFonts(design).map((font) => document.fonts.load(`40px ${POSTCARD_FONTS[font].family}`)));
    const [frontPen, backPen, bothPen] = [penOf(front), penOf(back), penOf(both)];
    for (const pen of [frontPen, backPen]) pen.scale(pixels.width / card.width, pixels.height / card.height);
    await drawFront(frontPen, design, card);
    await drawBack(backPen, design, card);
    bothPen.fillStyle = CARD_WHITE;
    bothPen.fillRect(0, 0, both.width, both.height);
    const { gap } = layout;
    bothPen.drawImage(front, gap, gap);
    if (layout.direction === 'row') bothPen.drawImage(back, gap * 2 + pixels.width, gap);
    else bothPen.drawImage(back, gap, gap * 2 + pixels.height);
    const pictures = [await photograph(front, FACE_QUALITY), await photograph(back, FACE_QUALITY), await photograph(both, BOTH_QUALITY)];
    const [recto, verso, reunis] = pictures.map((picture) => URL.createObjectURL(picture)) as [string, string, string];
    return { front: recto, back: verso, both: reunis };
  } catch (error) {
    console.warn('[carte] image impossible', error instanceof Error ? error.message : '');
    return null;
  } finally {
    for (const sheet of sheets) sheet.width = 0;
  }
}
