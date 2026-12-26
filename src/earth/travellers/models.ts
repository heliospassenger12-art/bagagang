/**
 * Les véhicules des voyageurs : `public/earth/vehicles/<nom>.bin` (la forme) et `.webp` (sa peinture), fabriqués par
 * `docs/vehicules/fabriquer.cjs`. Chargés seulement quand l'un d'eux doit s'afficher.
 */
export type VehicleKind = 'plane' | 'train' | 'coach' | 'car' | 'boat';

/** Une suite de triangles : premier numéro, puis combien. */
export type Run = readonly [from: number, count: number];

export interface VehicleModel {
  vao: WebGLVertexArrayObject;
  image: WebGLTexture;
  /** Étendue du modèle ; sa longueur vaut 1. */
  reach: number;
  /** `body` ; un train a aussi un `wagon`. `fine` de près, `rough` de loin. */
  parts: Record<string, { fine: Run; rough: Run }>;
}

/** Nombres par véhicule à dessiner : quatre colonnes, la lumière et l'œil vus de lui, puis sa couleur. */
export const STAMP = 28;
const POINT = 16;

interface Header {
  points: number;
  reach: number;
  parts: VehicleModel['parts'];
}

/** Une forme lue, rangée dans la carte graphique ; à l'appelant d'y ajouter ce qu'il veut (`vao` reste ouvert). */
async function readModel(gl: WebGL2RenderingContext, folder: string, kind: string, version: string): Promise<VehicleModel | null> {
  const [data, picture] = await Promise.all([
    fetch(`${folder}/${kind}.bin${version}`).then((answer) => {
      if (!answer.ok) throw new Error(`véhicule ${kind} : ${answer.status}`);
      return answer.arrayBuffer();
    }),
    loadPicture(`${folder}/${kind}.webp${version}`),
  ]);
  const size = new DataView(data).getUint32(4, true);
  const { points, reach, parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, size))) as Header;
  const from = 8 + size;
  if (gl.isContextLost()) return null;
  const image = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, image);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, from + points * POINT), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, from, points * POINT), gl.STATIC_DRAW);
  for (const [at, count, type, offset] of [[0, 3, gl.SHORT, 0], [1, 1, gl.UNSIGNED_SHORT, 6], [2, 3, gl.BYTE, 8], [3, 2, gl.UNSIGNED_SHORT, 12]]) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, count, type, true, POINT, offset);
  }
  return { vao, image, reach, parts };
}

/** Un véhicule seul, pour la vue cinéma. */
export async function loadOne(gl: WebGL2RenderingContext, folder: string, kind: string, version = ''): Promise<VehicleModel | null> {
  const model = await readModel(gl, folder, kind, version);
  if (model) gl.bindVertexArray(null);
  return model;
}

/** `stamps` : la mémoire où l'on range les véhicules à dessiner. */
export async function loadModel(gl: WebGL2RenderingContext, folder: string, kind: VehicleKind, stamps: WebGLBuffer, version = ''): Promise<VehicleModel | null> {
  const model = await readModel(gl, folder, kind, version);
  if (!model) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, stamps);
  for (let i = 0; i < STAMP / 4; i++) {
    gl.enableVertexAttribArray(4 + i);
    gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, STAMP * 4, i * 16);
    gl.vertexAttribDivisor(4 + i, 1);
  }
  gl.bindVertexArray(null);
  return model;
}

export function loadPicture(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`image ${url}`));
    image.src = url;
  });
}
