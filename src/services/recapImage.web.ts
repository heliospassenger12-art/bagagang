/**
 * Image du « Résumé du voyage », dessinée dans le navigateur (un `<canvas>`), avec les mêmes éléments que la
 * carte à l'écran (`RecapScreen`, `RecapMap`). Tout se passe sur l'appareil : rien n'est envoyé.
 */
import { RECAP_BORDER, RECAP_CREDIT, type RecapEarth, type RecapPicture } from '@/domain/recap';
import { globeColors } from '@/ui/globeColors';
import { lightTheme } from '@/ui/theme';

export const drawsRecap = true;

/** Largeur de l'image finale, en pixels (4:5, la taille d'une publication). */
const OUTPUT_WIDTH = 1080;
const FONT = '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('recap/background'));
    image.src = url;
  });
}

/** Coupe le texte en lignes ; la dernière finit par « … » s'il en reste. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const fit = (line: string) => {
    if (ctx.measureText(line).width <= width) return line;
    let cut = line;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  };
  const lines: string[] = [];
  let line = '';
  const words = text.split(' ');
  for (let index = 0; index < words.length; index += 1) {
    const next = line ? `${line} ${words[index]}` : (words[index] as string);
    if (line && ctx.measureText(next).width > width) {
      if (lines.length === maxLines - 1) return [...lines, fit([line, ...words.slice(index)].join(' '))];
      lines.push(fit(line));
      line = words[index] as string;
    } else line = next;
  }
  return [...lines, fit(line)];
}

function drawStops(ctx: CanvasRenderingContext2D, stops: readonly { x: number; y: number }[]): void {
  stops.forEach((stop, index) => {
    const last = index === stops.length - 1;
    ctx.beginPath();
    ctx.arc(stop.x, stop.y, last ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = last ? globeColors.pins.city : globeColors.route;
    ctx.fill();
    ctx.strokeStyle = globeColors.pinBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

/** L'image de la Terre en 3D, ses étapes et sa mention. */
function drawEarth(ctx: CanvasRenderingContext2D, image: HTMLImageElement, earth: RecapEarth, width: number, height: number): void {
  ctx.drawImage(image, 0, 0, width, height);
  drawStops(ctx, earth.stops);
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = globeColors.routeCasing;
  ctx.fillRect(0, height - RECAP_CREDIT.height, width, RECAP_CREDIT.height);
  ctx.fillStyle = globeColors.route;
  ctx.font = `400 ${RECAP_CREDIT.size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(earth.credit, width / 2, height - RECAP_CREDIT.height / 2);
  ctx.globalAlpha = 1;
}

function drawMap(ctx: CanvasRenderingContext2D, map: NonNullable<RecapPicture['map']>, earth: HTMLImageElement | null, x: number, y: number): void {
  const border = RECAP_BORDER;
  const { width, height } = map;
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate((3 * Math.PI) / 180);
  ctx.translate(-width / 2, -height / 2);
  ctx.fillStyle = globeColors.routeCasing;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 14);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(border, border, width - 2 * border, height - 2 * border, 10);
  ctx.clip();
  ctx.translate(border, border);
  if (earth && map.earth) {
    drawEarth(ctx, earth, map.earth, width - 2 * border, height - 2 * border);
    ctx.restore();
    return;
  }
  ctx.fillStyle = globeColors.oceanLight;
  ctx.fillRect(0, 0, width, height);
  map.lands.forEach((d, index) => {
    if (d === '') return;
    ctx.fillStyle = globeColors.land[index] ?? globeColors.land[0];
    ctx.fill(new Path2D(d), 'evenodd');
  });
  const stroke = (d: string, color: string, lineWidth: number, alpha = 1, dash: number[] = []) => {
    if (d === '') return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    ctx.stroke(new Path2D(d));
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  };
  stroke(map.border, globeColors.border, 1);
  stroke(map.coast, globeColors.coast, 0.8, 0.55);
  stroke(map.route, globeColors.routeCasing, 5);
  stroke(map.route, globeColors.route, 2, 1, [1, 5]);
  drawStops(ctx, map.stops);
  ctx.restore();
}

/** Dessine l'image et renvoie son adresse `blob:` (à libérer avec `URL.revokeObjectURL`), ou `null`. */
export async function drawRecap(picture: RecapPicture): Promise<string | null> {
  try {
    const background = await loadImage(picture.background);
    const earth = picture.map?.earth ? await loadImage(picture.map.earth.uri).catch(() => null) : null;
    const { width, height } = picture;
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_WIDTH;
    canvas.height = Math.round((OUTPUT_WIDTH * height) / width);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(OUTPUT_WIDTH / width, OUTPUT_WIDTH / width);
    const { colors } = lightTheme;

    // Fond : l'image couvre tout, sans être déformée.
    const zoom = Math.max(width / background.naturalWidth, height / background.naturalHeight);
    const w = background.naturalWidth * zoom;
    const h = background.naturalHeight * zoom;
    ctx.drawImage(background, (width - w) / 2, (height - h) / 2, w, h);
    ctx.fillStyle = colors.scrim;
    ctx.fillRect(0, 0, width, height);

    const pad = 16;
    ctx.textBaseline = 'alphabetic';
    const onMedia = colors.onMedia;

    // Bandeau du bas : sa hauteur suit le nombre de lignes du nom.
    ctx.font = `700 32px ${FONT}`;
    const title = wrap(ctx, picture.title, width - 2 * pad, 2);
    const statsHeight = picture.stats.length > 0 ? 58 : 0;
    const panel = pad + title.length * 38 + 28 + statsHeight + pad;
    ctx.fillStyle = colors.overlay;
    ctx.fillRect(0, height - panel, width, panel);

    ctx.fillStyle = onMedia;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('BagaGang', pad, pad + 18);
    ctx.shadowBlur = 0;

    ctx.font = `700 32px ${FONT}`;
    let y = height - panel + pad + 28;
    for (const line of title) {
      ctx.fillText(line, pad, y);
      y += 38;
    }
    ctx.font = `400 16px ${FONT}`;
    y -= 6;
    ctx.fillText(wrap(ctx, picture.subtitle, width - 2 * pad, 1)[0] ?? '', pad, y);
    const column = (width - 2 * pad) / Math.max(1, picture.stats.length);
    picture.stats.forEach((stat, index) => {
      const x = pad + index * column;
      ctx.font = `700 28px ${FONT}`;
      ctx.fillText(String(stat.value), x, y + 42);
      ctx.font = `400 13px ${FONT}`;
      ctx.fillText(stat.label, x, y + 60);
    });

    if (picture.map) drawMap(ctx, picture.map, earth, width - picture.map.width - pad, pad);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    return blob ? URL.createObjectURL(blob) : null;
  } catch (error) {
    console.warn('[resume] image impossible', error);
    return null;
  }
}

/** Range l'image dans les téléchargements (navigateur sans feuille de partage). */
export function downloadRecap(uri: string, fileName: string): boolean {
  try {
    const link = document.createElement('a');
    link.href = uri;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  }
}
