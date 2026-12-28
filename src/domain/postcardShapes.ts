/**
 * Formes géométriques des cartes postales, sous forme de chemins SVG (texte `M … L … Z`).
 *
 * Fonctions PURES : le rendu se contente de les dessiner. Les motifs et les fibres du papier sont
 * générés par des boucles (et un hasard à graine fixe), puis regroupés en UN seul chemin par couleur
 * pour rester légers à afficher, même dans une liste de vignettes.
 */
import { seededRandom } from './postcardPalette';
import type { PostcardPatternId } from './postcards';

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** Cercle de centre (`cx`, `cy`). */
export function circlePath(cx: number, cy: number, r: number): string {
  return `M ${n(cx - r)} ${n(cy)} a ${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0 a ${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0 Z`;
}

/** Rectangle aux coins arrondis. */
export function roundRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  if (radius === 0) return `M ${n(x)} ${n(y)} h ${n(w)} v ${n(h)} h ${n(-w)} Z`;
  const a = `a ${n(radius)} ${n(radius)} 0 0 1`;
  return (
    `M ${n(x + radius)} ${n(y)} h ${n(w - radius * 2)} ${a} ${n(radius)} ${n(radius)} ` +
    `v ${n(h - radius * 2)} ${a} ${n(-radius)} ${n(radius)} h ${n(-(w - radius * 2))} ${a} ${n(-radius)} ${n(-radius)} ` +
    `v ${n(-(h - radius * 2))} ${a} ${n(radius)} ${n(-radius)} Z`
  );
}

/** Étoile à `points` branches (5 par défaut), pointe vers le haut. */
export function starPath(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  const parts: string[] = [];
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (Math.PI * index) / points - Math.PI / 2;
    parts.push(`${index === 0 ? 'M' : 'L'} ${n(cx + radius * Math.cos(angle))} ${n(cy + radius * Math.sin(angle))}`);
  }
  return `${parts.join(' ')} Z`;
}

/**
 * Rectangle au bord dentelé comme un timbre : des demi-cercles sont retirés tout autour.
 * `tooth` est le rayon d'une dent ; leur nombre s'adapte pour tomber juste sur chaque côté.
 */
export function perforatedPath(width: number, height: number, tooth: number): string {
  if (!(width > 0) || !(height > 0)) return '';
  const r = Math.max(0.01, Math.min(tooth, width / 6, height / 6));
  const side = (length: number) => {
    const count = Math.max(2, Math.round(length / (r * 3.2)));
    return { count, gap: (length - count * 2 * r) / (count + 1) };
  };
  const horizontal = side(width);
  const vertical = side(height);
  // Sens horaire ; chaque dent est un arc qui rentre dans le rectangle.
  const arc = (dx: number, dy: number) => `a ${n(r)} ${n(r)} 0 0 0 ${n(dx)} ${n(dy)}`;
  let d = 'M 0 0';
  for (let index = 0; index < horizontal.count; index += 1) d += ` h ${n(horizontal.gap)} ${arc(2 * r, 0)}`;
  d += ` H ${n(width)}`;
  for (let index = 0; index < vertical.count; index += 1) d += ` v ${n(vertical.gap)} ${arc(0, 2 * r)}`;
  d += ` V ${n(height)}`;
  for (let index = 0; index < horizontal.count; index += 1) d += ` h ${n(-horizontal.gap)} ${arc(-2 * r, 0)}`;
  d += ' H 0';
  for (let index = 0; index < vertical.count; index += 1) d += ` v ${n(-vertical.gap)} ${arc(0, -2 * r)}`;
  return `${d} Z`;
}

/** Un dessin de motif : des chemins pleins et/ou des traits, avec leur nuance. */
export interface PatternLayer {
  d: string;
  /** `fill` : forme pleine ; `stroke` : trait d'épaisseur `width`. */
  mode: 'fill' | 'stroke';
  width?: number;
  /** Nuance : la couleur du motif, sa version claire ou sa version foncée. */
  shade: 'main' | 'light' | 'dark';
  opacity?: number;
}

/**
 * Motif de fond dans une zone de `vw` × `vh` (le rendu met ensuite à l'échelle).
 * Le pas des motifs est pensé pour une zone d'environ 300 de large.
 */
