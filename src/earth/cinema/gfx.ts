/** Programmes, images et toiles WebGL2 de la vue cinéma. Rien n'est supposé présent : chaque format est essayé d'abord. */
import { makeProgram } from '../gl';

export type GL = WebGL2RenderingContext;
export interface Picture {
  texture: WebGLTexture;
  /** `TEXTURE_2D` ou `TEXTURE_3D`. */
  target: number;
}
export type Value = number | readonly number[] | Float32Array | Picture;
export type Values = Record<string, Value>;

const isPicture = (value: Value): value is Picture => typeof value === 'object' && 'texture' in value;

/** Un programme et ses réglages, retrouvés par leur nom. */
export class Pass {
  private readonly program: WebGLProgram;
  private readonly spots = new Map<string, { at: WebGLUniformLocation; type: number; unit: number }>();

  constructor(private readonly gl: GL, vertex: string, fragment: string) {
    this.program = makeProgram(gl, vertex, fragment);
    const count = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS) as number;
    let unit = 0;
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(this.program, i);
      const at = info && gl.getUniformLocation(this.program, info.name);
      if (!info || !at) continue;
      const sampler = info.type === gl.SAMPLER_2D || info.type === gl.SAMPLER_3D || info.type === gl.SAMPLER_2D_SHADOW;
      this.spots.set(info.name.replace('[0]', ''), { at, type: info.type, unit: sampler ? unit++ : -1 });
    }
  }

  use(...groups: Values[]) {
    this.gl.useProgram(this.program);
    this.set(...groups);
  }

  /** Un réglage inconnu du programme est ignoré : plusieurs partagent les mêmes listes. */
  set(...groups: Values[]) {
    const { gl } = this;
    for (const values of groups) {
      for (const name in values) {
        const spot = this.spots.get(name);
        if (!spot) continue;
        const value = values[name];
        if (isPicture(value)) {
          gl.activeTexture(gl.TEXTURE0 + spot.unit);
          gl.bindTexture(value.target, value.texture);
          gl.uniform1i(spot.at, spot.unit);
        } else if (typeof value === 'number') {
          if (spot.type === gl.INT || spot.type === gl.BOOL) gl.uniform1i(spot.at, value);
          else gl.uniform1f(spot.at, value);
        } else if (spot.type === gl.FLOAT_VEC2) gl.uniform2fv(spot.at, value);
        else if (spot.type === gl.FLOAT_VEC3) gl.uniform3fv(spot.at, value);
        else if (spot.type === gl.FLOAT_VEC4) gl.uniform4fv(spot.at, value);
        else if (spot.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(spot.at, false, value);
        else gl.uniform1fv(spot.at, value);
      }
    }
  }

  destroy() {
    this.gl.deleteProgram(this.program);
  }
}

/** Le format des couleurs : seize bits si le téléphone sait dessiner dedans, sinon huit. */
export interface Depths {
  /** Lumières plus fortes que le blanc gardées telles quelles. */
  wide: boolean;
  inner: number;
  type: number;
  /** Points par pixel au plus pour des bords lisses. */
  samples: number;
}

export function readDepths(gl: GL): Depths {
  // L'une ou l'autre suffit ; sans elles, tout reste en huit bits.
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const wide = tries(gl, gl.RGBA16F, gl.HALF_FLOAT);
  const inner = wide ? gl.RGBA16F : gl.RGBA8;
  const list = gl.getInternalformatParameter(gl.RENDERBUFFER, inner, gl.SAMPLES) as Int32Array | null;
  return { wide, inner, type: wide ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, samples: list?.length ? Math.min(4, Math.max(...list)) : 0 };
}

function tries(gl: GL, inner: number, type: number): boolean {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, 4, 4, 0, gl.RGBA, type, null);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const works = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(frame);
  gl.deleteTexture(texture);
  // Certains refusent en silence : l'erreur ne doit pas rester pour la suite.
  return gl.getError() === gl.NO_ERROR && works;
}

export interface CanvasOptions {
  /** Combien d'images à la fois. */
  count?: number;
  depth?: boolean;
  /** Bords lisses (0 : non). */
  samples?: number;
  mips?: boolean;
  repeat?: boolean;
  inner?: number;
  type?: number;
}

/** Une toile sur laquelle on dessine avant de la montrer. */
export class Canvas {
  readonly pictures: Picture[] = [];
  private readonly frame: WebGLFramebuffer;
  /** Avec des bords lisses, on dessine ici, puis on range le résultat dans l'image. */
  private readonly smooth: WebGLFramebuffer | null = null;
  private readonly buffers: WebGLRenderbuffer[] = [];

