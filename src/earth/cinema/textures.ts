/** Les images de bruit, fabriquées une fois par la carte graphique elle-même : rien à télécharger. */
import { Canvas, Pass, type GL, type Picture } from './gfx';
import { DETAIL_FRAGMENT, FULL_VERTEX, NOISE_FRAGMENT } from './shaders/common';
import type { Textures } from './shot';

const SIZE = 64;
const BYTES = { inner: 0, type: 0 };

export function makeTextures(gl: GL): Textures {
  const depths = { wide: false, inner: gl.RGBA8, type: gl.UNSIGNED_BYTE, samples: 0 };
  const options = { ...BYTES, inner: gl.RGBA8, type: gl.UNSIGNED_BYTE };
  const flat = { u_ahead: [0, 0, 1], u_side: [1, 0, 0], u_over: [0, 1, 0], u_deep: 0 };
  const draw = (fragment: string, canvas: Canvas) => {
    const pass = new Pass(gl, FULL_VERTEX, fragment);
    pass.use(flat);
    canvas.open();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return pass;
  };

  // Les 64 tranches du volume sont dessinées côte à côte, relues, puis rangées en profondeur.
  const sheet = new Canvas(gl, depths, SIZE * 8, SIZE * 8, options);
  const noisePass = draw(NOISE_FRAGMENT, sheet);
  const pixels = new Uint8Array(SIZE * 8 * SIZE * 8 * 4);
  gl.readPixels(0, 0, SIZE * 8, SIZE * 8, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  sheet.close();
  sheet.destroy();
  noisePass.destroy();
  const volume = new Uint8Array(SIZE * SIZE * SIZE * 4);
  const row = SIZE * 4;
  for (let z = 0; z < SIZE; z++) {
    for (let y = 0; y < SIZE; y++) {
      const from = ((Math.floor(z / 8) * SIZE + y) * SIZE * 8 + (z % 8) * SIZE) * 4;
      volume.set(pixels.subarray(from, from + row), (z * SIZE + y) * row);
    }
  }
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, SIZE, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, volume);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, wrap, gl.REPEAT);
  const noise: Picture = { texture, target: gl.TEXTURE_3D };

  const sheet2 = new Canvas(gl, depths, 512, 512, { ...options, mips: true, repeat: true });
  draw(DETAIL_FRAGMENT, sheet2).destroy();
  sheet2.close();
  gl.bindTexture(gl.TEXTURE_2D, sheet2.picture.texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  // Vue de biais (l'eau, la route), cette image resterait floue sans cela ; tous les téléphones ne savent pas le faire.
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 6);
  return { noise, detail: sheet2.picture };
}