export function patternLayers(pattern: PostcardPatternId, vw: number, vh: number): PatternLayer[] {
  switch (pattern) {
    case 'dots': {
      const step = 22;
      let d = '';
      let row = 0;
      for (let y = step / 2; y < vh + step; y += step * 0.86, row += 1) {
        for (let x = (row % 2 === 0 ? step / 2 : step) - step; x < vw + step; x += step) d += `${circlePath(x, y, 4.6)} `;
      }
      return [{ d: d.trim(), mode: 'fill', shade: 'main' }];
    }
    case 'stripes': {
      const step = 26;
      let d = '';
      // Rayures en biais : on déborde largement pour couvrir les coins.
      for (let x = -vh; x < vw + step; x += step) d += `M ${n(x)} ${n(vh + 4)} L ${n(x + vh + 8)} -4 `;
      return [{ d: d.trim(), mode: 'stroke', width: 9, shade: 'main' }];
    }
    case 'waves': {
      const step = 20;
      const length = 28;
      let d = '';
      for (let y = step / 2; y < vh + step; y += step) {
        d += `M -4 ${n(y)} `;
        for (let x = -4; x < vw + length; x += length) d += `q ${n(length / 4)} -7 ${n(length / 2)} 0 t ${n(length / 2)} 0 `;
      }
      return [{ d: d.trim(), mode: 'stroke', width: 2.4, shade: 'main' }];
    }
    case 'grid': {
      const step = 16;
      let d = '';
      for (let x = step; x < vw; x += step) d += `M ${n(x)} 0 V ${n(vh)} `;
      for (let y = step; y < vh; y += step) d += `M 0 ${n(y)} H ${n(vw)} `;
      return [{ d: d.trim(), mode: 'stroke', width: 0.9, shade: 'main' }];
    }
    case 'confetti': {
      const random = seededRandom(11);
      const paths = { main: '', light: '', dark: '' };
      const shades = ['main', 'light', 'dark'] as const;
      const count = Math.round((vw * vh) / 620);
      for (let index = 0; index < count; index += 1) {
        const x = random() * vw;
        const y = random() * vh;
        const size = 3 + random() * 4;
        const shade = shades[Math.floor(random() * 3)];
        if (random() < 0.45) {
          paths[shade] += `${circlePath(x, y, size / 2)} `;
        } else {
          // Petit rectangle penché.
          const angle = random() * Math.PI;
          const ux = Math.cos(angle) * size;
          const uy = Math.sin(angle) * size;
          const vx = -Math.sin(angle) * size * 0.42;
          const vy = Math.cos(angle) * size * 0.42;
          paths[shade] += `M ${n(x)} ${n(y)} l ${n(ux)} ${n(uy)} l ${n(vx)} ${n(vy)} l ${n(-ux)} ${n(-uy)} Z `;
        }
      }
      return shades.map((shade) => ({ d: paths[shade].trim(), mode: 'fill' as const, shade }));
    }
    case 'stars': {
      const random = seededRandom(5);
      let big = '';
      let small = '';
      const count = Math.round((vw * vh) / 900);
      for (let index = 0; index < count; index += 1) {
        const x = random() * vw;
        const y = random() * vh;
        if (random() < 0.3) big += `${starPath(x, y, 5 + random() * 3, 2.2, 4)} `;
        else small += `${circlePath(x, y, 0.8 + random() * 1.1)} `;
      }
      return [
        { d: big.trim(), mode: 'fill', shade: 'main' },
        { d: small.trim(), mode: 'fill', shade: 'light', opacity: 0.85 },
      ];
    }
    case 'rays': {
      // Rayons de soleil autour du centre, comme sur une vieille affiche.
      const count = 14;
      const reach = Math.hypot(vw, vh);
      const [cx, cy] = [vw / 2, vh / 2];
      let d = '';
      for (let index = 0; index < count; index += 1) {
        const from = (index * 2 * Math.PI) / count;
        const to = from + Math.PI / count;
        d += `M ${n(cx)} ${n(cy)} L ${n(cx + reach * Math.cos(from))} ${n(cy + reach * Math.sin(from))} L ${n(cx + reach * Math.cos(to))} ${n(cy + reach * Math.sin(to))} Z `;
      }
      return [{ d: d.trim(), mode: 'fill', shade: 'main' }];
    }
    case 'zigzag': {
      const step = 20;
      const tooth = 12;
      let d = '';
      for (let y = step / 2; y < vh + step; y += step) {
        d += `M -4 ${n(y)} `;
        let up = true;
        for (let x = -4 + tooth; x < vw + tooth * 2; x += tooth) {
          d += `L ${n(x)} ${n(y + (up ? -6 : 0))} `;
          up = !up;
        }
      }
      return [{ d: d.trim(), mode: 'stroke', width: 2.6, shade: 'main' }];
    }
    default:
      return [];
  }
}

/** Petites fibres du papier : de courts traits posés au hasard (toujours les mêmes pour une graine). */
export function fiberPath(vw: number, vh: number, seed = 3): string {
  const random = seededRandom(seed);
  const count = Math.round((vw * vh) / 520);
  let d = '';
  for (let index = 0; index < count; index += 1) {
    const x = random() * vw;
    const y = random() * vh;
    const angle = random() * Math.PI;
    const length = 2 + random() * 7;
    d += `M ${n(x)} ${n(y)} l ${n(Math.cos(angle) * length)} ${n(Math.sin(angle) * length)} `;
  }
  return d.trim();
}

/** Lignes ondulées d'un cachet de la poste, dans une zone de `width` × `height`. */
export function postmarkWavesPath(width: number, height: number, lines = 4): string {
  const wave = width / 5;
  let d = '';
  for (let index = 0; index < lines; index += 1) {
    const y = (height * (index + 0.5)) / lines;
    d += `M 0 ${n(y)} `;
    for (let x = 0; x < width - 0.01; x += wave) d += `q ${n(wave / 4)} ${n(-height / 9)} ${n(wave / 2)} 0 t ${n(wave / 2)} 0 `;
  }
  return d.trim();
}

/** Perforations d'une pellicule : une rangée de petits rectangles arrondis le long d'un bord. */
export function filmHolesPath(length: number, thickness: number, horizontal: boolean): string {
  const hole = thickness * 0.5;
  const step = hole * 2.1;
  const count = Math.max(1, Math.floor(length / step));
  const start = (length - count * step) / 2 + (step - hole) / 2;
  let d = '';
  for (let index = 0; index < count; index += 1) {
    const along = start + index * step;
    const across = (thickness - hole) / 2;
    d += horizontal
      ? `${roundRectPath(along, across, hole, hole, hole * 0.22)} `
      : `${roundRectPath(across, along, hole, hole, hole * 0.22)} `;
  }
  return d.trim();
}