  constructor(private readonly gl: GL, depths: Depths, readonly width: number, readonly height: number, private readonly options: CanvasOptions = {}) {
    const { count = 1, depth = false, samples = 0, mips = false, repeat = false } = options;
    const inner = options.inner ?? depths.inner;
    const type = options.type ?? depths.type;
    this.frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    for (let i = 0; i < count; i++) {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1, inner, width, height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
      this.pictures.push({ texture, target: gl.TEXTURE_2D });
    }
    void type;
    if (count > 1) gl.drawBuffers(this.pictures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (samples > 1) {
      this.smooth = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth);
      this.attach(gl.COLOR_ATTACHMENT0, inner, samples);
    }
    if (depth) this.attach(gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24, samples);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('toile refusée');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private attach(where: number, inner: number, samples: number) {
    const { gl } = this;
    const buffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, inner, this.width, this.height);
    else gl.renderbufferStorage(gl.RENDERBUFFER, inner, this.width, this.height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, buffer);
    this.buffers.push(buffer);
  }

  get picture(): Picture {
    return this.pictures[0];
  }

  open() {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.smooth ?? this.frame);
    this.gl.viewport(0, 0, this.width, this.height);
  }

  close() {
    const { gl } = this;
    if (this.smooth) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smooth);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.frame);
      gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      // La mémoire du dessin intermédiaire est rendue tout de suite (les iPhone y tiennent).
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (this.options.mips) {
      gl.activeTexture(gl.TEXTURE0);
      for (const { texture } of this.pictures) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }
  }

  destroy() {
    const { gl } = this;
    for (const { texture } of this.pictures) gl.deleteTexture(texture);
    for (const buffer of this.buffers) gl.deleteRenderbuffer(buffer);
    gl.deleteFramebuffer(this.frame);
    if (this.smooth) gl.deleteFramebuffer(this.smooth);
  }
}

/** Les ombres : une image de profondeurs que la carte graphique sait comparer elle-même. */
export class ShadowCanvas {
  readonly picture: Picture;
  private readonly frame: WebGLFramebuffer;

  constructor(private readonly gl: GL, readonly size: number, readonly tiles: number) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size * tiles, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.picture = { texture, target: gl.TEXTURE_2D };
    this.frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('ombres refusées');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  open() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, this.size * this.tiles, this.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }

  tile(index: number) {
    this.gl.viewport(this.size * index, 0, this.size, this.size);
  }

  destroy() {
    this.gl.deleteTexture(this.picture.texture);
    this.gl.deleteFramebuffer(this.frame);
  }
}

export interface Layout {
  /** Numéro de l'entrée du programme, nombre de valeurs, sorte, ramenée entre 0 et 1, début (octets). */
  at: number;
  count: number;
  type: number;
  scaled?: boolean;
  offset: number;
  /** Une fois par exemplaire et non par point. */
  each?: boolean;
}

/** Une forme rangée dans la mémoire de la carte graphique. */
export class Shape {
  readonly vao: WebGLVertexArrayObject;
  private readonly buffers: WebGLBuffer[] = [];

  constructor(private readonly gl: GL) {
    this.vao = gl.createVertexArray();
  }

  points(data: ArrayBufferView | number, stride: number, layout: readonly Layout[], usage: number = this.gl.STATIC_DRAW): WebGLBuffer {
    const { gl } = this;
    const buffer = gl.createBuffer();
    this.buffers.push(buffer);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (typeof data === 'number') gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    else gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    this.link(buffer, stride, layout);
    gl.bindVertexArray(null);
    return buffer;
  }

  /** `from` : on commence plus loin dans la même mémoire (un morceau du paysage). La forme doit être ouverte. */
  link(buffer: WebGLBuffer, stride: number, layout: readonly Layout[], from = 0) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const { at, count, type, scaled = false, offset, each = false } of layout) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, count, type, scaled, stride, offset + from);
      gl.vertexAttribDivisor(at, each ? 1 : 0);
    }
  }

  order(data: Uint16Array | Uint32Array) {
    const { gl } = this;
    const buffer = gl.createBuffer();
    this.buffers.push(buffer);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  destroy() {
    for (const buffer of this.buffers) this.gl.deleteBuffer(buffer);
    this.gl.deleteVertexArray(this.vao);
  }
}
