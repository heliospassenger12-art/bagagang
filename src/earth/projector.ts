/**
 * Où tombe un point de la Terre à l'écran. On reprend, à chaque image, les matrices de la carte :
 * mêmes positions exactement, et des milliers de points d'un coup.
 */
import type { CustomLayerInterface, CustomRenderMethodInput } from 'maplibre-gl';

const RAD = Math.PI / 180;
const EARTH_RADIUS = 6371008.8;
const EARTH_AROUND = 40075016.686;

export interface Spot {
  x: number;
  y: number;
  /** Distance à la caméra (1 = le centre de l'écran), pour savoir qui est devant. */
  away: number;
}

type Matrix = ArrayLike<number>;

/** `lon`, `lat` → position sur la carte à plat, de 0 à 1. */
export function toMercator(lon: number, lat: number): [number, number] {
  const r = Math.max(-85.05, Math.min(85.05, lat)) * RAD;
  return [(lon + 180) / 360, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2];
}

export class Projector implements CustomLayerInterface {
  readonly id = 'projector';
  readonly type = 'custom' as const;
  readonly renderingMode = '2d' as const;
  ready = false;
  private main: Matrix = [];
  private flat: Matrix = [];
  private plane: ArrayLike<number> = [0, 0, 0, 0];
  /** 1 = globe, 0 = carte à plat, entre les deux pendant le passage. */
  private globe = 0;
  private width = 1;
  private height = 1;
  private distance = 1;
  private centerLon = 0;

  /** `onFrame` : une image se dessine ; il faut alors donner la vue (`setView`). */
  constructor(private readonly onFrame: (fov: number) => void) {}

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const data = args.defaultProjectionData;
    this.globe = data.projectionTransition;
    this.main = data.mainMatrix as unknown as Matrix;
    this.flat = data.fallbackMatrix as unknown as Matrix;
    this.plane = data.clippingPlane as unknown as ArrayLike<number>;
    this.ready = true;
    this.onFrame(args.fov);
  }

  setView(width: number, height: number, fov: number, centerLon: number) {
    this.width = width;
    this.height = height;
    this.distance = (0.5 / Math.tan(fov / 2)) * height;
    this.centerLon = centerLon;
  }

  /** `null` : derrière la Terre ou derrière nous. `metres` : hauteur au-dessus de la mer. */
  project(lon: number, lat: number, metres = 0): Spot | null {
    let x = 0;
    let y = 0;
    let w = 0;
    const { main, flat, plane, globe } = this;
    if (globe > 0) {
      const k = 1 + metres / EARTH_RADIUS;
      const cos = Math.cos(lat * RAD);
      const px = Math.sin(lon * RAD) * cos;
      const py = Math.sin(lat * RAD);
      const pz = Math.cos(lon * RAD) * cos;
      if (globe > 0.5 && px * plane[0] + py * plane[1] + pz * plane[2] + plane[3] < 0) return null;
      x = main[0] * px * k + main[4] * py * k + main[8] * pz * k + main[12];
      y = main[1] * px * k + main[5] * py * k + main[9] * pz * k + main[13];
      w = main[3] * px * k + main[7] * py * k + main[11] * pz * k + main[15];
    }
    if (globe < 1) {
      const matrix = globe > 0 ? flat : main;
      // Le même lieu, du côté du monde que l'on regarde.
      const near = lon + 360 * Math.round((this.centerLon - lon) / 360);
      const [mx, my] = toMercator(near, lat);
      const mz = metres / (EARTH_AROUND * Math.cos(lat * RAD));
      const fx = matrix[0] * mx + matrix[4] * my + matrix[8] * mz + matrix[12];
      const fy = matrix[1] * mx + matrix[5] * my + matrix[9] * mz + matrix[13];
      const fw = matrix[3] * mx + matrix[7] * my + matrix[11] * mz + matrix[15];
      x = fx + (x - fx) * globe;
      y = fy + (y - fy) * globe;
      w = fw + (w - fw) * globe;
    }
    if (w <= 0) return null;
    return { x: ((x / w) * 0.5 + 0.5) * this.width, y: (0.5 - (y / w) * 0.5) * this.height, away: w / this.distance };
  }
}
