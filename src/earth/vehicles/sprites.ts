/** Petites images des véhicules (plaque de ligne, point, tige, anneau), rangées ensemble pour la carte graphique. */
import type { EarthVehicle } from '../protocol';

/** Une image de la planche : sa place (0 à 1) et sa taille en pixels de page. */
export interface Sprite {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  width: number;
  height: number;
}

const GAP = 2;
/** Marge pour l'ombre autour d'une plaque. */
export const HALO = 7;

export class SpriteSheet {
  /** Côté de la planche, en points. */
  readonly size: number;
  /** Change quand la planche repart de zéro : les images obtenues avant ne valent plus rien. */
  epoch = 0;
  private readonly pen: CanvasRenderingContext2D;
  private sprites = new Map<string, Sprite>();
  /** Images pas encore envoyées à la carte graphique. */
  private fresh: (readonly [x: number, y: number, width: number, height: number])[] = [];
  private x = GAP;
  private y = GAP;
  private row = 0;

  constructor(private readonly ratio: number) {
    this.size = ratio > 2 ? 1536 : 1024;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = this.size;
    this.pen = canvas.getContext('2d', { willReadFrequently: true })!;
  }

  /** Oublie tout : planche pleine, ou police arrivée. */
  clear() {
    this.pen.setTransform(1, 0, 0, 1, 0, 0);
    this.pen.clearRect(0, 0, this.size, this.size);
    this.sprites.clear();
    this.fresh = [];
    this.x = this.y = GAP;
    this.row = 0;
    this.epoch++;
  }

  /** Envoie les nouvelles images, une par une : la planche entière pèse trop lourd. */
  upload(gl: WebGL2RenderingContext) {
    for (const [x, y, width, height] of this.fresh) gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE, this.pen.getImageData(x, y, width, height).data);
    this.fresh = [];
  }

  get(key: string, width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void): Sprite {
    const known = this.sprites.get(key);
    if (known) return known;
    const { ratio, pen } = this;
    const w = Math.ceil(width * ratio);
    const h = Math.ceil(height * ratio);
    if (this.x + w + GAP > this.size) {
      this.x = GAP;
      this.y += this.row + GAP;
      this.row = 0;
    }
    // Planche pleine : on repart de zéro, chaque image se redessine quand on la redemande.
    if (this.y + h + GAP > this.size) this.clear();
    pen.setTransform(ratio, 0, 0, ratio, this.x, this.y);
    pen.save();
    draw(pen);
    pen.restore();
    const { x, y, size } = this;
    const sprite = { u0: x / size, v0: y / size, u1: (x + w) / size, v1: (y + h) / size, width: w / ratio, height: h / ratio };
    this.sprites.set(key, sprite);
    this.x += w + GAP;
    this.row = Math.max(this.row, h);
    this.fresh.push([x, y, w, h]);
    return sprite;
  }

  /** La plaque d'une ligne : son numéro sur sa couleur, bord blanc. */
  plate({ line, color, textColor, kind }: EarthVehicle, night: boolean): Sprite {
    const { pen } = this;
    const high = kind === 'bus' ? 25 : 29;
    const text = line.slice(0, 9);
    const size = text.length <= 2 ? high * 0.6 : text.length === 3 ? high * 0.5 : high * 0.43;
    const font = `600 ${size}px BagaEarth, Fredoka, sans-serif`;
    pen.font = font;
    const wide = Math.max(high, Math.ceil(pen.measureText(text).width) + 11);
    return this.get(`${line}|${color}|${textColor}|${high}|${night}`, wide + HALO * 2, high + HALO * 2, (p) => {
      p.shadowColor = night ? color : 'rgba(8,24,40,0.42)';
      p.shadowBlur = (night ? 7 : 4) * this.ratio;
      p.shadowOffsetY = night ? 0 : 1.4 * this.ratio;
      p.fillStyle = '#FFFFFF';
      p.beginPath();
      p.roundRect(HALO, HALO, wide, high, high * 0.32);
      p.fill();
      p.shadowColor = 'transparent';
      p.fillStyle = color;
      p.beginPath();
      p.roundRect(HALO + 2, HALO + 2, wide - 4, high - 4, high * 0.32 - 1.8);
      p.fill();
      p.fillStyle = textColor;
      p.font = font;
      p.textAlign = 'center';
      p.textBaseline = 'alphabetic';
      const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = p.measureText(text);
      p.fillText(text, HALO + wide / 2, HALO + high / 2 + (up - down) / 2);
    });
  }

  disc(): Sprite {
    return this.get('disc', 32, 32, (p) => {
      p.fillStyle = '#FFFFFF';
      p.beginPath();
      p.arc(16, 16, 15, 0, Math.PI * 2);
      p.fill();
    });
  }

  glow(): Sprite {
    return this.get('glow', 48, 48, (p) => {
      const fade = p.createRadialGradient(24, 24, 0, 24, 24, 24);
      fade.addColorStop(0, 'rgba(255,255,255,1)');
      fade.addColorStop(0.35, 'rgba(255,255,255,0.42)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      p.fillStyle = fade;
      p.fillRect(0, 0, 48, 48);
    });
  }

  ring(): Sprite {
    return this.get('ring', 24, 18, (p) => {
      p.strokeStyle = '#FFFFFF';
      p.lineWidth = 3.4;
      p.beginPath();
      p.ellipse(12, 9, 8.6, 5.8, 0, 0, Math.PI * 2);
      p.stroke();
    });
  }

  stem(): Sprite {
    return this.get('stem', 8, 24, (p) => {
      p.fillStyle = '#FFFFFF';
      p.fillRect(2.4, 0, 3.2, 24);
    });
  }
}
