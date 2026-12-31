"use strict";(()=>{var Qo=Object.defineProperty;var Jo=(o,e,t)=>e in o?Qo(o,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):o[e]=t;var h=(o,e,t)=>Jo(o,typeof e!="symbol"?e+"":e,t);var At={clouds:.18,rain:0,snow:0,fog:0,storm:0},Ft={scene:{vehicle:"plane",sun:30,sunSide:60,sky:null,moving:!0,above:1},calm:!1,paused:!1,bottom:0,name:""};var ze=[{ratio:2,samples:4,clouds:.46,steps:76,lightSteps:5,shadows:1024,crowd:1,mirror:!0},{ratio:1.6,samples:4,clouds:.42,steps:64,lightSteps:4,shadows:1024,crowd:.8,mirror:!0},{ratio:1.3,samples:2,clouds:.4,steps:50,lightSteps:4,shadows:768,crowd:.6,mirror:!0},{ratio:1,samples:0,clouds:.38,steps:40,lightSteps:3,shadows:512,crowd:.4,mirror:!1}],er=15e5;function Rt(o,e,t,{ratio:s}){let r=Math.min(s,Math.max(1,t)),a=Math.min(r,Math.sqrt(er/Math.max(1,o*e)));return{width:Math.max(16,Math.round(o*a)),height:Math.max(16,Math.round(e*a))}}var tr=[24,24,36],Tt=24,Mt=12,kt=o=>o?1:0,Pe=class{constructor(e=0){h(this,"level",e);h(this,"last",0);h(this,"skip",Mt);h(this,"times",[])}frame(e){let t=e-this.last;if(this.last=e,this.skip>0)return this.skip--,!1;if(t>500)return this.times.length=0,!1;if(this.times.push(t),this.times.length<Tt)return!1;let s=[...this.times].sort((r,a)=>r-a)[Math.floor(Tt*.6)];return this.times.length=0,this.level>=ze.length-1||s<=tr[this.level]?!1:(this.level=Math.min(ze.length-1,this.level+(s>60?2:1)),this.skip=Mt,!0)}};function Lt(o,e,t){let s=o.createProgram();for(let[r,a]of[[o.VERTEX_SHADER,e],[o.FRAGMENT_SHADER,t]]){let i=o.createShader(r);if(o.shaderSource(i,a),o.compileShader(i),!o.getShaderParameter(i,o.COMPILE_STATUS)&&!o.isContextLost())throw new Error(`dessin : ${o.getShaderInfoLog(i)}`);o.attachShader(s,i)}if(o.linkProgram(s),!o.getProgramParameter(s,o.LINK_STATUS)&&!o.isContextLost())throw new Error(`dessin : ${o.getProgramInfoLog(s)}`);return s}var se=o=>o<0?0:o>1?1:o;function k(o,e,t){let s=se((t-o)/(e-o));return s*s*(3-2*s)}var or=o=>typeof o=="object"&&"texture"in o,L=class{constructor(e,t,s){h(this,"gl",e);h(this,"program");h(this,"spots",new Map);this.program=Lt(e,t,s);let r=e.getProgramParameter(this.program,e.ACTIVE_UNIFORMS),a=0;for(let i=0;i<r;i++){let n=e.getActiveUniform(this.program,i),l=n&&e.getUniformLocation(this.program,n.name);if(!n||!l)continue;let u=n.type===e.SAMPLER_2D||n.type===e.SAMPLER_3D||n.type===e.SAMPLER_2D_SHADOW;this.spots.set(n.name.replace("[0]",""),{at:l,type:n.type,unit:u?a++:-1})}}use(...e){this.gl.useProgram(this.program),this.set(...e)}set(...e){let{gl:t}=this;for(let s of e)for(let r in s){let a=this.spots.get(r);if(!a)continue;let i=s[r];or(i)?(t.activeTexture(t.TEXTURE0+a.unit),t.bindTexture(i.target,i.texture),t.uniform1i(a.at,a.unit)):typeof i=="number"?a.type===t.INT||a.type===t.BOOL?t.uniform1i(a.at,i):t.uniform1f(a.at,i):a.type===t.FLOAT_VEC2?t.uniform2fv(a.at,i):a.type===t.FLOAT_VEC3?t.uniform3fv(a.at,i):a.type===t.FLOAT_VEC4?t.uniform4fv(a.at,i):a.type===t.FLOAT_MAT4?t.uniformMatrix4fv(a.at,!1,i):t.uniform1fv(a.at,i)}}destroy(){this.gl.deleteProgram(this.program)}};function Ct(o){o.getExtension("EXT_color_buffer_float"),o.getExtension("EXT_color_buffer_half_float"),o.getExtension("OES_texture_float_linear");let e=rr(o,o.RGBA16F,o.HALF_FLOAT),t=e?o.RGBA16F:o.RGBA8,s=o.getInternalformatParameter(o.RENDERBUFFER,t,o.SAMPLES);return{wide:e,inner:t,type:e?o.HALF_FLOAT:o.UNSIGNED_BYTE,samples:s?.length?Math.min(4,Math.max(...s)):0}}function rr(o,e,t){let s=o.createTexture();o.bindTexture(o.TEXTURE_2D,s),o.texImage2D(o.TEXTURE_2D,0,e,4,4,0,o.RGBA,t,null);let r=o.createFramebuffer();o.bindFramebuffer(o.FRAMEBUFFER,r),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,s,0);let a=o.checkFramebufferStatus(o.FRAMEBUFFER)===o.FRAMEBUFFER_COMPLETE;return o.bindFramebuffer(o.FRAMEBUFFER,null),o.deleteFramebuffer(r),o.deleteTexture(s),o.getError()===o.NO_ERROR&&a}var U=class{constructor(e,t,s,r,a={}){h(this,"gl",e);h(this,"width",s);h(this,"height",r);h(this,"options",a);h(this,"pictures",[]);h(this,"frame");h(this,"smooth",null);h(this,"buffers",[]);let{count:i=1,depth:n=!1,samples:l=0,mips:u=!1,repeat:p=!1}=a,c=a.inner??t.inner;this.frame=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,this.frame);for(let m=0;m<i;m++){let f=e.createTexture();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f),e.texStorage2D(e.TEXTURE_2D,u?Math.floor(Math.log2(Math.max(s,r)))+1:1,c,s,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,u?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,p?e.REPEAT:e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+m,e.TEXTURE_2D,f,0),this.pictures.push({texture:f,target:e.TEXTURE_2D})}if(i>1&&e.drawBuffers(this.pictures.map((m,f)=>e.COLOR_ATTACHMENT0+f)),l>1&&(this.smooth=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,this.smooth),this.attach(e.COLOR_ATTACHMENT0,c,l)),n&&this.attach(e.DEPTH_ATTACHMENT,e.DEPTH_COMPONENT24,l),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE&&!e.isContextLost())throw new Error("toile refus\xE9e");e.bindFramebuffer(e.FRAMEBUFFER,null)}attach(e,t,s){let{gl:r}=this,a=r.createRenderbuffer();r.bindRenderbuffer(r.RENDERBUFFER,a),s>1?r.renderbufferStorageMultisample(r.RENDERBUFFER,s,t,this.width,this.height):r.renderbufferStorage(r.RENDERBUFFER,t,this.width,this.height),r.framebufferRenderbuffer(r.FRAMEBUFFER,e,r.RENDERBUFFER,a),this.buffers.push(a)}get picture(){return this.pictures[0]}open(){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.smooth??this.frame),this.gl.viewport(0,0,this.width,this.height)}close(){let{gl:e}=this;if(this.smooth&&(e.bindFramebuffer(e.READ_FRAMEBUFFER,this.smooth),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,this.frame),e.blitFramebuffer(0,0,this.width,this.height,0,0,this.width,this.height,e.COLOR_BUFFER_BIT,e.NEAREST),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,[e.COLOR_ATTACHMENT0,e.DEPTH_ATTACHMENT])),e.bindFramebuffer(e.FRAMEBUFFER,null),this.options.mips){e.activeTexture(e.TEXTURE0);for(let{texture:t}of this.pictures)e.bindTexture(e.TEXTURE_2D,t),e.generateMipmap(e.TEXTURE_2D)}}destroy(){let{gl:e}=this;for(let{texture:t}of this.pictures)e.deleteTexture(t);for(let t of this.buffers)e.deleteRenderbuffer(t);e.deleteFramebuffer(this.frame),this.smooth&&e.deleteFramebuffer(this.smooth)}},ye=class{constructor(e,t,s){h(this,"gl",e);h(this,"size",t);h(this,"tiles",s);h(this,"picture");h(this,"frame");let r=e.createTexture();if(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,t*s,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),this.picture={texture:r,target:e.TEXTURE_2D},this.frame=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,this.frame),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,r,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE&&!e.isContextLost())throw new Error("ombres refus\xE9es");e.bindFramebuffer(e.FRAMEBUFFER,null)}open(){let{gl:e}=this;e.bindFramebuffer(e.FRAMEBUFFER,this.frame),e.viewport(0,0,this.size*this.tiles,this.size),e.clear(e.DEPTH_BUFFER_BIT)}tile(e){this.gl.viewport(this.size*e,0,this.size,this.size)}destroy(){this.gl.deleteTexture(this.picture.texture),this.gl.deleteFramebuffer(this.frame)}},oe=class{constructor(e){h(this,"gl",e);h(this,"vao");h(this,"buffers",[]);this.vao=e.createVertexArray()}points(e,t,s,r=this.gl.STATIC_DRAW){let{gl:a}=this,i=a.createBuffer();return this.buffers.push(i),a.bindVertexArray(this.vao),a.bindBuffer(a.ARRAY_BUFFER,i),a.bufferData(a.ARRAY_BUFFER,e,r),this.link(i,t,s),a.bindVertexArray(null),i}link(e,t,s,r=0){let{gl:a}=this;a.bindBuffer(a.ARRAY_BUFFER,e);for(let{at:i,count:n,type:l,scaled:u=!1,offset:p,each:c=!1}of s)a.enableVertexAttribArray(i),a.vertexAttribPointer(i,n,l,u,t,p+r),a.vertexAttribDivisor(i,c?1:0)}order(e){let{gl:t}=this,s=t.createBuffer();this.buffers.push(s),t.bindVertexArray(this.vao),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s),t.bufferData(t.ELEMENT_ARRAY_BUFFER,e,t.STATIC_DRAW),t.bindVertexArray(null)}destroy(){for(let e of this.buffers)this.gl.deleteBuffer(e);this.gl.deleteVertexArray(this.vao)}};var Q=Math.PI/180,at=(o,e)=>o[0]*e[0]+o[1]*e[1]+o[2]*e[2],Dt=(o,e)=>[o[1]*e[2]-o[2]*e[1],o[2]*e[0]-o[0]*e[2],o[0]*e[1]-o[1]*e[0]],C=(o,e)=>[o[0]*e,o[1]*e,o[2]*e],O=(o,e,t=1)=>[o[0]+e[0]*t,o[1]+e[1]*t,o[2]+e[2]*t];function fe(o){let e=Math.hypot(o[0],o[1],o[2])||1;return[o[0]/e,o[1]/e,o[2]/e]}var F=(o,e,t)=>o+(e-o)*t,J=(o,e,t)=>[F(o[0],e[0],t),F(o[1],e[1],t),F(o[2],e[2],t)];function ce(o,e){let t=Math.cos(e*Q);return[t*Math.cos(o*Q),Math.sin(e*Q),t*Math.sin(o*Q)]}var Be=(o,e)=>((e-o)%360+540)%360-180;function he(o,e){let t=new Float32Array(16);for(let s=0;s<4;s++)for(let r=0;r<4;r++)for(let a=0;a<4;a++)t[s*4+r]+=o[a*4+r]*e[s*4+a];return t}function St(o,e,t,s){let r=1/Math.tan(o/2);return Float32Array.of(r/e,0,0,0,0,r,0,0,0,0,(s+t)/(t-s),-1,0,0,2*s*t/(t-s),0)}function zt(o,e,t){return Float32Array.of(1/o,0,0,0,0,1/o,0,0,0,0,2/(e-t),0,0,0,(t+e)/(e-t),1)}function ar(o,e,t,s){return Float32Array.of(o[0],o[1],o[2],0,e[0],e[1],e[2],0,t[0],t[1],t[2],0,s[0],s[1],s[2],1)}function st(o,e,t=[0,1,0]){let s=fe(O(e,o,-1)),r=fe(Dt(s,t)),a=Dt(r,s),i=Float32Array.of(r[0],a[0],-s[0],0,r[1],a[1],-s[1],0,r[2],a[2],-s[2],0,-at(r,o),-at(a,o),at(s,o),1);return{at:o,ahead:s,right:r,up:a,view:i}}function Pt(o,e,t,s,r){let[a,i,n,l,u,p]=[Math.cos(e),Math.sin(e),Math.cos(t),Math.sin(t),Math.cos(s),Math.sin(s)],c=[a*n,l,i*n],m=[-a*l,n,-i*l],f=[-i,0,a],d=O(C(m,u),f,p),_=O(C(f,u),m,-p);return ar(C(c,r),C(d,r),C(_,r),o)}var Bt=(o,e)=>[0,1,2].map(t=>o[t]*e[0]+o[4+t]*e[1]+o[8+t]*e[2]+o[12+t]),Ve=o=>Float32Array.of(1,0,0,0,0,-1,0,0,0,0,1,0,0,2*o,0,1);var R=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
`,$=`${R}
uniform vec3 u_ahead;
uniform vec3 u_side;
uniform vec3 u_over;
uniform float u_deep;
out vec2 v_spot;
out vec3 v_ray;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  v_spot = p * 0.5 + 0.5;
  v_ray = u_ahead + u_side * p.x + u_over * p.y;
  gl_Position = vec4(p, u_deep, 1.0);
}`,H=`
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
/** Un semis r\xE9gulier qui change \xE0 chaque image : le grain dispara\xEEt quand on les m\xE9lange. */
float speckle(vec2 at, float frame) { return fract(52.9829189 * fract(dot(at + 5.588238 * frame, vec2(0.06711056, 0.00583715)))); }`,K=`
uniform vec3 u_zenith;
uniform vec3 u_middle;
uniform vec3 u_horizon;
uniform vec3 u_glow;
/** Vers le soleil, m\xEAme couch\xE9. */
uniform vec3 u_sunWay;
/** Soleil bas (0 \xE0 1), ciel couvert, brouillard, \xE9toiles. */
uniform vec4 u_air;
vec3 skyAt(vec3 ray) {
  float rise = max(ray.y, 0.0);
  float toSun = max(0.0, dot(normalize(ray.xz + 1e-5), normalize(u_sunWay.xz + 1e-5)));
  float mu = max(0.0, dot(ray, u_sunWay));
  float clear = 1.0 - u_air.y;
  float warm = pow(toSun, 2.4) * mix(0.18, 0.92, u_air.x) * mix(0.25, 1.0, clear);
  vec3 edge = mix(u_horizon, u_glow, warm);
  // La lueur du couchant monte dans le ciel du c\xF4t\xE9 du soleil, et reste au ras de l'horizon \xE0 l'oppos\xE9.
  vec3 half_ = mix(u_middle, u_glow, warm * u_air.x * 0.16);
  vec3 sky = mix(edge, half_, smoothstep(0.0, 0.17, rise));
  sky = mix(sky, u_zenith, smoothstep(0.07, 0.46, rise));
  sky += u_glow * (0.16 * pow(mu, 8.0) + 0.50 * pow(mu, 70.0)) * mix(0.55, 1.0, u_air.x) * clear;
  return mix(sky, edge, u_air.z * 0.92);
}`,Vt=`${R}
in vec2 v_spot;
out vec4 color;
const float SIZE = 64.0;
vec3 pick(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
  q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u);
  return -1.0 + 2.0 * vec3(q) * (1.0 / float(0xffffffffu));
}
float bumps(vec3 x, float freq) {
  vec3 p = floor(x), w = fract(x);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  float v[8];
  for (int i = 0; i < 8; i++) {
    vec3 c = vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1));
    v[i] = dot(pick(mod(p + c, freq)), w - c);
  }
  return mix(mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y), mix(mix(v[4], v[5], u.x), mix(v[6], v[7], u.x), u.y), u.z);
}
float bubbles(vec3 uv, float freq) {
  vec3 id = floor(uv), p = fract(uv);
  float near = 10.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z));
    vec3 h = pick(mod(id + o, freq)) * 0.5 + 0.5;
    vec3 d = p - (h * 0.86 + o + 0.07);
    near = min(near, dot(d, d));
  }
  return 1.0 - sqrt(near);
}
float spread(float v, float a, float b, float c, float d) { return c + (v - a) / (b - a) * (d - c); }
void main() {
  vec2 at = floor(v_spot * SIZE * 8.0);
  vec2 tile = floor(at / SIZE);
  vec3 p = vec3(mod(at, SIZE) + 0.5, tile.y * 8.0 + tile.x + 0.5) / SIZE;
  float soft = 0.0, size = 1.0, total = 0.0, freq = 4.0;
  for (int i = 0; i < 4; i++) { soft += size * bumps(p * freq, freq); total += size; freq *= 2.0; size *= 0.55; }
  soft = clamp(soft / total * 1.5 * 0.5 + 0.5, 0.0, 1.0);
  float a = bubbles(p * 4.0, 4.0), b = bubbles(p * 8.0, 8.0), c = bubbles(p * 16.0, 16.0);
  float g = a * 0.66 + b * 0.24 + c * 0.10;
  float mixed = clamp(spread(soft, g - 1.0, 1.0, 0.0, 1.0), 0.0, 1.0);
  color = clamp(vec4(mix(soft, mixed, 0.45), g, b * 0.68 + c * 0.32, c), 0.0, 1.0);
}`,Nt=`${R}
in vec2 v_spot;
out vec4 color;
vec2 pick(vec2 p) {
  uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u);
  q = (q.x ^ q.y) * uvec2(1597334673u, 3812015801u);
  return vec2(q) * (1.0 / float(0xffffffffu));
}
float bumps(vec2 x, float freq) {
  vec2 p = floor(x), w = fract(x), u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  float a = dot(pick(mod(p, freq)) * 2.0 - 1.0, w), b = dot(pick(mod(p + vec2(1, 0), freq)) * 2.0 - 1.0, w - vec2(1, 0));
  float c = dot(pick(mod(p + vec2(0, 1), freq)) * 2.0 - 1.0, w - vec2(0, 1)), d = dot(pick(mod(p + 1.0, freq)) * 2.0 - 1.0, w - 1.0);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float soft(vec2 p, float freq) { float v = 0.0, s = 1.0; for (int i = 0; i < 5; i++) { v += s * bumps(p * freq, freq); freq *= 2.0; s *= 0.5; } return v; }
/** Des rides : le bruit est pli\xE9, les cr\xEAtes deviennent fines. */
float ripples(vec2 p) {
  vec2 bend = vec2(soft(p + 0.13, 4.0), soft(p + 0.57, 4.0)) * 0.05;
  float v = 0.0, s = 1.0, freq = 6.0;
  for (int i = 0; i < 4; i++) { v += s * (1.0 - abs(bumps((p + bend) * freq, freq)) * 2.4); freq *= 2.0; s *= 0.46; }
  return v;
}
/** Le bord des cellules, comme un filet d'\xE9cume. */
float net(vec2 uv, float freq) {
  uv += vec2(soft(uv / freq + 0.31, 8.0), soft(uv / freq + 0.77, 8.0)) * 0.9;
  vec2 id = floor(uv), p = fract(uv);
  float a = 9.0, b = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 o = vec2(float(x), float(y));
    float d = length(p - (pick(mod(id + o, freq)) * 0.9 + o));
    if (d < a) { b = a; a = d; } else b = min(b, d);
  }
  return b - a;
}
void main() {
  float e = 1.0 / 512.0;
  float h = ripples(v_spot);
  vec2 slope = vec2(ripples(v_spot + vec2(e, 0.0)) - h, ripples(v_spot + vec2(0.0, e)) - h) / e * 0.012;
  float foam = (1.0 - smoothstep(0.0, 0.20, net(v_spot * 9.0, 9.0))) * 0.75 + (1.0 - smoothstep(0.0, 0.16, net(v_spot * 21.0 + 3.0, 21.0))) * 0.5;
  color = vec4(clamp(slope * 0.5 + 0.5, 0.0, 1.0), clamp(foam, 0.0, 1.0), clamp(soft(v_spot, 5.0) * 0.8 + 0.5, 0.0, 1.0));
}`,de=`
/** Port\xE9e de la vue (m\xE8tres), force du brouillard au sol. */
uniform vec2 u_haze;
vec3 hazed(vec3 seen, vec3 ray, float far, float up) {
  vec3 flatRay = normalize(vec3(ray.x, max(ray.y, 0.0) * 0.6 + 0.035, ray.z));
  float thick = 1.0 - exp(-pow(far / u_haze.x, 1.25));
  // Le brouillard est pos\xE9 au sol : on compte ce qu'il y en a le long du regard, entre l'\u0153il et la chose.
  float a = max(up - ray.y * far, 0.0) / 70.0, b = max(up, 0.0) / 70.0;
  float mean = abs(b - a) < 0.02 ? exp(-a) : (exp(-a) - exp(-b)) / (b - a);
  float ground = 1.0 - exp(-far * u_haze.y * mean);
  return mix(seen, skyAt(flatRay), clamp(1.0 - (1.0 - thick) * (1.0 - ground), 0.0, 1.0));
}`;var Ut=`${R}
uniform mat4 u_look;
uniform vec3 u_eye;
uniform vec3 u_right;
uniform vec3 u_up;
/** Chemin d\xE9j\xE0 parcouru par ce qui tombe, puis sa vitesse vue de l'\u0153il. */
uniform vec3 u_fallen;
uniform vec3 u_fast;
/** C\xF4t\xE9 de la bo\xEEte, taille d'une goutte, longueur d'un trait (secondes), taille d'un pixel \xE0 un m\xE8tre. */
uniform vec4 u_box;
/** 0 : pluie, 1 : neige, 2 : flocons tout pr\xE8s de l'objectif, 3 : \xE9claboussures. */
uniform float u_kind;
uniform float u_time;
uniform vec4 u_spot;
uniform vec4 u_path;
uniform vec3 u_front;
uniform vec3 u_frontWay;
uniform vec3 u_beam;
out vec2 v_corner;
out vec4 v_color;
uniform vec3 u_color;
uniform vec3 u_light;
uniform vec3 u_lightColor;
${H}
void main() {
  float id = float(gl_InstanceID);
  vec3 seed = vec3(hash(vec2(id, 1.7)), hash(vec2(id, 5.3)), hash(vec2(id, 9.1)));
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  v_corner = corner;
  float side = u_box.x;
  if (u_kind > 2.5) {
    // Une petite couronne l\xE0 o\xF9 la goutte tombe, sur la route ou sur l'eau.
    float life = u_time * 2.6 + seed.y * 7.0, beat = fract(life), turn = floor(life);
    vec2 s = vec2(hash(vec2(id, turn)), hash(vec2(id + 0.5, turn))) - 0.5;
    vec3 at = u_spot.xyz + vec3(s.x * u_path.x, 0.0, s.y * u_path.y);
    at.xz = u_spot.xz + vec2(u_path.z * s.x * u_path.x - u_path.w * s.y * u_path.y, u_path.w * s.x * u_path.x + u_path.z * s.y * u_path.y);
    float size = u_box.y * (0.4 + beat);
    at += u_right * corner.x * size + vec3(0.0, 1.0, 0.0) * (corner.y * 0.5 + 0.5) * size * 0.9;
    v_color = vec4(u_color, (1.0 - beat) * 0.55);
    gl_Position = u_look * vec4(at, 1.0);
    return;
  }
  vec3 at = seed * side + u_fallen * (u_kind > 0.5 ? 0.75 + 0.5 * seed.y : 0.9 + 0.2 * seed.y);
  if (u_kind > 0.5) at += vec3(sin(u_time * (0.6 + seed.x) + seed.z * 40.0), 0.0, cos(u_time * (0.5 + seed.z) + seed.x * 40.0)) * side * 0.022;
  at = mod(at - u_eye, side) - side * 0.5;
  float far = length(at);
  vec3 eye = -at / max(far, 1e-3);
  float edge = 1.0 - smoothstep(side * 0.34, side * 0.5, far);
  float size = u_box.y * (0.65 + 0.7 * seed.x), least = far * u_box.w, wide = max(size, least);
  float faint = size / wide;
  vec3 p = at + u_eye;
  if (u_kind < 0.5) {
    vec3 along = u_fast * u_box.z * (0.8 + 0.4 * seed.x);
    vec3 across = normalize(cross(normalize(along), eye) + 1e-5);
    p += along * corner.y * 0.5 + across * corner.x * wide;
    faint *= 0.55;
  } else {
    // Un flocon trop proche est flou : plus large et plus p\xE2le.
    float blur = u_kind > 1.5 ? 1.0 : smoothstep(side * 0.09, side * 0.03, far);
    wide *= 1.0 + blur * 1.6;
    faint *= mix(1.0, 0.34, blur);
    p += (u_right * corner.x + u_up * corner.y) * wide;
  }
  vec3 q = p - u_front;
  float a = max(dot(q, u_frontWay), 0.0), s = length(q - u_frontWay * a);
  vec3 lit = u_beam * exp(-a / 22.0) * exp(-s * s / (1.0 + a * a * 0.07)) * step(0.0, dot(q, u_frontWay));
  float glow = 0.35 + 1.5 * pow(max(0.0, dot(-eye, u_light)), 5.0);
  v_color = vec4(u_color + u_lightColor * glow * 0.6 + lit * 0.8, faint * edge * smoothstep(side * 0.012, side * 0.05, far));
  gl_Position = u_look * vec4(p, 1.0);
}`,It=`${R}
in vec2 v_corner;
in vec4 v_color;
out vec4 color;
uniform float u_kind;
void main() {
  float body;
  if (u_kind < 0.5) body = (1.0 - v_corner.x * v_corner.x) * (1.0 - v_corner.y * v_corner.y);
  else if (u_kind < 1.5) body = 1.0 - smoothstep(0.35, 1.0, length(v_corner));
  else if (u_kind < 2.5) { float r = length(v_corner); body = (1.0 - smoothstep(0.82, 1.0, r)) * (0.62 + 0.38 * smoothstep(0.4, 0.95, r)); }
  else { vec2 p = vec2(v_corner.x, v_corner.y * 0.5 + 0.5); float bow = abs(p.y - 0.75 * p.x * p.x - 0.05); body = (1.0 - smoothstep(0.0, 0.22, bow)) * (1.0 - smoothstep(0.7, 1.0, abs(p.x))); }
  float a = body * v_color.a;
  if (a < 0.003) discard;
  color = vec4(v_color.rgb * a, a);
}`;var sr=3200,Ot=3600,ir=46,nr=420,xe={rain:11,snow:1.35},Ne=class{constructor(e){h(this,"gl",e);h(this,"pass");h(this,"empty");this.pass=new L(e,Ut,It),this.empty=e.createVertexArray()}draw(e,t,s,r){let{gl:a,pass:i}=this,{mood:n,eye:l,time:u,size:p,level:c,common:m,look:f,yaw:d}=e,[_,v]=n.fall;if(_<.02&&v<.02)return;let b=Math.pow(2,Math.round(Math.log2(p/8))),x=32*b,w=[n.storm*3*b,0,1.6*b],A=[Math.cos(d)*e.speed,0,Math.sin(d)*e.speed];a.enable(a.BLEND),a.blendFuncSeparate(a.ONE,a.ONE_MINUS_SRC_ALPHA,a.ZERO,a.ONE_MINUS_SRC_ALPHA),a.depthMask(!1),a.bindVertexArray(this.empty),i.use({u_front:[0,-1e4,0],u_frontWay:[1,0,0],u_beam:[0,0,0]},m,r??{},{u_look:f,u_right:l.right,u_up:l.up,u_time:u});let M=O(C(n.high,.72),n.middle,.16),y=(g,T,E,V,W,I,Z)=>{let X=[w[0]*u*.3-t.way,-E*u,w[2]*u*.3];i.set({u_kind:g,u_fallen:X.map(le=>le%(V*20)),u_fast:[w[0]*.3-A[0],-E,w[2]*.3-A[2]],u_box:[V,W,I,.9/e.height],u_color:C(M,Z)}),a.drawArraysInstanced(a.TRIANGLE_STRIP,0,4,Math.round(T*F(.35,1,c.crowd)))};if(_>=.02){let g=F(.35,1,Math.min(1,_));y(0,sr*g,xe.rain*b,x,.0055*b,.042,1),y(0,260*g,xe.rain*b,x/4,.004*b,.03,1.1),s&&(i.set({u_kind:3,u_box:[x,.05*b,0,0],u_color:C(M,1.1),u_spot:[...s.at,0],u_path:[s.along,s.across,Math.cos(d),Math.sin(d)]}),a.drawArraysInstanced(a.TRIANGLE_STRIP,0,4,Math.round(nr*g*c.crowd)))}if(v>=.02){let g=F(.3,1,Math.min(1,v));y(1,Ot*g,xe.snow*b,x,.042*b,0,1.75),y(1,Ot/3*g,xe.snow*b*.9,x/2,.022*b,0,1.75),y(2,ir*g,xe.snow*b*.6,x/4,.024*b,0,1.5)}a.bindVertexArray(null),a.depthMask(!0),a.disable(a.BLEND)}destroy(){this.pass.destroy(),this.gl.deleteVertexArray(this.empty)}};var P={sea:{deep:"#0A5E74",shallow:"#27B7B4",foam:"#F4FCFF"},land:{meadow:"#86A85A",meadowDry:"#CDB873",field:"#E0C272",forest:"#2F6B45",earth:"#B08E68",rock:"#8D8390",rockLight:"#B9A9A4",snow:"#F2F7FD",wall:"#F1E4D0",roof:"#C9553B"},way:{asphalt:"#4A505C",mark:"#F7F4EF",verge:"#B9A585",ballast:"#8E8078",sleeper:"#6B5647",rail:"#A9A6A8",post:"#EDE7DC",pole:"#7C8A92"},trees:{fir:"#2C6B4C",firLight:"#4C935A",leaf:"#4F8748",leafLight:"#93B85A",autumn:"#E0954A",trunk:"#7A5238",bush:"#6FA64E"},flowers:["#F2603F","#FFC94A","#F7F4EF","#E58AB4"],below:{day:"#2F9FB4",night:"#0A2036"},flare:{low:"#FFB06A",high:"#FFF3DC"},moon:"#E6EDFF",moonlight:"#BCCBF2",beam:"#FFE1A6",grade:{day:{shade:"#F0F7FF",light:"#FFFDF8"},low:{shade:"#EDE6FF",light:"#FFF6EA"},night:{shade:"#E2EBFF",light:"#FFFAF0"}}};function Gt(o,e,t,s,r,a,i){let n=31;for(let l=0;l<8;l++){let u=l&1?r:e,p=l&2?a:t,c=l&4?i:s,m=o[0]*u+o[4]*p+o[8]*c+o[12],f=o[1]*u+o[5]*p+o[9]*c+o[13],d=o[3]*u+o[7]*p+o[11]*c+o[15];if(n&=(m<-d?1:0)|(m>d?2:0)|(f<-d?4:0)|(f>d?8:0)|(d<0?16:0),!n)return!0}return!1}var z=4096,te=256,pe=z/te,j=16384,nt=Math.PI*2/z,qt=[[2,58,.4],[5,15,2.1],[9,5.5,4]],Wt=[[1,5,.6],[3,2.6,1.9]],Ht=(o,e)=>o.reduce((t,[s,r,a])=>t+r*Math.sin(s*nt*e+a),0),Xt=(o,e)=>o.reduce((t,[s,r,a])=>t+r*s*nt*Math.cos(s*nt*e+a),0),ie=o=>Ht(qt,o),ge=o=>Xt(qt,o),me=o=>Ht(Wt,o),$t=o=>Xt(Wt,o);function D(o,e){let t=Math.imul(o|0,374761393)+Math.imul(e|0,668265263);return t=Math.imul(t^t>>>13,1274126177),((t^t>>>16)>>>0)/4294967296}function Ue(o,e,t,s=0){let[r,a]=[Math.floor(o),Math.floor(e)],[i,n]=[o-r,e-a],[l,u]=[i*i*i*(i*(i*6-15)+10),n*n*n*(n*(n*6-15)+10)],p=(c,m)=>D(((r+c)%t+t)%t,a+m+s*977);return F(F(p(0,0),p(1,0),l),F(p(0,1),p(1,1),l),u)}function we(o,e,t,s,r,a=z){let[i,n,l]=[0,1,0];for(let u=0;u<r;u++)i+=n*Ue(o/t,e/t,a/t,s+u),l+=n,n*=.5,t/=2;return i/l}var ee={from:1050,to:2500,near:30,wide:520},it=me(1750)-4.2;function Oe(o,e){let t=Math.abs(e),s=e<0?40:0,r=me(o),a=k(7,46,t)*(we(o,e,128,s+3,3)-.42)*9,n=k(22,1e3,t)*(16+150*Math.max(0,we(o,e,1024,s+9,4)-.28)),l=-.55*k(5.6,7.4,t)*(1-k(8.5,13,t)),u=r-.1+l+a+n+Math.pow(t/1250,1.6)*60;if(!(e<0&&o>ee.from&&o<ee.to&&t>14))return{y:u,water:-50};let c=k(ee.from,ee.from+330,o)*(1-k(ee.to-330,ee.to,o)),m=(we(o,e,256,77,3)-.5)*70,f=k(ee.near-12,ee.near+60,t+m*.35)*(1-k(ee.wide-170,ee.wide,t+m));return u=F(u,it-7,c*f),{y:Math.max(u,it),water:it-u}}function Ie(o,e){return k(.44,.58,we(o,e,512,e<0?140:100,3))*k(11,26,Math.abs(e))}function lt(o,e,t){let s=t<0?300:200,[r,a,i,n,l]=[0,1,4096,1,0],u=(we(o,e,2048,s+50,2,j)-.5)*900;for(let c=0;c<6;c++){let m=1-Math.abs(Ue((o+u)/i,(e+u*.6)/i,j/i,s+c)*2-1),f=m*m*n;r+=f*a,l+=a,n=Math.min(1,f*1.7+.12),a*=.52,i/=2}return-40+k(1050,2600,e)*(e*.024+Math.min(1500,50+e*.17)*Math.pow(r/l,1.15)*1.5)}var ut=["fir","round","bush","tuft","house","post","sleeper"];function Kt(o,e){let t=Object.fromEntries(ut.map(a=>[a,Array.from({length:pe},()=>[])])),s=(a,i,n,l,u,p=0)=>{let{y:c,water:m}=Oe(i,n);m>-.4||t[a][Math.floor(i/te)%pe].push({x:i,y:c-p,z:ie(i)+n,size:l,turn:D(u,5)*6.283,tint:D(u,6)})},r=0;for(let a=2;a<z;a+=5.2){for(let i=0;i<12;i++){r++;let l=(D(r,1)<.5?-1:1)*(o+5+Math.pow(D(r,2),1.9)*330),u=a+(D(r,3)-.5)*6;if(u<0||u>=z)continue;let p=Ie(u,l),c=D(r,4),m=Math.abs(l);if(c<p*.95){let f=Ue(u/128,l/128,z/128,500)+(D(r,7)-.5)*.5>.42;s(f?"fir":"round",u,l,(f?11:8)*(.75+.6*D(r,8)),r,.25)}else c<.07&&m>o+6?s("round",u,l,7.5*(.8+.5*D(r,8)),r,.2):c<.16&&s("bush",u,l*(m<90?1:.4),1.3+1.5*D(r,8),r,.15)}for(let i=0;i<7;i++){r++;let n=(D(r,1)<.5?-1:1)*(300+720*Math.pow(D(r,2),1.25)),l=a+(D(r,3)-.5)*6;if(l<0||l>=z||D(r,4)>Ie(l,n)*.96+.015)continue;let u=Ue(l/128,n/128,z/128,500)>.44;s(u?"fir":"round",l,n,(u?15:12)*(.8+.5*D(r,8)),r,.6)}for(let i=0;i<110;i++){r++;let n=(D(r,1)<.5?-1:1)*(o+.6+Math.pow(D(r,2),1.5)*34),l=a+(D(r,3)-.5)*5;l>=0&&l<z&&s("tuft",l,n,.45+.55*D(r,8),r,.04)}}for(let[a,i,n]of[[430,78,8],[900,-120,7],[2780,-96,9],[3320,105,7],[3900,-150,6]])for(let l=0;l<n;l++)r++,s("house",a+(D(r,1)-.5)*190,i+(D(r,2)-.5)*66,9+4*D(r,3),r,.3);if(e){let a=z/5120;for(let i=.3;i<z;i+=a)t.sleeper[Math.floor(i/te)].push({x:i,y:me(i),z:ie(i),size:1,turn:Math.atan(ge(i)),tint:D(r++,6)})}else for(let a=12;a<z;a+=32)for(let i of[-1,1])s("post",a,i*(o+.45),1.05,r++,.05);for(let a of["fir","round","bush","tuft"])for(let i of t[a])i.sort((n,l)=>n.tint-l.tint||n.x-l.x).forEach((n,l)=>n.tint=D(l,9));for(let a of["fir","round","bush"])t[a]=t[a].map((i,n)=>i.filter(l=>t.house[n].every(u=>Math.hypot(u.x-l.x,u.z-l.z)>11)));return t}var ne=[{height:28,zenith:"#1F7FD0",middle:"#6FC3EE",horizon:"#D6F3F8",glow:"#FFF6DC",sun:"#FFF3DC",sky:"#A9C9DD",ground:"#94897A",veil:"#FFFFFF",veiled:0,cloud:"#FFFFFF",lit:0,stars:0},{height:13,zenith:"#2A82CC",middle:"#7FC4E8",horizon:"#E4F2EA",glow:"#FFE9B4",sun:"#FFEBC8",sky:"#A8C4DA",ground:"#98897A",veil:"#FFF3D6",veiled:.02,cloud:"#FFFDF8",lit:0,stars:0},{height:6,zenith:"#3E82C0",middle:"#A6C4D8",horizon:"#FFE3B4",glow:"#FFC76A",sun:"#FFD59A",sky:"#A6B6D0",ground:"#98806A",veil:"#FFB45E",veiled:.1,cloud:"#FFEBD2",lit:.12,stars:0},{height:.5,zenith:"#3B5AA0",middle:"#C98AA8",horizon:"#FFA56A",glow:"#FF7A45",sun:"#FFA469",sky:"#8C89B4",ground:"#80604F",veil:"#E8784E",veiled:.17,cloud:"#FFC2A4",lit:.6,stars:0},{height:-4,zenith:"#1F2F6B",middle:"#6E5AA4",horizon:"#E58A86",glow:"#F0607A",sun:"#B98AA8",sky:"#6D74AE",ground:"#4A4066",veil:"#5A3F7E",veiled:.24,cloud:"#C08CAC",lit:1,stars:.3},{height:-9,zenith:"#0B1843",middle:"#1F3272",horizon:"#4A60A6",glow:"#5A5FA6",sun:"#8FA4E0",sky:"#4F62A2",ground:"#27315A",veil:"#1A2358",veiled:.16,cloud:"#6F7FB4",lit:1,stars:.85},{height:-16,zenith:"#050D26",middle:"#101F4E",horizon:"#2A4585",glow:"#2E4585",sun:"#8198DA",sky:"#46589A",ground:"#1D274C",veil:"#0C1540",veiled:.1,cloud:"#5C6DA6",lit:1,stars:1}],ct={day:"#B9C6CE",night:"#2B3550",rain:"#DCEBF4",snow:"#FFFFFF"},Yt={left:"#FF3B3B",right:"#36E27A",white:"#FFFFFF",front:"#FFE9B0",back:"#FF4530",trail:"#FFFFFF",foam:"#F4FCFF"};function jt(o){let e=ne.length-1;if(o>=ne[0].height)return ne[0];if(o<=ne[e].height)return ne[e];let t=ne.findIndex(n=>n.height<=o),[s,r]=[ne[t-1],ne[t]],a=(s.height-o)/(s.height-r.height),i={};for(let[n,l]of Object.entries(s)){let u=r[n];i[n]=typeof l=="number"?l+(u-l)*a:Ee(l,u,a)}return i}function Ee(o,e,t){let[s,r]=[o,e].map(i=>parseInt(i.slice(1),16)),a=i=>Math.round((s>>i&255)+((r>>i&255)-(s>>i&255))*t);return`#${(a(16)<<16|a(8)<<8|a(0)).toString(16).padStart(6,"0")}`}function S(o){let e=parseInt(o.slice(1),16);return[16,8,0].map(t=>Math.pow((e>>t&255)/255,2.2))}var Ge={side:148,height:10.5};function mt({sun:o,sunSide:e,sky:t,above:s,vehicle:r}){let a=t??At,i=jt(o),n=r==="plane"?1-s:1,l=Math.max(a.rain,a.snow*.9),u=k(.42,.96,Math.max(a.clouds,l>.05?.74+l*.2:0))*n,p=a.fog*n,c=Ee(ct.night,ct.day,k(-8,7,o)),m=(ue,be)=>S(Ee(ue,c,se(be*u))),f=1-k(5,21,Math.abs(o+.5)),d=1-k(-9,3,o),_=k(-5.2,1.5,o),v=k(-6,-11,o),b=ce(e,o),x=ce(e+Ge.side,Ge.height),w=1-u*(.8-.1*f),A=C(S(i.sun),F(1.25,1.45,f)*_*w),M=v>0&&_<=0,y=M?x:ce(e,Math.max(o,r==="plane"?1.2:r==="boat"?2.2:8)),g=M?C(S(P.moonlight),.42*v*(1-u*.75)):A,T=m(i.zenith,.86),E=m(i.middle,.84),V=J(m(i.horizon,.74),C(E,1.12),.5*(1-f)*(1-d)*(1-u)),W=C(m(i.glow,.8),1+.35*f),I=Math.max(a.rain,a.storm*.8),Z=1+1.15*Math.min(1,a.snow*1.4)*(1-d),X=m(i.sky,.45),le=C(J(X,E,.42),F(.84,.66,f)*F(1,r==="plane"?.5:.8,d)),rt=F(1,r==="plane"?.42:.72,d),De=C(J(J(T,E,F(.4,.26,f)),X,.3),Z*(F(.62,.72,f)-.16*I)*rt*(r==="plane"?1+.42*(1-f)*(1-d)*(1-u):1)),q=(1-u*.96)*(1-p*.9),ve=P.grade,Se=ue=>{let be=J(S(ve.day[ue]),S(ve.low[ue]),f*(1-v));return J(be,S(ve.night[ue]),d)};return{sunWay:b,light:y,lightColor:g,shadow:se((M?.85:1)*(1-u*.86)*(1-p*.8)),zenith:T,middle:E,horizon:V,glow:W,air:[f,u,p,i.stars*(1-u)],disc:C(J(S(P.flare.low),[1,1,1],F(.85,.72,f)),16*k(-3.5,0,o)),moonWay:x,moon:C(S(P.moon),1.5*v),deep:De,high:le,cover:a.clouds,thick:1+I*.8+a.storm*.4,veil:.75*(1-u)*(1-p)*k(.02,.3,.12+a.clouds),lit:[Math.max(i.lit,.75*Math.max(l,p)*n),i.lit*F(.18,1,d*d)],fall:[a.rain*n,a.snow*n],storm:a.storm,haze:[F(17e3,7600,Math.max(u*.7,l*n)),4e-5+f*16e-5+p*p*.012+p*8e-4+l*n*18e-5],exposure:F(F(1.02,.96,f),r==="plane"?1.05:1.22,d)*(1+.24*l*n*(1-d)),bloom:F(.15,.4,d),flare:C(J(S(P.flare.high),S(P.flare.low),f),q*k(-1.5,2.5,o)),rays:C(J(S(P.flare.high),S(i.glow),f),F(.12,.3,f)*(1-p*.6)*(1-u*.45)*k(-4,1,o)),shadeTint:Se("shade"),lightTint:Se("light"),floor:C(S(Ee(P.below.day,P.below.night,d)),.5),dark:d,snowy:k(.08,.4,a.snow)*n}}var qe=8,N={trunk:0,leaf:1,wall:2,roof:3,glass:4,mark:5,wood:6},re=class{constructor(){h(this,"points",[]);h(this,"order",[])}point(e,t,s,r){return this.points.push(...e,...fe(t),s,r),this.points.length/qe-1}face(e,t,s){this.order.push(e,t,s)}quad(e,t,s,r=[1,1,1,1]){let[a,i,n,l]=e.map((u,p)=>this.point(u,t,r[p],s));this.order.push(a,i,n,a,n,l)}box([e,t,s],[r,a,i],n,l=.5){let u=[l,l,1,1];this.quad([[e,t,i],[r,t,i],[r,a,i],[e,a,i]],[0,0,1],n,u),this.quad([[r,t,s],[e,t,s],[e,a,s],[r,a,s]],[0,0,-1],n,u),this.quad([[r,t,i],[r,t,s],[r,a,s],[r,a,i]],[1,0,0],n,u),this.quad([[e,t,s],[e,t,i],[e,a,i],[e,a,s]],[-1,0,0],n,u),this.quad([[e,a,i],[r,a,i],[r,a,s],[e,a,s]],[0,1,0],n)}trunk(e,t,s){let r=[0,1].map(a=>Array.from({length:s+1},(i,n)=>{let l=n/s*Math.PI*2,u=e*(1-.35*a);return this.point([Math.cos(l)*u,a*t,Math.sin(l)*u],[Math.cos(l),.1,Math.sin(l)],.55+.1*a,N.trunk)}));for(let a=0;a<s;a++)this.order.push(r[0][a],r[1][a],r[0][a+1],r[0][a+1],r[1][a],r[1][a+1])}blob(e,t,s,r,a){let i=[];for(let n=0;n<=s;n++){let l=n/s*Math.PI,u=[];for(let p=0;p<=r;p++){let c=p%r/r*Math.PI*2+n*.4,m=[Math.sin(l)*Math.cos(c),Math.cos(l),Math.sin(l)*Math.sin(c)],f=n===0||n===s?1:.86+.3*D(p%r+a*31,n+a),d=[e[0]+m[0]*t[0]*f,e[1]+m[1]*t[1]*f,e[2]+m[2]*t[2]*f],_=Math.min(1,.34+.4*(m[1]*.5+.5)+.63*Math.hypot(d[0],d[2]));u.push(this.point(d,[m[0]+d[0]*.8,m[1]+.15,m[2]+d[2]*.8],_,N.leaf))}i.push(u)}for(let n=0;n<s;n++)for(let l=0;l<r;l++)this.order.push(i[n][l],i[n][l+1],i[n+1][l],i[n+1][l],i[n][l+1],i[n+1][l+1])}build(){return{points:Float32Array.from(this.points),order:Uint16Array.from(this.order)}}};function Zt(o,e){let t=new re;t.trunk(.028,.3,5);for(let s=0;s<o;s++){let r=s/(o-1),a=F(.27,.075,Math.pow(r,.85)),i=F(.13,.8,r),n=t.point([0,Math.min(1,i+F(.36,.21,r)),0],[0,1,0],F(.42,1,r),N.leaf),l=t.point([0,i+.05,0],[0,-1,0],.12,N.leaf),u=[],p=e*2;for(let c=0;c<=p;c++){let m=c%p/p*Math.PI*2+s*.7,f=c%2===0,d=a*(f?1+.16*(D(c%p,s)-.5):.66);u.push(t.point([Math.cos(m)*d,i+(f?-.014:.032),Math.sin(m)*d],[Math.cos(m),f?.62:.4,Math.sin(m)],f?1:.52,N.leaf))}for(let c=0;c<p;c++)t.face(n,u[c+1],u[c]),t.face(l,u[c],u[c+1])}return t.build()}function Qt(o){let e=new re;return e.trunk(.045,.45,5),o?(e.blob([0,.7,0],[.27,.28,.27],6,10,1),e.blob([.19,.55,.06],[.2,.19,.2],5,9,2),e.blob([-.16,.52,.13],[.2,.18,.19],5,9,3),e.blob([-.03,.54,-.19],[.21,.19,.19],5,9,4)):e.blob([0,.62,0],[.33,.36,.33],4,7,1),e.build()}function lr(){let o=new re;return o.blob([0,.22,0],[.5,.36,.46],4,8,5),o.blob([.38,.13,.12],[.3,.24,.3],4,7,6),o.build()}function ur(){let o=new re;for(let e=0;e<9;e++){let t=e*2.4,[s,r]=[Math.cos(t),Math.sin(t)],a=.1+.22*D(e,71),i=.55+.45*D(e,72),n=.18+.25*D(e,73),l=.05,u=[s*.3,1,r*.3];o.face(o.point([s*a-r*l,0,r*a+s*l],u,.42,N.leaf),o.point([s*a+r*l,0,r*a-s*l],u,.42,N.leaf),o.point([s*(a+n),i,r*(a+n)],u,1,N.leaf))}return o.build()}function cr(){let o=new re,[e,t,s,r]=[.5,.36,.42,.8];o.box([-e,0,-t],[e,s,t],N.wall,.6);for(let a of[-1,1]){let i=[a,0,0];o.face(o.point([a*e,s,-t],i,1,N.wall),o.point([a*e,s,t],i,1,N.wall),o.point([a*e,r-.02,0],i,1,N.wall));let[n,l]=[.07,.09],u=l*(r-s)/t;o.quad([[-e-n,s-u,a*(t+l)],[e+n,s-u,a*(t+l)],[e+n,r,0],[-e-n,r,0]],[0,t,a*(r-s)],N.roof,[.8,.8,1,1]);let p=a*(t+.006);for(let m of[-.29,0,.29]){let f=m===0&&a>0,[d,_,v]=f?[.06,0,.27]:[.055,.15,.3];o.quad([[m-d,_,p],[m+d,_,p],[m+d,v,p],[m-d,v,p]],[0,0,a],f?N.trunk:N.glass)}let c=a*(e+.006);o.quad([[c,.42,-.06],[c,.42,.06],[c,.56,.06],[c,.56,-.06]],i,N.glass)}return o.box([.2,.6,-.17],[.29,.92,-.08],N.wall),o.build()}function mr(){let o=new re;return o.box([-.05,0,-.06],[.05,.74,.06],N.wall),o.box([-.052,.74,-.062],[.052,.9,.062],N.mark),o.box([-.05,.9,-.06],[.05,1,.06],N.wall),o.build()}function fr(){let o=new re;return o.box([-.15,-.1,-1.75],[.15,.045,1.75],N.wood),o.build()}function Jt(){let o=e=>[e,e];return{fir:[Zt(6,8),Zt(4,4)],round:[Qt(!0),Qt(!1)],bush:o(lr()),tuft:o(ur()),house:o(cr()),post:o(mr()),sleeper:o(fr())}}var eo={plane:[{at:[-.025,-.533,.04],color:"left",size:.11},{at:[-.025,.533,.04],color:"right",size:.11},{at:[-.5,0,.255],color:"white",size:.09},{at:[.02,0,.085],color:"left",size:.2,blink:!0},{at:[.17,-.12,-.055],color:"front",size:.16,low:!0},{at:[.17,.12,-.055],color:"front",size:.16,low:!0}],train:[{at:[.44,-.062,.125],color:"front",size:.17},{at:[.44,.062,.125],color:"front",size:.17}],coach:[{at:[.49,-.15,.135],color:"front",size:.19},{at:[.49,.15,.135],color:"front",size:.19},{at:[-.5,-.165,.2],color:"back",size:.13},{at:[-.5,.165,.2],color:"back",size:.13}],car:[{at:[.475,-.17,.26],color:"front",size:.24},{at:[.475,.17,.26],color:"front",size:.24},{at:[-.47,-.185,.22],color:"back",size:.17},{at:[-.47,.185,.22],color:"back",size:.17}],boat:[{at:[-.062,0,.585],color:"white",size:.13},{at:[.16,-.25,.21],color:"left",size:.11},{at:[.16,.25,.21],color:"right",size:.11}]},to=[{part:"body",back:0,half:.505,turned:!1},{part:"wagon",back:.896,half:.391,turned:!1},{part:"body",back:1.792,half:.505,turned:!0}];async function hr(o,e,t,s){let[r,a]=await Promise.all([fetch(`${e}/${t}.bin${s}`).then(f=>{if(!f.ok)throw new Error(`v\xE9hicule ${t} : ${f.status}`);return f.arrayBuffer()}),dr(`${e}/${t}.webp${s}`)]),i=new DataView(r).getUint32(4,!0),{points:n,reach:l,parts:u}=JSON.parse(new TextDecoder().decode(new Uint8Array(r,8,i))),p=8+i;if(o.isContextLost())return null;let c=o.createTexture();o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,c),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,o.RGBA,o.UNSIGNED_BYTE,a),o.generateMipmap(o.TEXTURE_2D),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR_MIPMAP_LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR);let m=o.createVertexArray();o.bindVertexArray(m),o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ELEMENT_ARRAY_BUFFER,new Uint8Array(r,p+n*16),o.STATIC_DRAW),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Uint8Array(r,p,n*16),o.STATIC_DRAW);for(let[f,d,_,v]of[[0,3,o.SHORT,0],[1,1,o.UNSIGNED_SHORT,6],[2,3,o.BYTE,8],[3,2,o.UNSIGNED_SHORT,12]])o.enableVertexAttribArray(f),o.vertexAttribPointer(f,d,_,!0,16,v);return{vao:m,image:c,reach:l,parts:u}}async function oo(o,e,t,s=""){let r=await hr(o,e,t,s);return r&&o.bindVertexArray(null),r}function dr(o){return new Promise((e,t)=>{let s=new Image;s.crossOrigin="anonymous",s.onload=()=>e(s),s.onerror=()=>t(new Error(`image ${o}`)),s.src=o})}var We={name:"BagaGang",wordmark:["Bag","a","Gang"],colors:{lagon:"#0A7E8C",lagonDeep:"#06606B",corail:"#F2603F",soleil:"#FFC94A",sable:"#F7F4EF",creme:"#FEF3E7",nuit:"#0B1418"},people:{skinLight:"#F2B48C",skinMedium:"#E7A579",skinDark:"#8A5136",hair:"#1B2A33",straw:"#F2D3A6",khaki:"#E9CFA6",navy:"#1F3B57",teal:"#2E7F86",tealDark:"#1E5F66",orange:"#E8693F",cream:"#FBF3E6"},packs:{coralLight:"#FF9A78",coralDeep:"#C9452A",lagoonLight:"#5CC4CC",nightLight:"#4E7BA3",nightDeep:"#0E2034",dawnTop:"#FFD977",dawnMiddle:"#FFC08A",dawnBottom:"#FEE3CB",dayTop:"#2FA3AF",nightMiddle:"#12283D",sunDeep:"#E09A1F",sandLight:"#F3DDBD",sandDeep:"#C79A62",gloss:"#FFFFFF"},fontFamily:"BagaGangFredoka"};var Xe={file:"fonts/fredoka.ttf",family:"BagaPlaque",weight:"600"},dt={plane:{finish:"light",at:[.06,.046,.25,.0625]},train:{finish:"sticker",at:[.03,.078,.28,.07]},coach:{finish:"dark",at:[.012,.122,.3,.075]},car:{finish:"sticker",at:[-.01,.265,.4,.1]},boat:{finish:"dark",at:[0,.142,.42,.105]}},{lagon:ro,corail:ft,soleil:ht,sable:ao}=We.colors,pr={light:[ro,ht,ft],dark:[ao,ft,ht],sticker:[ro,ht,ft]},He={width:1024,height:256};async function _r(o,e){try{let t=new FontFace(Xe.family,`url(${JSON.stringify(`${o}/${Xe.file}${e}`)})`);return document.fonts.add(await t.load()),Xe.family}catch{return"ui-rounded, system-ui, sans-serif"}}async function so(o,e,t,s,r){let a=await _r(s,r),i=document.createElement("canvas");Object.assign(i,He);let n=i.getContext("2d");if(!n||o.isContextLost())return null;let l=t===We.name?We.wordmark:[t],u=v=>n.font=`${Xe.weight} ${v}px ${a}`;u(200);let p=e==="sticker"?30:0,c=Math.min(210,200*(He.width-60-p*2)/n.measureText(t).width);u(c),n.textBaseline="alphabetic";let m=(He.width-n.measureText(t).width)/2,f=He.height*.5+c*.27;p&&(n.lineJoin="round",n.lineWidth=p*1.5,n.strokeStyle=ao,n.strokeText(t,m,f)),l.forEach((v,b)=>{n.fillStyle=pr[e][b],n.fillText(v,m,f),m+=n.measureText(v).width});let d=o.createTexture();o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,d),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,o.RGBA,o.UNSIGNED_BYTE,i),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o.generateMipmap(o.TEXTURE_2D),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR_MIPMAP_LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE);let _=o.getExtension("EXT_texture_filter_anisotropic");return _&&o.texParameterf(o.TEXTURE_2D,_.TEXTURE_MAX_ANISOTROPY_EXT,4),{texture:d,target:o.TEXTURE_2D}}var io=`
vec2 turnOf(vec3 d) { return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5); }`,no=`
uniform sampler2D u_detail;
uniform vec3 u_lightColor;
/** Voile de haute altitude : combien il y en a ; d\xE9calage. */
uniform vec3 u_veil;
vec3 withVeil(vec3 sky, vec3 ray) {
  if (u_veil.x <= 0.0 || ray.y < 0.015) return sky;
  vec2 at = ray.xz / (ray.y + 0.10) * 0.26 + u_veil.yz;
  float bend = textureLod(u_detail, at * 0.21, 0.0).a;
  float a = texture(u_detail, at * vec2(0.30, 1.25) + bend * 0.35).a;
  float b = texture(u_detail, at * vec2(0.9, 3.4) - bend * 0.5).a;
  float c = texture(u_detail, at * vec2(3.0, 9.0) + bend).a;
  float veil = smoothstep(0.50, 0.92, a * 0.62 + b * 0.30 + c * 0.16) * smoothstep(0.02, 0.22, ray.y);
  float mu = max(0.0, dot(ray, u_sunWay));
  vec3 lit = u_lightColor * (0.30 + 0.75 * pow(mu, 9.0)) + skyAt(vec3(ray.x, 0.12, ray.z)) * 0.55;
  return mix(sky, lit, veil * u_veil.x);
}`,lo=`${R}
in vec3 v_ray;
out vec4 color;
${H}${K}${no}
uniform vec3 u_disc;
uniform vec3 u_moonWay;
uniform vec3 u_moon;
uniform float u_time;
/** Un pixel, vu comme un angle. */
uniform float u_pixel;
float stars(vec3 ray, float cells, float share) {
  vec3 at = ray * cells, id = floor(at);
  float pick = hash3(id);
  if (pick < share) return 0.0;
  vec3 off = (vec3(hash3(id + 7.0), hash3(id + 13.0), hash3(id + 19.0)) - 0.5) * 0.7;
  float size = 0.10 + 0.16 * pow(fract(pick * 91.7), 5.0);
  float wide = max(size, u_pixel * cells * 0.75);
  float shine = 0.72 + 0.28 * sin(u_time * (0.6 + 2.0 * fract(pick * 37.0)) + pick * 400.0);
  return smoothstep(wide, wide * 0.15, length(fract(at) - 0.5 - off)) * (size * size) / (wide * wide) * (0.35 + 1.6 * pow(fract(pick * 17.3), 4.0)) * shine;
}
void main() {
  vec3 ray = normalize(v_ray);
  vec3 sky = skyAt(ray);
  float clear = 1.0 - u_air.y;
  if (u_air.w > 0.0 && ray.y > -0.02) {
    float night = u_air.w * clear * smoothstep(0.0, 0.16, ray.y);
    float band = exp(-pow(dot(ray, normalize(vec3(0.42, 0.55, -0.72))) * 3.4, 2.0));
    float dust = texture(u_detail, ray.xz * 0.9 + ray.y * 0.4).a * 0.6 + texture(u_detail, ray.zy * 2.3).a * 0.4;
    sky += vec3(0.30, 0.36, 0.62) * band * smoothstep(0.34, 0.86, dust) * 0.16 * night;
    sky += vec3(0.90, 0.94, 1.0) * (stars(ray, 95.0, 0.86) * 1.9 + stars(ray.zxy, 190.0, mix(0.92, 0.78, band)) * 0.9) * night;
  }
  vec4 seen = vec4(withVeil(sky, ray), 1.0);
  float near = acos(clamp(dot(ray, u_sunWay), -1.0, 1.0));
  // Un gros soleil de dessin anim\xE9, aplati au ras de l'horizon.
  float disc = 1.0 - smoothstep(0.021, 0.030, near);
  seen.rgb += u_disc * (disc + 0.09 * exp(-near * 18.0) + 0.016 * exp(-near * 5.0)) * clear;
  if (u_moon.r + u_moon.b > 0.0) {
    float far = acos(clamp(dot(ray, u_moonWay), -1.0, 1.0));
    float round_ = 1.0 - smoothstep(0.040, 0.040 + max(u_pixel * 1.5, 0.002), far);
    vec3 side = normalize(cross(u_moonWay, vec3(0.0, 1.0, 0.0)));
    vec2 at = vec2(dot(ray, side), dot(ray, cross(side, u_moonWay))) / 0.040;
    float spots = texture(u_detail, at * 0.16 + 0.37).a;
    float bulge = sqrt(max(0.0, 1.0 - dot(at, at)));
    seen.rgb = mix(seen.rgb, u_moon * (0.62 + 0.38 * bulge) * mix(1.0, 0.66, smoothstep(0.42, 0.62, spots)), round_ * clear);
    seen.rgb += u_moon * (0.09 * exp(-far * 13.0) + 0.05 * exp(-far * 3.5)) * clear;
  }
  color = seen;
}`,uo=`${R}
in vec2 v_spot;
in vec3 v_ray;
out vec4 color;
uniform sampler2D u_clouds;
uniform vec2 u_dot;
uniform vec2 u_haze;
/** Le brouillard pos\xE9 au sol passe aussi devant les nuages. */
uniform float u_misty;
${K}void main() {
  // Agrandie en gardant les bords nets : l'image des nuages est petite, ses pixels ne doivent pas se voir.
  vec2 at = v_spot / u_dot - 0.5, i = floor(at), f = at - i;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, a = (i - 0.5) * u_dot, b = (i + 0.5 + w2 / w12) * u_dot, c = (i + 2.5) * u_dot;
  vec4 all_ = texture(u_clouds, b) * w12.x * w12.y + texture(u_clouds, vec2(a.x, b.y)) * w0.x * w12.y + texture(u_clouds, vec2(c.x, b.y)) * w3.x * w12.y
    + texture(u_clouds, vec2(b.x, a.y)) * w12.x * w0.y + texture(u_clouds, vec2(b.x, c.y)) * w12.x * w3.y;
  color = max(all_ / (w12.x * w12.y + (w0.x + w3.x) * w12.y + w12.x * (w0.y + w3.y)), 0.0);
  color.a = min(color.a, 1.0);
  if (u_misty > 0.0) {
    vec3 ray = normalize(v_ray);
    float veil = 1.0 - exp(-u_haze.y * 70.0 / (max(ray.y, 0.0) + 0.012));
    color = vec4(mix(color.rgb, skyAt(normalize(vec3(ray.x, max(ray.y, 0.0) * 0.6 + 0.035, ray.z))), veil), color.a * (1.0 - veil));
  }
}`,co=`${R}
in vec2 v_spot;
out vec4 color;
${K}${no}
uniform sampler2D u_clouds;
uniform vec3 u_disc;
/** Ce qu'il y a sous l'horizon. */
uniform vec4 u_floor;
void main() {
  float a = (v_spot.x - 0.5) * 6.2831853, h = (v_spot.y - 0.5) * 3.14159265;
  vec3 ray = vec3(cos(h) * cos(a), sin(h), cos(h) * sin(a));
  vec4 cloud = texture(u_clouds, v_spot);
  vec3 sky = withVeil(skyAt(ray), ray) + u_disc * 0.16 * exp(-acos(clamp(dot(ray, u_sunWay), -1.0, 1.0)) * 9.0) * (1.0 - u_air.y);
  sky = sky * cloud.a + cloud.rgb;
  color = vec4(mix(sky, u_floor.rgb, u_floor.a * smoothstep(0.02, -0.05, ray.y)), 1.0);
}`,mo=o=>o.replace("in vec3 v_ray;","in vec2 v_spot;").replace("vec3 ray = normalize(v_ray);","float turn_ = (v_spot.x - 0.5) * 6.2831853, rise_ = (v_spot.y - 0.5) * 3.14159265; vec3 ray = vec3(cos(rise_) * cos(turn_), sin(rise_), cos(rise_) * sin(turn_));");var Ae=`
uniform sampler2DShadow u_shadows;
/** De la sc\xE8ne vers la carte des ombres : de pr\xE8s (le v\xE9hicule), puis de loin (le d\xE9cor). */
uniform mat4 u_shade0;
uniform mat4 u_shade1;
/** Combien les ombres comptent (le soleil derri\xE8re les nuages n'en fait presque plus). */
uniform float u_shadow;
float shadeIn(mat4 way, float tile, vec3 p, float soft) {
  vec3 q = (way * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  if (q.x < 0.01 || q.y < 0.01 || q.x > 0.99 || q.y > 0.99 || q.z > 1.0) return 1.0;
  float e = soft / float(textureSize(u_shadows, 0).y), lit = 0.0;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.283;
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  for (int i = 0; i < 5; i++) {
    float a = float(i) * 2.399963, r = sqrt((float(i) + 0.4) / 5.0) * e;
    vec2 o = spin * vec2(cos(a), sin(a)) * r;
    vec2 at = clamp(q.xy + o, 0.002, 0.998);
    lit += texture(u_shadows, vec3((at.x + tile) * 0.5, at.y, q.z));
  }
  return lit / 5.0;
}
float shadeAt(vec3 p, vec3 n) {
  if (u_shadow <= 0.0) return 1.0;
  float near = shadeIn(u_shade0, 0.0, p + n * 0.03, 2.2), wide = shadeIn(u_shade1, 1.0, p + n * 0.12, 1.6);
  return mix(1.0, min(near, wide), u_shadow);
}`,Fe=`
uniform sampler2D u_around;
${io}
vec3 aroundAt(vec3 d, float blur) { return textureLod(u_around, turnOf(d), blur).rgb; }`,fo=`${R}
layout(location = 0) in vec3 a_place;
layout(location = 1) in float a_open;
layout(location = 2) in vec3 a_normal;
layout(location = 3) in vec2 a_paint;
uniform float u_reach;
uniform mat4 u_model;
uniform mat4 u_look;
out vec3 v_place;
out vec3 v_world;
out vec3 v_normal;
out vec2 v_paint;
out float v_open;
out float v_flank;
void main() {
  // Le mod\xE8le a son avant en x, sa droite en y et son haut en z.
  v_place = a_place * u_reach;
  vec4 at = u_model * vec4(v_place.xzy, 1.0);
  v_world = at.xyz;
  v_normal = mat3(u_model) * a_normal.xzy;
  v_paint = a_paint;
  v_flank = a_normal.y;
  v_open = a_open;
  gl_Position = u_look * at;
}`,ho=`${R}
in vec3 v_place;
in vec3 v_world;
in vec3 v_normal;
in vec2 v_paint;
in float v_open;
/** De quel c\xF4t\xE9 regarde cette t\xF4le : 1 = \xE0 droite, \u22121 = \xE0 gauche. */
in float v_flank;
out vec4 color;
uniform sampler2D u_image;
/** Le nom, projet\xE9 \xE0 plat sur chaque flanc : milieu (avant, haut), largeur, hauteur ; largeur nulle : pas de nom. */
uniform sampler2D u_plate;
uniform vec4 u_plateAt;
uniform sampler2D u_detail;
uniform vec3 u_eye;
uniform vec3 u_light;
uniform vec3 u_lightColor;
/** Phares, vitres allum\xE9es. */
uniform vec2 u_lit;
uniform float u_headed;
/** Pluie, neige. */
uniform vec2 u_fall;
uniform float u_time;
uniform float u_back;
/** Longueur du v\xE9hicule, en m\xE8tres. */
uniform float u_size;
uniform vec2 u_top;
/** La nuit, une clart\xE9 venue de l'\u0153il : on lit encore les couleurs du flanc \xE0 l'ombre de la lune. */
uniform vec3 u_fill;
uniform float u_clip;
/** Dessin\xE9 \xE0 part pour un reflet : l'alpha dit o\xF9 il est. */
uniform float u_solid;
uniform vec3 u_snowColor;
${H}${K}${de}${Ae}${Fe}
const vec3 GLASS = vec3(0.043, 0.102, 0.173);
const vec3 LAMP = vec3(1.0, 0.886, 0.557);
const vec3 TAIL = vec3(0.839, 0.157, 0.157);
const vec3 METAL = vec3(0.525, 0.557, 0.573);
const vec3 RUBBER = vec3(0.227, 0.208, 0.196);
float is(vec3 seen, vec3 wanted) { return 1.0 - smoothstep(0.07, 0.17, distance(seen, wanted)); }
void main() {
  if (v_world.y < u_clip) discard;
  vec3 paint = texture(u_image, v_paint).rgb;
  float glass = is(paint, GLASS), lamp = is(paint, LAMP), tail = is(paint, TAIL), metal = is(paint, METAL), rubber = is(paint, RUBBER);
  if (v_place.z > u_top.x) glass = lamp = tail = 0.0;
  lamp *= u_top.y * u_headed;
  vec3 base = pow(paint, vec3(2.2));
  float name = 0.0, spot = 0.0;
  // Pas sur le bout des ailes, \xE0 la m\xEAme hauteur mais loin du flanc.
  if (u_plateAt.z > 0.0 && abs(v_flank) > 0.12 && abs(v_place.y) < 0.32) {
    // Lu dans le bon sens des deux c\xF4t\xE9s : \xE0 droite l'avant est \xE0 droite du mot, \xE0 gauche il est \xE0 sa gauche.
    vec2 at = vec2((v_place.x - u_plateAt.x) / u_plateAt.z * sign(v_flank), -(v_place.z - u_plateAt.y) / u_plateAt.w) + 0.5;
    // La nuit, une petite lampe \xE9claire le nom, comme sur les vrais avions.
    vec2 off = (at - 0.5) * vec2(1.7, 1.15);
    spot = exp(-dot(off, off) * 2.6) * smoothstep(0.12, 0.4, abs(v_flank));
    if (all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)))) {
      vec4 ink = texture(u_plate, at);
      float on = ink.a * smoothstep(0.12, 0.3, abs(v_flank)) * (1.0 - max(max(lamp, tail), rubber));
      base = mix(base, pow(ink.rgb / max(ink.a, 0.01), vec3(2.2)), on);
      glass *= 1.0 - on; metal *= 1.0 - on;
      name = on;
    }
  }
  vec3 n = normalize(v_normal);
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  if (dot(n, eye) < 0.0) n = normalize(n - eye * dot(n, eye) * 1.02);
  // La pluie ruisselle : de petites gouttes d\xE9forment les reflets.
  float wet = u_fall.x;
  if (wet > 0.0) {
    vec2 at = v_place.xz * 9.0 + vec2(u_time * 0.10 * sign(v_place.x), u_time * 0.25);
    vec2 bead = texture(u_detail, at).rg - 0.5;
    n = normalize(n + vec3(bead.x, 0.0, bead.y) * 0.30 * wet);
  }
  float rough = mix(mix(0.30, 0.05, glass), 0.85, rubber);
  rough = mix(rough, 0.34, metal);
  rough = mix(rough, rough * 0.6, wet);
  // La neige se pose sur ce qui regarde le ciel.
  float cap = u_fall.y * smoothstep(0.42, 0.86, n.y + (texture(u_detail, v_place.xy * 5.0).a - 0.5) * 0.7) * (1.0 - glass * 0.7) * v_open * (1.0 - name);
  base = mix(base, u_snowColor, cap * 0.92);
  glass *= 1.0 - cap; rough = mix(rough, 0.9, cap);

  float open = 0.22 + 0.78 * v_open;
  float shade = shadeAt(v_world, n);
  float facing = dot(n, u_light);
  float direct = smoothstep(-0.10, 1.0, facing) * mix(0.55, 1.0, v_open) * shade;
  vec3 ambient = aroundAt(normalize(n + vec3(0.0, 0.12, 0.0)), 5.4) * open;
  vec3 seen = base * (u_lightColor * direct + ambient * 1.05 + u_fill * (0.35 + 0.65 * max(dot(n, eye), 0.0)) * (1.0 + 2.2 * name));
  seen += base * vec3(1.0, 0.90, 0.74) * spot * u_lit.y * 0.55 * (1.0 - glass);
  // Laque : le ciel s'y refl\xE8te, surtout de biais.
  float ndv = max(dot(n, eye), 0.0);
  float edge = pow(1.0 - ndv, 5.0);
  float shine = mix(mix(0.045, 0.11, glass), 0.42, metal);
  float fresnel = (shine + (1.0 - shine) * edge * (1.0 - rough * 0.72));
  vec3 bounce = reflect(-eye, n);
  vec3 mirror = aroundAt(bounce, 0.6 + rough * 5.0);
  seen = mix(seen, seen * mix(1.0, 0.35, glass), fresnel) + mirror * fresnel * mix(open, 1.0, glass * 0.6) * (1.0 - rubber * 0.8);
  vec3 h = normalize(u_light + eye);
  float a2 = max(rough * rough, 0.012); a2 *= a2;
  float k = max(dot(n, h), 0.0); k = k * k * (a2 - 1.0) + 1.0;
  float spark = a2 / (3.14159 * k * k) * step(0.0, facing);
  seen += u_lightColor * min(spark, 14.0) * (shine + (1.0 - shine) * pow(1.0 - max(dot(h, eye), 0.0), 5.0)) * shade * mix(1.0, 0.2, rubber);
  // Lumi\xE8re de contour quand on regarde vers le soleil.
  float rim = pow(1.0 - ndv, 3.2) * max(0.0, dot(-eye, u_light) * 0.75 + 0.25) * smoothstep(-0.55, 0.45, facing);
  seen += u_lightColor * rim * 0.55 * v_open * shade;

  // La nuit : vitres chaudes, une par une un peu diff\xE9rentes ; phares et feux.
  float cell = floor(v_place.x * 29.0) + (v_place.z > 0.33 ? 40.0 : 0.0);
  // Un pare-brise est d'un seul tenant, et moins \xE9clair\xE9 que les places.
  float front_ = 1.0 - smoothstep(0.35, 0.7, abs(v_flank));
  float mood = mix(0.55 + 0.45 * hash(vec2(cell, step(0.0, v_place.y))), 0.35, front_);
  vec3 warm = mix(vec3(1.0, 0.44, 0.12), vec3(1.0, 0.70, 0.34), 0.5 + 0.5 * mood) * (0.9 + 0.9 * mood) * (0.78 + 0.22 * ndv);
  seen += warm * glass * u_lit.y * mix(1.0, 0.45, front_);
  vec3 front = u_back > 0.5 ? vec3(2.6, 0.10, 0.06) : vec3(5.0, 4.2, 2.7);
  seen = mix(seen, mix(base * 1.2, front, u_lit.x), lamp * (0.35 + 0.65 * u_lit.x));
  seen = mix(seen, vec3(2.4, 0.08, 0.05), tail * (0.18 + 0.82 * u_lit.x));
  color = vec4(hazed(seen, -eye, far, v_world.y), u_solid);
}`,po=`${R}
layout(location = 0) in vec3 a_place;
uniform float u_reach;
uniform mat4 u_model;
uniform mat4 u_look;
void main() { gl_Position = u_look * (u_model * vec4((a_place * u_reach).xzy, 1.0)); }`,$e=`${R}
void main() {}`;var Te={plane:{size:38,middle:.03,span:1.24,top:9,lamps:!1},train:{size:24,middle:.13,span:1.05,top:9,lamps:!0},coach:{size:11,middle:.27,span:1.02,top:.462,lamps:!0},car:{size:4.1,middle:.33,span:1.12,top:.53,lamps:!0},boat:{size:44,middle:.2,span:1.1,top:9,lamps:!1}},vr={plane:1,train:.8,coach:.5,car:.14,boat:.9},_o=to,Ke=class{constructor(e,t,s){h(this,"gl",e);h(this,"kind",t);h(this,"detail",s);h(this,"body");h(this,"dark");h(this,"model",null);h(this,"plate",null);h(this,"poses",[]);h(this,"matrices",[]);this.body=new L(e,fo,ho),this.dark=new L(e,po,$e)}async load(e,t,s){let{finish:r}=dt[this.kind];[this.model,this.plate]=await Promise.all([oo(this.gl,`${e}/vehicles`,this.kind,t),s?so(this.gl,r,s,e,t):null])}get size(){return Te[this.kind].size}setPoses(e){this.poses=e,this.matrices=e.map(({at:t,yaw:s,pitch:r,roll:a,turned:i})=>Pt(t,i?s+Math.PI:s,i?-r:r,i?-a:a,this.size))}drawAll(e,t){let{gl:s,model:r}=this;r&&(s.bindVertexArray(r.vao),this.poses.forEach(({part:a,turned:i},n)=>{let[l,u]=(r.parts[a]??r.parts.body).fine;e.set({u_model:this.matrices[n],u_look:t,u_back:i?1:0}),s.drawElements(s.TRIANGLES,u,s.UNSIGNED_SHORT,l*2)}),s.bindVertexArray(null))}drawShadow(e){this.model&&(this.dark.use({u_reach:this.model.reach}),this.drawAll(this.dark,e))}draw(e,t={},s=null,r=!1){if(!this.model)return;let{mood:a,common:i,look:n,size:l}=e;this.body.use(i,t,{u_image:{texture:this.model.image,target:this.gl.TEXTURE_2D},u_detail:this.detail,u_plate:this.plate??this.detail,u_plateAt:this.plate?dt[this.kind].at:[0,0,0,0],u_reach:this.model.reach,u_lit:[a.lit[0],a.lit[1]*vr[this.kind]],u_headed:s?0:1,u_fall:[a.fall[0],a.snowy],u_size:l,u_top:[Te[this.kind].top,Te[this.kind].lamps?1:0],u_fill:C(S(P.moonlight),.085*a.dark),u_time:e.time,u_clip:s?s.level:-1e6,u_solid:r?1:0}),this.drawAll(this.body,s?he(n,s.matrix):n)}spot(e,t=0){return Bt(this.matrices[t],[e[0],e[2],e[1]])}shine(e,t){if(!this.model)return;let{mood:s,eye:r,time:a,size:i}=e,n=s.lit[0];this.poses.forEach(({part:l,turned:u},p)=>{if(l==="body")for(let{at:c,color:m,size:f,blink:d=!1}of eo[this.kind]){let _=this.spot(c,p),v=u&&m==="front",b=d?Math.pow(Math.max(0,Math.sin(a*2.6)),12):1,x=[r.at[0]-_[0],r.at[1]-_[1],r.at[2]-_[2]],w=this.matrices[p],A=(w[0]*x[0]+w[1]*x[1]+w[2]*x[2])/(Math.hypot(...x)*i),M=m==="front"?Math.max(0,A)**1.5:m==="back"?Math.max(0,-A)**.8:.8,y=(d||m!=="front"?Math.max(.12,n):n)*b*M,g=.42*i*f*(1+.8*s.air[2]),T=S(Yt[v?"back":m]);t.add({at:_,size:g*(m==="front"?2.1:1.3),color:[T[0]*3,T[1]*3,T[2]*3],alpha:y,glow:!0})}})}destroy(){this.body.destroy(),this.dark.destroy(),this.plate&&this.gl.deleteTexture(this.plate.texture),this.model&&(this.gl.deleteTexture(this.model.image),this.gl.deleteVertexArray(this.model.vao))}};var Ye=`
uniform vec3 u_eye;
uniform vec3 u_light;
uniform vec3 u_lightColor;
uniform sampler2D u_detail;
uniform float u_time;
/** Pluie, neige au sol. */
uniform vec2 u_fall;
uniform vec3 u_snowColor;
/** Avant du v\xE9hicule, sa direction, couleur des phares. */
uniform vec3 u_front;
uniform vec3 u_frontWay;
uniform vec3 u_beam;
/** Milieu du v\xE9hicule ; lumi\xE8re de ses fen\xEAtres (longueur, force). */
uniform vec3 u_middleAt;
uniform vec2 u_cabin;
/** D\xE9calage des ombres de nuages, leur force. */
uniform vec3 u_passing;
${H}${K}${de}${Ae}${Fe}
float cloudShade(vec3 p) {
  float a = textureLod(u_detail, (p.xz + u_passing.xy) / 1900.0, 0.0).a;
  return 1.0 - u_passing.z * smoothstep(0.46, 0.66, a);
}
vec3 lampsAt(vec3 p, vec3 n) {
  vec3 q = p - u_front;
  float a = dot(q, u_frontWay), s = length(q - u_frontWay * a), on = max(a, 0.0);
  float pool = smoothstep(-0.5, 5.0, a) * exp(-on / 34.0) * exp(-s * s / (2.0 + on * on * 0.085)) * (0.45 + 0.55 * max(0.0, dot(n, -normalize(q + vec3(0.0, -1.6, 0.0)))));
  vec3 r = p - u_middleAt;
  float along = dot(r, u_frontWay), side = length(r - u_frontWay * along);
  float cabin = u_cabin.y * exp(-side * side / (u_cabin.x * u_cabin.x * 0.16)) * (1.0 - smoothstep(u_cabin.x * 0.25, u_cabin.x * 0.75, abs(along)));
  return u_beam * pool + vec3(1.0, 0.55, 0.22) * cabin;
}
vec3 lit(vec3 base, vec3 n, float shade, vec3 p) {
  float facing = dot(n, u_light);
  return base * (u_lightColor * max(0.0, (facing + 0.14) / 1.14) * shade + aroundAt(normalize(n + vec3(0.0, 0.35, 0.0)), 5.6) + lampsAt(p, n));
}
float five(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * x * x; }
float sq(float x) { return x * x; }
`,br=`
vec3 lake(vec3 p, vec3 eye, float far, vec3 bed, float deep, float shade) {
  float near = exp(-far / 260.0);
  vec2 a = texture(u_detail, p.xz / 23.0 + u_time * vec2(0.012, 0.008)).rg - 0.5, b = texture(u_detail, p.zx / 7.3 - u_time * vec2(0.021, 0.016)).rg - 0.5;
  vec3 n = normalize(vec3(-(a.x * 0.10 + b.x * 0.10 * near), 1.0, -(a.y * 0.10 + b.y * 0.10 * near)));
  float f = 0.03 + 0.97 * five(1.0 - max(dot(n, eye), 0.0));
  vec3 bounce = reflect(-eye, n); bounce.y = abs(bounce.y);
  vec3 mirror = aroundAt(bounce, 1.4);
  // Les rives se devinent dans l'eau : le reflet s'assombrit au ras de l'horizon.
  mirror *= mix(0.62, 1.0, smoothstep(0.02, 0.16, bounce.y));
  vec3 body = mix(bed, vec3(0.010, 0.105, 0.125), smoothstep(0.0, 2.6, deep)) * (aroundAt(vec3(0.0, 1.0, 0.0), 5.6) + u_lightColor * 0.5 * shade);
  vec3 h = normalize(u_light + eye);
  float rough = 0.012, k = max(dot(n, h), 0.0); k = k * k * (rough - 1.0) + 1.0;
  return mix(body, mirror, f) + u_lightColor * min(rough / (3.14159 * k * k), 18.0) * (0.03 + 0.97 * five(1.0 - max(dot(h, eye), 0.0))) * shade;
}`,vo=`${R}
layout(location = 0) in vec3 a_place;
/** Pente (x, z), eau, for\xEAt. */
layout(location = 1) in vec4 a_more;
/** Distance \xE0 la voie. */
layout(location = 2) in float a_side;
uniform mat4 u_look;
uniform float u_move;
out vec3 v_world;
out vec4 v_more;
out float v_side;
void main() {
  v_world = a_place + vec3(u_move, 0.0, 0.0);
  v_more = a_more; v_side = a_side;
  gl_Position = u_look * vec4(v_world, 1.0);
}`,bo=`${R}
in vec3 v_world;
in vec4 v_more;
in float v_side;
out vec4 color;
uniform vec3 u_meadow;
uniform vec3 u_dry;
uniform vec3 u_field;
uniform vec3 u_soil;
uniform vec3 u_forest;
uniform vec3 u_verge;
uniform vec3 u_flower0;
uniform vec3 u_flower1;
uniform vec3 u_flower2;
uniform float u_clear;
${Ye}${br}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec2 at = v_world.xz;
  float near = exp(-far / 70.0), mid = exp(-far / 420.0);
  // 4096 est un multiple de chaque motif : le paysage recommence sans raccord.
  vec4 d1 = texture(u_detail, at / 204.8), d2 = texture(u_detail, at.yx / 40.96 + 0.3), d3 = texture(u_detail, at / 8.0), d4 = texture(u_detail, at.yx / 2.0);
  vec3 n = normalize(vec3(-v_more.x, 1.0, -v_more.y));
  float steep = length(v_more.xy);
  float side = abs(v_side);

  float dry = smoothstep(0.40, 0.68, d1.a * 0.7 + d2.a * 0.3);
  vec3 base = mix(u_meadow, u_dry, dry * 0.62);
  // Des champs cousus ensemble, chacun sa couleur et ses sillons.
  vec2 f = vec2(at.x + at.y * 0.4, at.y - 0.0) / vec2(128.0, 92.0) + (d1.a - 0.5) * 0.10, id = vec2(mod(floor(f.x), 32.0), floor(f.y)), in_ = abs(fract(f) - 0.5);
  float pick = hash(id);
  float patch_ = smoothstep(0.42, 0.50, pick) * smoothstep(u_clear + 30.0, u_clear + 44.0, side + (d2.a - 0.5) * 16.0) * (1.0 - smoothstep(0.10, 0.24, steep)) * (1.0 - smoothstep(620.0, 900.0, side));
  vec3 crop = pick < 0.62 ? u_field : pick < 0.76 ? mix(u_soil, u_field, 0.25) : pick < 0.90 ? u_meadow * vec3(0.72, 0.92, 0.70) : mix(u_field, u_meadow, 0.6);
  float rows = 0.5 + 0.5 * sin((at.x * 0.94 + at.y * 0.34) * (pick < 0.7 ? 2.6 : 1.6));
  crop *= mix(1.0, 0.80 + 0.28 * rows, exp(-far / 190.0));
  float hedge = smoothstep(0.462, 0.478, max(in_.x, in_.y));
  base = mix(base, mix(crop, mix(u_meadow, u_forest, 0.55) * (0.6 + 0.8 * d3.a), hedge * 0.8), patch_);
  float wood = v_more.w * (1.0 - patch_ * 0.4);
  float crowns = d2.a * 0.5 + d3.a * 0.5;
  base = mix(base, u_forest * mix(0.45, 1.25, smoothstep(0.30, 0.70, crowns)), wood * mix(0.55, 0.94, smoothstep(120.0, 420.0, side)));
  base = mix(base, u_verge, 1.0 - smoothstep(u_clear + 0.4, u_clear + 1.3, side + (d4.a - 0.5) * 0.9));
  base = mix(base, u_soil, smoothstep(0.34, 0.62, steep + (d2.a - 0.5) * 0.3) * 0.7);
  float shore = smoothstep(-1.6, -0.35, v_more.z + (d2.a - 0.5) * 1.2);
  base = mix(base, mix(u_verge, u_dry, 0.3), shore);
  float blade = texture(u_detail, at.yx * vec2(1.5, 1.0)).a;
  base *= mix(1.0, 0.82 + 0.36 * d3.a, 0.25 + 0.75 * mid) * mix(1.0, 0.72 + 0.56 * d4.a, near) * mix(1.0, 0.66 + 0.68 * blade, exp(-far / 26.0));

  // Des fleurs par taches, seulement de pr\xE8s.
  if (far < 90.0 && patch_ < 0.5 && u_fall.y < 0.5) {
    vec2 g = at * 1.75, i2 = mod(floor(g), 1024.0);
    float who = hash(i2 + 3.0), kind = hash(i2 + 29.0);
    vec2 off = (vec2(hash(i2 + 11.0), hash(i2 + 17.0)) - 0.5) * 0.6;
    float spot = (1.0 - smoothstep(0.07, 0.15, length(fract(g) - 0.5 - off))) * step(mix(0.96, 0.72, smoothstep(0.50, 0.66, d2.a)), who) * smoothstep(u_clear + 1.2, u_clear + 2.6, side) * (1.0 - shore) * (1.0 - wood);
    base = mix(base, kind < 0.33 ? u_flower0 : kind < 0.66 ? u_flower1 : u_flower2, spot * (1.0 - smoothstep(45.0, 90.0, far)));
  }
  float wet = u_fall.x;
  base *= 1.0 - 0.30 * wet;
  float white = u_fall.y * smoothstep(0.16, 0.52, n.y * 0.72 + d2.a * 0.30 + d3.a * 0.18 * near - (1.0 - u_fall.y) * 0.4);
  base = mix(base, u_snowColor * (0.88 + 0.16 * d3.a), white * (1.0 - wood * 0.42));

  // Un l\xE9ger relief sous la lumi\xE8re rasante.
  n = normalize(n + vec3((d3.a - 0.5) * 0.9 * mid + (d4.a - 0.5) * 0.7 * near, 0.0, (d2.a - 0.5) * 0.8 * mid));
  float shade = shadeAt(v_world, n) * cloudShade(v_world);
  vec3 seen = lit(base, n, shade, v_world);
  // L'herbe laisse passer la lumi\xE8re quand on regarde vers le soleil.
  seen += base * u_lightColor * pow(max(0.0, dot(-eye, u_light)), 4.0) * 0.55 * shade * (1.0 - white * 0.7);
  if (white > 0.0) {
    vec2 g = at * 26.0;
    float flake = step(0.988, hash(mod(floor(g), 4096.0) + floor(eye.xz * 30.0))) * (1.0 - smoothstep(0.1, 0.45, length(fract(g) - 0.5)));
    seen += u_lightColor * flake * exp(-far / 14.0) * white * 1.6 * shade;
  }
  if (v_more.z > 0.0) seen = mix(seen, lake(v_world, eye, far, base * 0.6, v_more.z, shade), smoothstep(0.0, 0.35, v_more.z));
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`,yo=`${R}
layout(location = 0) in vec3 a_place;
/** Normale, creux (0) ou cr\xEAte (1). */
layout(location = 1) in vec4 a_more;
uniform mat4 u_look;
uniform vec3 u_slide;
out vec3 v_world;
out vec4 v_more;
out vec3 v_own;
void main() {
  v_own = a_place;
  v_world = a_place + u_slide;
  v_more = a_more;
  gl_Position = u_look * vec4(v_world, 1.0);
}`,xo=`${R}
in vec3 v_world;
in vec4 v_more;
in vec3 v_own;
out vec4 color;
uniform vec3 u_meadow;
uniform vec3 u_forest;
uniform vec3 u_rock;
uniform vec3 u_rockLight;
/** Altitude o\xF9 la neige commence. */
uniform float u_snowLine;
${Ye}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec3 n = normalize(v_more.xyz);
  vec4 a = texture(u_detail, v_own.xz / 1638.4), b = texture(u_detail, v_own.zx / 409.6);
  // Des strates et des ravines, plus marqu\xE9es l\xE0 o\xF9 c'est raide.
  float cliff = texture(u_detail, vec2(v_own.x + v_own.z, v_own.y * 2.6) / 819.2).a;
  n = normalize(n + vec3(a.a - 0.5, 0.0, b.a - 0.5) * 0.85 * (1.4 - n.y) + vec3(cliff - 0.5, 0.0, 0.5 - cliff) * 0.5 * (1.0 - n.y));
  float high = v_own.y + (a.a - 0.5) * 420.0 + (b.a - 0.5) * 160.0;
  vec3 rock = mix(u_rock * 0.75, u_rockLight, smoothstep(0.3, 0.7, cliff * 0.6 + v_more.w * 0.5));
  vec3 base = mix(mix(u_forest * mix(0.6, 1.15, b.a), u_meadow * 0.85, smoothstep(0.46, 0.62, a.a) * 0.55), rock, smoothstep(0.30, 0.52, (1.0 - n.y) * 1.2 + smoothstep(280.0, 900.0, high) * 0.42));
  float snow = smoothstep(u_snowLine, u_snowLine + 260.0, high + v_more.w * 200.0) * smoothstep(0.38, 0.66, n.y + (b.a - 0.5) * 0.35);
  snow = max(snow, u_fall.y * smoothstep(0.42, 0.70, n.y + (b.a - 0.5) * 0.4) * 0.94);
  base = mix(base, u_snowColor, snow);
  float shade = cloudShade(v_world) * mix(0.55, 1.0, v_more.w);
  float facing = max(0.0, dot(n, u_light) * 0.95 + 0.05);
  vec3 seen = base * (u_lightColor * facing * shade * 1.12 + aroundAt(normalize(n + vec3(0.0, 0.35, 0.0)), 5.6) * mix(0.72, 1.0, v_more.w));
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`,pt=`${R}
layout(location = 0) in vec3 a_place;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec2 a_more;
layout(location = 3) in vec4 a_at;
layout(location = 4) in vec2 a_own;
uniform mat4 u_look;
uniform float u_move;
uniform float u_time;
uniform float u_sway;
uniform vec3 u_eye;
/** Vers le v\xE9hicule (\xE0 plat), sa distance, largeur \xE0 d\xE9gager : ce qui se met devant lui se fait tout petit. */
uniform vec4 u_clearWay;
out vec3 v_world;
out vec3 v_normal;
out vec2 v_more;
out float v_tint;
void main() {
  float c = cos(a_own.x), s = sin(a_own.x);
  vec3 p = a_place * a_at.w;
  vec3 at = a_at.xyz + vec3(u_move, 0.0, 0.0);
  vec2 q = at.xz - u_eye.xz;
  float along = dot(q, u_clearWay.xy), off = length(q - u_clearWay.xy * along);
  float open = smoothstep(u_clearWay.w * 0.6, u_clearWay.w, off + max(0.0, along - u_clearWay.z) * 2.0 + max(0.0, -along) * 1.2);
  p *= mix(open, 1.0, step(a_at.w, 1.04));
  p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z);
  float bend = u_sway * a_place.y * a_place.y * a_at.w * 0.02;
  p.x += sin(u_time * 1.4 + at.x * 0.11 + at.z * 0.07) * bend; p.z += cos(u_time * 1.1 + at.x * 0.09) * bend * 0.6;
  v_world = at + p;
  v_normal = vec3(c * a_normal.x - s * a_normal.z, a_normal.y, s * a_normal.x + c * a_normal.z);
  v_more = a_more; v_tint = a_own.y;
  gl_Position = u_look * vec4(v_world, 1.0);
}`,wo=`${R}
in vec3 v_world;
in vec3 v_normal;
in vec2 v_more;
in float v_tint;
out vec4 color;
uniform vec3 u_leaf;
uniform vec3 u_leafLight;
uniform vec3 u_autumn;
uniform vec3 u_trunk;
uniform vec3 u_wood;
uniform vec3 u_wall;
uniform vec3 u_roof;
uniform vec3 u_mark;
uniform vec3 u_meadow;
uniform vec3 u_dry;
/** Les herbes prennent la couleur du pr\xE9 d'o\xF9 elles sortent. */
uniform float u_grass;
/** Fen\xEAtres allum\xE9es. */
uniform float u_home;
${Ye}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec3 n = normalize(v_normal);
  float matter = floor(v_more.y + 0.5), open = v_more.x;
  float leaf = step(0.5, matter) * step(matter, 1.5), glass = step(3.5, matter) * step(matter, 4.5);
  vec3 base = u_trunk;
  if (leaf > 0.5) {
    base = mix(u_leaf, u_leafLight, clamp(v_tint * 0.75 + (open - 0.6) * 0.7, 0.0, 1.0));
    base = mix(base, u_autumn, smoothstep(0.86, 0.96, v_tint) * 0.8);
    if (u_grass > 0.5) {
      vec2 at = v_world.xz;
      base = mix(u_meadow, u_dry, smoothstep(0.40, 0.68, texture(u_detail, at / 204.8).a * 0.7 + texture(u_detail, at.yx / 40.96 + 0.3).a * 0.3) * 0.62) * (0.55 + 0.75 * open) * (0.85 + 0.35 * v_tint);
      n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.7));
    }
    // Le feuillage est piquet\xE9 : ni lisse, ni plastique.
    float speck = texture(u_detail, v_world.xy * 0.33 + v_world.z * 0.21).a * 0.6 + texture(u_detail, v_world.zy * 0.9 + v_world.x * 0.4).a * 0.5;
    base *= mix(1.0, 0.42 + 1.05 * speck, exp(-far / 160.0));
    n = normalize(n + (speck - 0.55) * vec3(0.9, 0.7, -0.9) * exp(-far / 90.0));
  } else if (matter < 0.5) base *= 0.8 + 0.4 * v_tint;
  else if (matter < 2.5) base = u_wall * mix(vec3(1.0), vec3(0.93, 0.72, 0.56), step(0.72, v_tint)) * (0.92 + 0.1 * v_tint);
  else if (matter < 3.5) base = u_roof * mix(vec3(1.0), vec3(0.45, 0.9, 1.6), step(0.6, fract(v_tint * 7.0)));
  else if (matter < 4.5) base = vec3(0.05, 0.08, 0.11);
  else if (matter < 5.5) base = u_mark;
  else base = u_wood * (0.75 + 0.5 * v_tint);
  base *= 1.0 - 0.28 * u_fall.x * (1.0 - glass);
  float cap = u_fall.y * smoothstep(0.30, 0.72, n.y + (texture(u_detail, v_world.xz * 0.7).a - 0.5) * 0.8) * mix(1.0, smoothstep(0.45, 0.8, open), leaf) * (1.0 - glass);
  if (u_grass > 0.5) cap = u_fall.y * (0.55 + 0.4 * open);
  base = mix(base, u_snowColor, cap * 0.95);
  float shade = shadeAt(v_world, n) * cloudShade(v_world);
  float facing = dot(n, u_light);
  float direct = mix(max(0.0, facing), smoothstep(-0.45, 1.0, facing), leaf);
  vec3 seen = base * (u_lightColor * direct * shade * mix(1.0, open, 0.7) + (aroundAt(normalize(n + vec3(0.0, 0.3, 0.0)), 5.6) + lampsAt(v_world, n)) * mix(0.30, 1.0, open));
  // \xC0 contre-jour, les bords des feuilles s'allument.
  float against = pow(max(0.0, dot(-eye, u_light)), 3.0);
  seen += mix(u_leafLight, u_snowColor * 0.6, cap) * u_lightColor * against * leaf * open * open * 0.75 * shade * (1.0 - smoothstep(0.1, 0.75, dot(n, eye)));
  seen += glass * (vec3(1.9, 1.05, 0.42) * u_home * step(0.25, fract(v_tint * 13.0)) + aroundAt(reflect(-eye, n), 2.0) * 0.18);
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`,go=`${R}
layout(location = 0) in vec3 a_place;
layout(location = 1) in vec3 a_more;
uniform mat4 u_look;
uniform float u_move;
out vec3 v_world;
out vec3 v_more;
void main() {
  v_world = a_place + vec3(u_move, 0.0, 0.0);
  v_more = a_more;
  gl_Position = u_look * vec4(v_world, 1.0);
}`,Eo=`${R}
in vec3 v_world;
in vec3 v_more;
out vec4 color;
uniform vec3 u_asphalt;
uniform vec3 u_mark;
uniform vec3 u_verge;
uniform vec3 u_ballast;
uniform vec3 u_railColor;
uniform vec3 u_wood;
uniform float u_lane;
uniform sampler2D u_mirror;
uniform float u_mirrored;
/** O\xF9 roule le v\xE9hicule (distance au milieu), demi-\xE9cart de ses roues. */
uniform vec2 u_track;
${Ye}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  float d = v_more.x, side = abs(d), matter = floor(v_more.y + 0.5);
  vec2 at = vec2(v_world.x, d);
  float near = exp(-far / 38.0), mid = exp(-far / 190.0);
  vec4 big = texture(u_detail, at / 16.0), grain = texture(u_detail, at / 1.28), fine = texture(u_detail, at.yx * 2.0);
  float edge = fwidth(d) * 0.75 + 0.012;
  vec3 n = vec3(0.0, 1.0, 0.0), base;
  float gloss = 0.0, puddle = 0.0;
  if (matter < 0.5) {
    base = u_asphalt * (0.78 + 0.34 * big.a) * mix(1.0, 0.55 + 0.9 * fine.a, near);
    // Les bandes de roulement sont lustr\xE9es, le milieu plus sombre.
    float worn = exp(-sq((abs(side - u_lane * 0.5) - u_lane * 0.24) / 0.42));
    base *= 1.0 + 0.16 * worn;
    float line = 1.0 - smoothstep(-edge, edge, abs(side - u_lane + 0.28) - 0.075);
    float dash = (1.0 - smoothstep(-edge, edge, side - 0.075)) * smoothstep(0.0, 0.03, abs(fract(at.x / 8.0) - 0.5) - 0.17);
    float mark = max(line, dash) * smoothstep(0.24, 0.42, grain.a + 0.10);
    base = mix(base, u_mark, mark * 0.88);
    base = mix(base, u_verge, smoothstep(u_lane + 0.10, u_lane + 0.42, side + (fine.a - 0.5) * 0.22));
    gloss = 0.5;
    puddle = smoothstep(0.50, 0.62, big.a * 0.75 + texture(u_detail, at / 5.12 + 0.4).a * 0.28 + worn * 0.03) * (1.0 - smoothstep(u_lane - 0.5, u_lane + 0.3, side));
  } else if (matter < 1.5) {
    float stone = texture(u_detail, at).b * 0.5 + fine.a * 0.8;
    base = u_ballast * mix(1.0, 0.42 + 0.95 * stone, 0.25 + 0.75 * near);
    // Au loin, les traverses ne sont plus que des rayures.
    float bar = (1.0 - smoothstep(0.18, 0.30, abs(fract(at.x / 0.8 + 0.12) - 0.5))) * (1.0 - smoothstep(1.7, 1.85, side));
    base = mix(base, u_wood, bar * smoothstep(60.0, 160.0, far) * exp(-far / 320.0));
    n = normalize(vec3((fine.r - 0.5) * 0.8 * near, 1.0, v_more.z * 0.6 + (fine.g - 0.5) * 0.8 * near));
  } else {
    base = u_railColor * 0.55;
    n = normalize(vec3(0.0, 1.0, v_more.z));
    gloss = 1.0;
  }
  float wet = u_fall.x;
  base *= 1.0 - 0.42 * wet * step(matter, 1.5);
  float snow = 0.0;
  if (u_fall.y > 0.0 && matter < 1.5) {
    // Les roues ont d\xE9gag\xE9 deux traces.
    float ruts = matter < 0.5 ? exp(-sq((abs(d - u_track.x) - u_track.y) / 0.34)) + exp(-sq((abs(d + u_track.x) - u_track.y) / 0.34)) : 0.25 * step(side, 2.0);
    snow = u_fall.y * smoothstep(0.20, 0.55, big.a * 0.5 + grain.a * 0.35 + 0.22 - ruts * 0.62);
    base = mix(base, u_snowColor * (0.84 + 0.2 * grain.a), snow);
    puddle *= 1.0 - u_fall.y;
  }
  float shade = shadeAt(v_world, n) * cloudShade(v_world);
  vec3 seen = lit(base, n, shade, v_world);
  float wetness = max(wet * mix(0.45, 1.0, puddle), gloss * 0.10) * (1.0 - snow);
  if (matter > 1.5) wetness = 1.0;
  if (wetness > 0.01) {
    vec2 ripple = (grain.rg - 0.5) * mix(0.16, 0.010, puddle * wet) * mid;
    if (wet > 0.0) {
      vec2 g = at * 3.2, id = mod(floor(g), 4096.0), f = fract(g) - 0.5;
      float t = fract(u_time * 1.9 + hash(id)), r = length(f - (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.5);
      ripple += normalize(f + 1e-4) * sin((r - t * 0.4) * 40.0) * exp(-abs(r - t * 0.4) * 22.0) * (1.0 - t) * 0.16 * wet * near;
    }
    vec3 m = normalize(n + vec3(ripple.x, 0.0, ripple.y));
    float f = mix(0.035, 0.55, step(1.5, matter)) + 0.965 * five(1.0 - max(dot(m, eye), 0.0)) * mix(0.55, 1.0, puddle);
    vec3 bounce = reflect(-eye, m); bounce.y = abs(bounce.y) + 0.01;
    vec3 mirror = aroundAt(bounce, mix(4.0, 0.8, puddle * wet)) * mix(0.72, 1.0, smoothstep(0.02, 0.25, bounce.y));
    if (u_mirrored > 0.0 && matter < 0.5) {
      vec2 spot = gl_FragCoord.xy / vec2(textureSize(u_mirror, 0)) * u_mirrored + m.xz * vec2(0.10, 0.22);
      vec4 car = texture(u_mirror, spot);
      mirror = mix(mirror, car.rgb, car.a * mix(0.75, 1.0, puddle));
      f = mix(f, max(f, 0.30), car.a);
    }
    seen = mix(seen, mirror, clamp(f * wetness * 1.15, 0.0, 0.92));
    vec3 h = normalize(u_light + eye);
    float rough = mix(0.09, 0.006, puddle * wet), k = max(dot(m, h), 0.0); k = k * k * (rough - 1.0) + 1.0;
    seen += u_lightColor * min(rough / (3.14159 * k * k), 16.0) * (0.04 + 0.96 * five(1.0 - max(dot(h, eye), 0.0))) * wetness * shade;
    // Les phares s'\xE9tirent dans la route mouill\xE9e.
    seen += lampsAt(v_world, n) * wet * 0.22 * (0.4 + puddle);
  }
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`;var Ao=[0,3.4,5.4,6.4,7.6,9.5,12.5,17,23,31,42,57,77,104,140,188,250,330,430,560,720,920,1250],Me=[...Ao.slice(1).reverse().map(o=>-o),...Ao],Re=8,_t=4,yr=15,xr={coach:5.3,car:3.7},vt=1.08,B={step:48,rows:58,near:900,far:13500,parts:16},wr={turns:420,rows:12,near:15e3,far:23e3},gr={fir:{far:9,fine:.55,sway:.35},round:{far:9,fine:.55,sway:.5},bush:{far:3,fine:9,sway:.6},tuft:{far:.35,fine:9,sway:3},house:{far:9,fine:9,sway:0},post:{far:2.2,fine:9,sway:0},sleeper:{far:.8,fine:9,sway:0}},Fo=new Set(["fir","round","bush"]),Er=2,To=24,Mo=(o,[e,t,s,r,a,i],n,l=0,u=0)=>Gt(o,e+n,t+l,s+u,r+n,a+l,i+u),je=class{constructor(e,t,s){h(this,"gl",e);h(this,"textures",t);h(this,"vehicle",s);h(this,"back");h(this,"ground");h(this,"peaks");h(this,"props");h(this,"darkProps");h(this,"way");h(this,"rails");h(this,"lane");h(this,"soil");h(this,"road");h(this,"range");h(this,"ring");h(this,"crowds",new Map);h(this,"glass",null);h(this,"reflected",!1);h(this,"paints");this.rails=s==="train",this.back=this.rails?.12:0,this.lane=this.rails?2.6:xr[s==="coach"?"coach":"car"],this.ground=new L(e,vo,bo),this.peaks=new L(e,yo,xo),this.props=new L(e,pt,wo),this.darkProps=new L(e,pt,$e),this.way=new L(e,go,Eo),this.soil=this.buildGround(),this.road=this.rails?this.buildRails():this.buildRoad(),this.range=this.buildPeaks(),this.ring=this.buildRing(),this.buildCrowds();let{land:r,way:a,trees:i,flowers:n}=P,l=u=>Object.fromEntries(Object.entries(u).map(([p,c])=>[`u_${p}`,S(c)]));this.paints={...l({meadow:r.meadow,dry:r.meadowDry,field:r.field,soil:r.earth,forest:r.forest,rock:r.rock,rockLight:r.rockLight}),...l({verge:a.verge,asphalt:a.asphalt,mark:a.mark,ballast:a.ballast,railColor:a.rail,wood:a.sleeper}),...l({autumn:i.autumn,trunk:i.trunk,wall:r.wall,roof:r.roof}),...l({flower0:n[0],flower1:n[1],flower2:n[2]}),u_detail:t.detail,u_clear:this.lane,u_lane:this.lane,u_track:this.rails?[0,vt]:[this.lane/2,s==="coach"?1.7:.85]}}strip(e,t,s,r,a,i,n=!1,l=()=>!0){let u=[],p=[],c=n?[0,a/2,a]:[0,a];for(let m=0;m<r;m+=i)for(let f=1;f<c.length;f++){p.push(u.length);for(let d=m;d<Math.min(r,m+i);d++)for(let _=c[f-1];_<c[f];_++){if(!l(_))continue;let v=d*(a+1)+_,b=v+a+1;u.push(v,v+1,b,b,v+1,b+1)}}return this.shaped(e,t,s,u,p)}shaped(e,t,s,r,a){let i=new oe(this.gl);i.points(e,t,s),i.order(Uint32Array.from(r));let n=a.map((l,u)=>{let p=[1/0,1/0,1/0,-1/0,-1/0,-1/0],c=a[u+1]??r.length;for(let m=l;m<c;m++)for(let f=0;f<3;f++){let d=e[r[m]*t/4+f];p[f]=Math.min(p[f],d),p[f+3]=Math.max(p[f+3],d)}return{from:l,count:c-l,room:p}});return{shape:i,lots:n}}buildGround(){let{gl:e}=this,t=z/Re,s=Me.length,r=new Float32Array((t+1)*s),a=new Float32Array(r.length);for(let u=0;u<=t;u++)Me.forEach((p,c)=>{let{y:m,water:f}=Oe(u%t*Re,p);r[u*s+c]=m,a[u*s+c]=f});let i=new Float32Array(r.length*8),n=(u,p)=>r[(u%t+t)%t*s+p];for(let u=0;u<=t;u++){let p=u*Re;Me.forEach((c,m)=>{let[f,d]=[Math.max(0,m-1),Math.min(s-1,m+1)],_=(n(u,d)-n(u,f))/(Me[d]-Me[f]),v=(n(u+1,m)-n(u-1,m))/(2*Re)-_*ge(p);i.set([p,n(u,m),ie(p)+c,v,_,a[u*s+m],Ie(p%z,c),c],(u*s+m)*8)})}let l=e.FLOAT;return this.strip(i,32,[{at:0,count:3,type:l,offset:0},{at:1,count:4,type:l,offset:12},{at:2,count:1,type:l,offset:28}],t,s-1,te/Re,!0)}buildBands(e){let{gl:t}=this,s=z/_t,r=e.length,a=new Float32Array((s+1)*r*6);for(let l=0;l<=s;l++){let u=l*_t;e.forEach((p,c)=>{let[m,f,d,_]=p??[0,-3,0,0];a.set([u,me(u)+f,ie(u)+m,m,d,_],(l*r+c)*6)})}let i=t.FLOAT,n=l=>e[l]!==null&&e[l+1]!==null;return this.strip(a,24,[{at:0,count:3,type:i,offset:0},{at:1,count:3,type:i,offset:12}],s,r-1,te/_t,!1,n)}buildRoad(){let e=this.lane;return this.buildBands([-e-.9,-e-.1,-e*.5,0,e*.5,e+.1,e+.9].map(t=>[t,Math.abs(t)>e+.5?-.35:.05-.006*Math.abs(t),0,0]))}buildRails(){let e=t=>[null,[t-.055,.02,2,-1],[t-.05,.19,2,-.8],[t+.05,.19,2,.8],[t+.055,.02,2,1]];return this.buildBands([[-3.7,-.75,1,-1],[-2.3,-.03,1,-.5],[0,0,1,0],[2.3,-.03,1,.5],[3.7,-.75,1,1],...e(-vt),...e(vt)])}peakPoint(e,t,s,r,a,i,n,l){let u=r(a,i),[p,c,m,f]=[r(a-1,i),r(a+1,i),r(a,i-1),r(a,i+1)],d=n(i+1)-n(i-1),_=fe([-(c-p)/(2*l),1,-(f-m)/d]),v=Math.max(0,Math.min(1,.6+(u-(p+c+m+f)/4)/55));e.set([...s,..._,v],t*7)}buildPeaks(){let{gl:e}=this,t=Math.ceil(j/B.step),s=j/t,r=u=>B.near*Math.pow(B.far/B.near,u/(B.rows-1)),a=new Float32Array(2*(t+1)*B.rows*7),i=[],n=[],l=Math.floor(t/B.parts);return[-1,1].forEach((u,p)=>{let c=new Float32Array(t*(B.rows+2));for(let d=0;d<t;d++)for(let _=0;_<B.rows+2;_++)c[d*(B.rows+2)+_]=lt(d*s,r(_-1),u);let m=(d,_)=>c[(d%t+t)%t*(B.rows+2)+_+1],f=p*(t+1)*B.rows;for(let d=0;d<=t;d++)for(let _=0;_<B.rows;_++)this.peakPoint(a,f+d*B.rows+_,[d*s,m(d,_),u*r(_)],m,d,_,v=>u*r(v),s);for(let d=0;d<B.parts;d++){n.push(i.length);for(let _=d*l;_<(d+1)*l;_++){let[v,b]=[Math.round(_*t/(l*B.parts)),Math.round((_+1)*t/(l*B.parts))];for(let x=0;x<B.rows-1;x++){let[w,A]=[f+v*B.rows+x,f+b*B.rows+x];i.push(w,w+1,A,A,w+1,A+1)}}}}),this.shaped(a,28,[{at:0,count:3,type:e.FLOAT,offset:0},{at:1,count:4,type:e.FLOAT,offset:12}],i,n)}buildRing(){let{gl:e}=this,{turns:t,rows:s,near:r,far:a}=wr,i=new Float32Array((t+1)*s*7),n=c=>r+(a-r)*c/(s-1),l=new Float32Array(t*(s+2)),u=j/t;for(let c=0;c<t;c++)for(let m=0;m<s+2;m++)l[c*(s+2)+m]=lt(c*u,4200+m*420,1)*1.05*k(-1,3,m);let p=(c,m)=>l[(c%t+t)%t*(s+2)+m+1];for(let c=0;c<=t;c++){let m=c/t*Math.PI*2,[f,d]=[Math.cos(m),Math.sin(m)];for(let _=0;_<s;_++){let v=c*s+_;this.peakPoint(i,v,[f*n(_),p(c,_),d*n(_)],p,c,_,n,Math.PI*2*n(_)/t);let[b,x,w]=i.subarray(v*7+3,v*7+6);i.set([-d*b+f*w,x,f*b+d*w],v*7+3)}}return this.strip(i,28,[{at:0,count:3,type:e.FLOAT,offset:0},{at:1,count:4,type:e.FLOAT,offset:12}],t,s-1,t/14)}buildCrowds(){let{gl:e}=this,t=Jt(),s=Kt(this.rails?4.2:this.lane+.9,this.rails),r=e.FLOAT;for(let a of ut){let i=s[a],n=i.reduce((v,b)=>v+b.length,0);if(n===0)continue;let l=new Float32Array(n*6),{points:u}=t[a][0],[p,c]=[0,0];for(let v=0;v<u.length;v+=qe)p=Math.max(p,Math.hypot(u[v],u[v+2])),c=Math.max(c,u[v+1]);let m=0,f=i.map((v,b)=>{let x=Fo.has(a)?[[],[],[],[]]:[[]];for(let w of v)x[Fo.has(a)?(w.x<(b+.5)*te?0:1)+(w.z<ie(w.x)?0:2):0].push(w);return x.filter(w=>w.length>0).map(w=>{let A=[1/0,1/0,1/0,-1/0,-1/0,-1/0],M=m;for(let{x:y,y:g,z:T,size:E,turn:V,tint:W}of w){l.set([y,g,T,E,V,W],m++*6);let I=p*E+Er;[y-I,g-3,T-I].forEach((Z,X)=>A[X]=Math.min(A[X],Z)),[y+I,g+c*E+1,T+I].forEach((Z,X)=>A[X+3]=Math.max(A[X+3],Z))}return{from:M,count:w.length,room:A}})}),d=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,d),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW);let _=t[a].map(({points:v,order:b})=>{let x=new oe(e);return x.points(v,qe*4,[{at:0,count:3,type:r,offset:0},{at:1,count:3,type:r,offset:12},{at:2,count:2,type:r,offset:24}]),x.order(b),{shape:x,count:b.length}});this.crowds.set(a,{shapes:_,buffer:d,parts:f})}}get off(){return this.rails?0:this.lane/2}get lift(){return this.rails?.19:.05}pose(e){let t=Math.atan(ge(e));return{at:[e-Math.sin(t)*this.off,me(e)+this.lift,ie(e)+Math.cos(t)*this.off],yaw:t,pitch:Math.atan($t(e))}}spot(e){let t=(e%z+z)%z,{at:s,yaw:r}=this.pose(t);return{at:s,yaw:r,shift:e-t}}poses(e,t,s){let r=(e%z+z)%z,a=Math.min(1,s/12);if(this.rails)return _o.map(({part:m,back:f,turned:d},_)=>{let{at:v,yaw:b,pitch:x}=this.pose(r-f*24);return{part:m,turned:d,at:v,yaw:b,pitch:x,roll:Math.sin(t*1.7-_*.8)*.005*a}});let{at:i,yaw:n,pitch:l}=this.pose(r),u=this.vehicle==="coach"?.7:1,p=(Math.atan(ge(r+8))-n)*.6,c=Math.sin(t*.43)*.14*a;return[{part:"body",turned:!1,at:[i[0],i[1]+(Math.sin(t*9.1)*.006+Math.sin(t*5.3)*.008)*a*u,i[2]+c],yaw:n+Math.cos(t*.43)*.0035*a,pitch:l+Math.sin(t*3.1)*.0022*a,roll:p+Math.sin(t*2.2)*.0035*a}]}heightAt(e,t){let s=(e%z+z)%z,r=t-ie(s),{y:a}=Oe(s,r);return Math.abs(r)<this.lane+1?Math.max(a,me(s)+.05):a}floor(e){let t=this.rails?P.land.meadow:e.snowy>.5?P.land.snow:P.land.meadow,s=S(t),r=S(P.land.snow),a=O(e.high,e.lightColor,.35*Math.max(.15,e.light[1]));return[0,1,2].map(i=>F(s[i],r[i],e.snowy)*a[i]*.72)}resize(e,t,s){this.glass?.destroy(),this.glass=new U(this.gl,e,Math.ceil(t/2),Math.ceil(s/2),{depth:!0})}*seen(e,t){let s=Math.floor(e.at[0]/te);for(let r=-Math.ceil(t);r<=Math.ceil(t);r++){let a=s+r,i=(a+.5)*te-e.at[0],n=Math.max(0,Math.abs(i)/te-.5);if(n>t)continue;let l=Math.floor(a/pe);yield{part:a-l*pe,move:l*z,far:n}}}wetPlace({at:e,yaw:t,size:s}){return this.rails?null:{at:[e[0]+Math.sin(t)*this.off,e[1]+.01,e[2]-Math.cos(t)*this.off],along:s*4.5,across:this.lane*2}}light(e,t){let{mood:s,size:r,at:a,yaw:i}=e,n=s.lit[0],l=C(S(P.beam),5.5*n*(1+s.dark*.3)),u=t.spot([t.kind==="train"?.44:.48,0,.17]),p=k(.15,.5,s.cover)*(1-k(.72,.95,s.cover));return{...this.paints,u_front:u,u_frontWay:[Math.cos(i),-.012,Math.sin(i)],u_beam:l,u_middleAt:[a[0],a[1]+r*.2,a[2]],u_cabin:[r,s.lit[1]*s.dark*(t.kind==="car"?.12:.5)],u_passing:[e.time*11%1900,e.time*5%1900,.72*p],u_fall:[s.fall[0],s.snowy],u_snowColor:S(P.land.snow),u_snowLine:520,u_time:e.time,u_look:e.look}}reflect(e,t){let{gl:s,glass:r}=this;if(!r||this.rails||e.mood.fall[0]<.04)return;r.open(),s.clearColor(0,0,0,0),s.enable(s.DEPTH_TEST),s.depthFunc(s.LEQUAL),s.depthMask(!0),s.clear(s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT);let a=e.at[1]-.01;t.draw(e,{},{matrix:Ve(a),level:a},!0),r.close(),this.reflected=!0}things(e,t,s,r,a){let{gl:i}=this;for(let[n,{shapes:l,buffer:u,parts:p}]of this.crowds){let{far:c,fine:m,sway:f}=gr[n];if(a&&(n==="tuft"||n==="sleeper"))continue;e.set({u_sway:f,u_grass:n==="tuft"?1:0});let d=n==="sleeper"||n==="house"||n==="post"?1:.35+.65*r.crowd;for(let{part:_,move:v,far:b}of this.seen(t,a?.6:c*(.4+.6*r.crowd))){let{shape:x,count:w}=l[b<m&&!a?0:1],A=p[_].filter(({room:M})=>Mo(s,M,v));if(A.length){e.set({u_move:v}),i.bindVertexArray(x.vao);for(let{from:M,count:y}of A)x.link(u,To,[{at:3,count:4,type:i.FLOAT,offset:0,each:!0},{at:4,count:2,type:i.FLOAT,offset:16,each:!0}],M*To),i.drawElementsInstanced(i.TRIANGLES,w,i.UNSIGNED_SHORT,0,Math.ceil(y*d))}}}i.bindVertexArray(null)}clearWay(e,t,s){let[r,a]=[t[0]-e[0],t[2]-e[2]],i=Math.hypot(r,a)||1;return[r/i,a/i,i,s*(this.rails?.62:.95)]}drawShadow(e,t,s,r,a,i){this.darkProps.use({u_look:e,u_eye:t.at,u_time:a,u_clearWay:this.clearWay(t.at,s,r)}),this.things(this.darkProps,{...t,at:s},e,i,!0)}draw(e,t){let{gl:s}=this,{eye:r,common:a,mood:i}=e,n=this.light(e,t),l=(_,v,b,x,w=0,A=0)=>{for(let M=v;M<b;M++)Mo(e.look,_[M].room,x,w,A)&&s.drawElements(s.TRIANGLES,_[M].count,s.UNSIGNED_INT,_[M].from*4)},u=(_,{shape:v,lots:b},x)=>{let w=b.length/pe;s.bindVertexArray(v.vao);for(let{part:A,move:M}of this.seen(r,x))_.set({u_move:M}),l(b,A*w,(A+1)*w,M);s.bindVertexArray(null)},{trees:p}=P;this.props.use(a,n,{u_clearWay:this.clearWay(r.at,e.at,e.size),u_home:i.lit[0],u_leaf:S(p.leaf),u_leafLight:S(p.leafLight),u_mark:S(P.flowers[0])}),this.things(this.props,r,e.look,e.level,!1);let c=this.glass;this.way.use(a,n,{u_mirror:c.picture,u_mirrored:this.reflected?c.width/e.width:0}),u(this.way,this.road,5),this.reflected=!1,this.ground.use(a,n),u(this.ground,this.soil,yr),this.peaks.use(a,n);let f=((e.way-e.at[0]+r.at[0])%j+j)%j,d=j/B.parts;s.bindVertexArray(this.range.shape.vao);for(let _=-8;_<=8;_++){let v=Math.floor(f/d)+_,b=Math.floor(v/B.parts),x=r.at[0]-f+b*j;this.peaks.set({u_slide:[x,0,0]});let w=v-b*B.parts;for(let A of[w,B.parts+w])l(this.range.lots,A,A+1,x)}this.peaks.set({u_slide:[r.at[0],0,r.at[2]]}),s.bindVertexArray(this.ring.shape.vao),l(this.ring.lots,0,this.ring.lots.length,r.at[0],0,r.at[2]),s.bindVertexArray(null)}breath(e,t,s){let{mood:r,size:a,time:i,speed:n,yaw:l}=e,u=[Math.cos(l),0,Math.sin(l)],p=[-u[2],0,u[0]],c=Math.min(1,n/14)*Math.max(r.fall[0],r.snowy*.9);if(c>.05){let f=C(O(r.high,r.lightColor,.3),r.snowy>.3?1.05:.8);(this.rails?[[.3,.09],[-.3,.09],[-1.2,.09],[-1.9,.09]]:t.kind==="coach"?[[.27,.17],[-.3,.17]]:[[.27,.25],[-.29,.25]]).forEach(([_,v],b)=>{for(let x of[-1,1])for(let w=0;w<9;w++){let A=(i*2.1+w/9+b*.21+(x>0?.13:0))%1,M=Math.floor(i*2.1+w/9),y=O(O(e.at,u,_*a-A*a*.42),p,x*(v*a+A*a*.05));s.add({at:[y[0],y[1]+.12+A*(1-A*.5)*a*.075,y[2]],size:a*(.022+.075*A),color:f,alpha:.34*c*Math.sin(Math.PI*Math.sqrt(A)),seed:w*.37+M*.11+b})}})}let m=Math.max(r.air[2]*.9,r.fall[0]*.5,r.fall[1]*.4,r.dark*.16)*r.lit[0];if(m>.02){let f=S(P.beam),d=t.kind==="train"?[[.44,.062,.125]]:t.kind==="coach"?[[.49,.15,.135]]:[[.475,.17,.26]];for(let[_,v,b]of d)for(let x of[-1,1]){let w=t.spot([_,x*v,b]);for(let A=0;A<9;A++){let M=(A+.6)/9,y=M*M*26;s.add({at:[w[0]+u[0]*y,w[1]-y*.02,w[2]+u[2]*y],size:.35+y*.16,color:C(f,1.5),alpha:m*.24*(1-M)**1.6,glow:!0,along:u,stretch:1.9})}}}}destroy(){for(let e of[this.ground,this.peaks,this.props,this.darkProps,this.way])e.destroy();for(let{shape:e}of[this.soil,this.road,this.range,this.ring])e.destroy();for(let{shapes:e,buffer:t}of this.crowds.values()){this.gl.deleteBuffer(t);for(let{shape:s}of e)s.destroy()}this.glass?.destroy()}};var Ro=`${R}
in vec2 v_spot;
out vec4 color;
uniform sampler2D u_image;
uniform vec2 u_dot;
/** Au-dessus de quelle force la lumi\xE8re d\xE9borde ; z\xE9ro : tout. */
uniform float u_over1;
vec3 read(vec2 at) {
  vec3 c = min(texture(u_image, at).rgb, vec3(24.0));
  if (u_over1 <= 0.0) return c;
  float top = max(c.r, max(c.g, c.b));
  return c * smoothstep(u_over1 * 0.72, u_over1 * 1.9, top) / (1.0 + top * 0.12);
}
void main() {
  vec2 e = u_dot;
  vec3 c = read(v_spot) * 0.28;
  c += (read(v_spot + e) + read(v_spot - e) + read(v_spot + vec2(e.x, -e.y)) + read(v_spot + vec2(-e.x, e.y))) * 0.18;
  color = vec4(c, 1.0);
}`,ko=`${R}
in vec2 v_spot;
out vec4 color;
uniform sampler2D u_image;
uniform vec2 u_dot;
uniform float u_force;
void main() {
  vec2 e = u_dot;
  vec3 c = texture(u_image, v_spot).rgb * 4.0;
  c += (texture(u_image, v_spot + vec2(e.x, 0.0)).rgb + texture(u_image, v_spot - vec2(e.x, 0.0)).rgb + texture(u_image, v_spot + vec2(0.0, e.y)).rgb + texture(u_image, v_spot - vec2(0.0, e.y)).rgb) * 2.0;
  c += texture(u_image, v_spot + e).rgb + texture(u_image, v_spot - e).rgb + texture(u_image, v_spot + vec2(e.x, -e.y)).rgb + texture(u_image, v_spot + vec2(-e.x, e.y)).rgb;
  color = vec4(c / 16.0 * u_force, 1.0);
}`,Lo=`${R}
in vec2 v_spot;
in vec3 v_ray;
out vec4 color;
uniform sampler2D u_image;
uniform vec2 u_sunSpot;
uniform vec3 u_sunWay;
uniform float u_first;
uniform float u_stride;
uniform float u_frame;
uniform float u_wide;
${H}
float bright(vec2 at) {
  if (u_first < 0.5) return texture(u_image, at).r;
  vec4 c = texture(u_image, at);
  vec2 p = (at - u_sunSpot) * vec2(u_wide, 1.0);
  float sky = c.a * smoothstep(0.75, 0.05, length(p));
  return sky * min(1.0, max(c.r, c.g) * 0.8);
}
void main() {
  vec2 way = (u_sunSpot - v_spot) * u_stride / 14.0;
  vec2 at = v_spot + way * speckle(gl_FragCoord.xy, u_frame) * u_first;
  float sum = 0.0, weight = 1.0, total = 0.0;
  for (int i = 0; i < 14; i++) {
    sum += bright(clamp(at, 0.001, 0.999)) * weight;
    total += weight;
    weight *= 0.965;
    at += way;
  }
  color = vec4(vec3(sum / total), 1.0);
}`,Co=`${R}
uniform sampler2D u_image;
uniform vec2 u_sunSpot;
uniform float u_wide;
out vec2 v_spot;
/** Part du soleil que l'on voit : un nuage ou l'aile le cache peu \xE0 peu. */
flat out float v_seen;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  v_spot = p * 0.5 + 0.5;
  float seen = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.399963, r = sqrt(float(i) / 12.0) * 0.016;
    vec2 at = u_sunSpot + vec2(cos(a) / u_wide, sin(a)) * r;
    if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) seen += textureLod(u_image, at, 0.0).a;
  }
  v_seen = seen / 12.0;
  gl_Position = vec4(p, 0.0, 1.0);
}`,Do=`${R}
in vec2 v_spot;
flat in float v_seen;
out vec4 color;
uniform sampler2D u_image;
uniform sampler2D u_bloom;
uniform sampler2D u_raysImage;
uniform vec2 u_sunSpot;
uniform float u_wide;
uniform vec3 u_flareColor;
uniform vec3 u_raysColor;
uniform float u_exposure;
uniform float u_bloomForce;
/** Teinte des ombres, puis des lumi\xE8res. */
uniform vec3 u_shadowTint;
uniform vec3 u_lightTint;
/** Gouttes sur l'objectif, flocons fondus. */
uniform float u_drops;
uniform float u_time;
uniform float u_frame;
/** Apparition : 0 = noir, 1 = tout est l\xE0. */
uniform vec2 u_dot;
${H}
/** Des gouttes pos\xE9es, et quelques-unes qui glissent. Rend le d\xE9calage, et la nettet\xE9 de la goutte. */
vec3 beads(vec2 at, float cells, float share, float slide) {
  vec2 p = at * cells;
  float column = floor(p.x);
  p.y += slide * u_time * (0.25 + 0.5 * hash(vec2(column, 3.0))) + hash(vec2(column, 1.0)) * 9.0;
  vec2 id = floor(p), f = fract(p) - 0.5;
  float pick = hash(id + 11.0);
  // Le v\xE9hicule reste net : pas de goutte \xE0 sa hauteur.
  share *= smoothstep(0.17, 0.27, abs(v_spot.y - 0.52));
  if (pick > share) return vec3(0.0);
  vec2 off = (vec2(hash(id + 2.0), hash(id + 5.0)) - 0.5) * 0.5;
  vec2 d = (f - off) * vec2(1.0, 0.82);
  float life = 0.65 + 0.35 * sin(u_time * (0.25 + pick) + pick * 60.0);
  float size = (0.09 + 0.15 * fract(pick * 57.0)) * life;
  float r = length(d) / size;
  float body = smoothstep(1.0, 0.72, r);
  return vec3(d / size * body * (0.35 + 0.65 * r * r), body);
}
float ghost(vec2 p, vec2 at, float size, float ring) {
  float r = length(p - at) / size;
  return smoothstep(1.0, 0.86, r) * mix(1.0, smoothstep(0.30, 0.98, r), ring);
}
/** Courbe de cin\xE9ma : les couleurs de la palette restent telles quelles, seuls les blancs s'arrondissent. */
float soften(float x) { return x < 0.58 ? x : 0.58 + 0.42 * (1.0 - exp(-(x - 0.58) / 0.42)); }
vec3 film(vec3 x) {
  float top = max(x.r, max(x.g, x.b));
  vec3 kept = x * soften(top) / max(top, 1e-4);
  return mix(vec3(soften(x.r), soften(x.g), soften(x.b)), kept, 0.45);
}
void main() {
  vec2 at = v_spot;
  float bead = 0.0;
  if (u_drops > 0.0) {
    vec2 p = vec2(v_spot.x * u_wide, v_spot.y);
    vec3 a = beads(p, 11.0, 0.17 * u_drops, 0.06), b = beads(p + 3.7, 19.0, 0.15 * u_drops, 0.0), c = beads(p + 8.1, 34.0, 0.13 * u_drops, 0.0);
    vec2 push = a.xy + b.xy * 0.6 + c.xy * 0.4;
    bead = clamp(a.z + b.z + c.z, 0.0, 1.0);
    at = clamp(at - push * vec2(1.0 / u_wide, 1.0) * 0.085, 0.001, 0.999);
  }
  vec3 seen = texture(u_image, at).rgb;
  vec3 bloom = texture(u_bloom, at).rgb;
  if (bead > 0.0) seen = mix(seen, texture(u_bloom, at).rgb * 0.35 + seen * 0.85, bead * 0.6);
  seen += bloom * u_bloomForce;
  seen += u_raysColor * texture(u_raysImage, at).r;
  vec2 wide = vec2(u_wide, 1.0);
  if (v_seen > 0.0 && u_flareColor.r > 0.0) {
    vec2 p = (v_spot - 0.5) * wide, sun = (u_sunSpot - 0.5) * wide, d = p - sun;
    float force = v_seen * smoothstep(0.95, 0.35, length(sun));
    float star = 0.0;
    float turn = atan(d.y, d.x), r = length(d);
    for (int i = 0; i < 3; i++) star += pow(abs(cos(turn * 0.5 + float(i) * 1.0471976 + 0.35)), 260.0);
    vec3 flare = u_flareColor * (0.20 * exp(-r * 7.5) + star * 0.16 * exp(-r * 5.0) + 0.10 * exp(-abs(d.y) * 130.0) * exp(-abs(d.x) * 3.2));
    // Les reflets de la lentille, align\xE9s de l'autre c\xF4t\xE9 du centre.
    flare += vec3(1.0, 0.56, 0.36) * 0.030 * ghost(p, -sun * 0.42, 0.050, 0.35);
    flare += vec3(0.36, 0.86, 0.86) * 0.022 * ghost(p, -sun * 0.78, 0.105, 0.85);
    flare += vec3(1.0, 0.80, 0.42) * 0.036 * ghost(p, sun * 0.34, 0.026, 0.2);
    flare += vec3(0.62, 0.55, 1.0) * 0.018 * ghost(p, -sun * 1.25, 0.165, 0.92);
    flare += vec3(0.40, 0.90, 0.95) * 0.026 * ghost(p, sun * 0.62, 0.014, 0.0);
    float halo = abs(length(p + sun * 0.18) - 0.36);
    flare += vec3(1.0, 0.72, 0.5) * 0.012 * exp(-halo * 34.0) * smoothstep(0.1, 0.5, length(sun) + 0.2);
    seen += flare * force * max(u_flareColor.r, 0.5);
  }
  seen *= u_exposure;
  vec3 c = film(seen);
  float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c * u_shadowTint, c * u_lightTint, smoothstep(0.08, 0.72, light));
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.09);
  vec2 v = (v_spot - 0.5) * vec2(0.86, 1.0);
  c *= 1.0 - 0.34 * smoothstep(0.30, 0.86, length(v));
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  // Un grain tr\xE8s fin : sans lui, le ciel aurait des marches.
  float grain = hash(gl_FragCoord.xy + fract(u_frame * 0.618) * 61.0) + hash(gl_FragCoord.yx + fract(u_frame * 0.377) * 97.0) - 1.0;
  c += grain * (1.6 / 255.0 + 0.010 * (1.0 - abs(light * 2.0 - 1.0)));
  color = vec4(c, 1.0);
}`;var So=5,Ze=class{constructor(e,t){h(this,"gl",e);h(this,"depths",t);h(this,"halve");h(this,"swell");h(this,"rays");h(this,"final");h(this,"chain",[]);h(this,"beams",null);this.halve=new L(e,$,Ro),this.swell=new L(e,$,ko),this.rays=new L(e,$,Lo),this.final=new L(e,Co,Do)}resize(e,t){this.drop();let[s,r]=[e,t];for(let i=0;i<So;i++)[s,r]=[Math.max(2,Math.ceil(s/2)),Math.max(2,Math.ceil(r/2))],this.chain.push(new U(this.gl,this.depths,s,r));let a=()=>new U(this.gl,this.depths,Math.max(2,Math.ceil(e/4)),Math.max(2,Math.ceil(t/4)));this.beams=[a(),a()]}finish(e,t,s){let{gl:r,chain:a,beams:i}=this;if(!i)return;let{mood:n,common:l,look:u,eye:p}=e;r.disable(r.DEPTH_TEST),r.disable(r.BLEND);let c=()=>r.drawArrays(r.TRIANGLES,0,3),m=t,[f,d]=[e.width,e.height];a.forEach((g,T)=>{this.halve.use(l,{u_image:m,u_dot:[1/f,1/d],u_over1:T===0?1.25/n.exposure:0}),g.open(),c(),m=g.picture,[f,d]=[g.width,g.height]}),r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE);for(let g=So-1;g>0;g--)this.swell.use(l,{u_image:a[g].picture,u_dot:[1/a[g].width,1/a[g].height],u_force:.85}),a[g-1].open(),c();r.disable(r.BLEND);let[_,v,b]=n.sunWay,x=[0,1,3].map(g=>u[g]*_+u[4+g]*v+u[8+g]*b),w=p.ahead[0]*_+p.ahead[1]*v+p.ahead[2]*b,A=w>.02?[x[0]/x[2]*.5+.5,x[1]/x[2]*.5+.5]:[-9,-9],M=Math.max(0,Math.min(1,(w-.45)/.35)),y=e.width/e.height;if(M>0&&n.rays[0]>.002){let g={u_sunSpot:A,u_wide:y,u_frame:e.frame%64};this.rays.use(l,g,{u_image:t,u_first:1,u_stride:.82}),i[0].open(),c(),this.rays.use(l,g,{u_image:i[0].picture,u_first:0,u_stride:.07}),i[1].open(),c()}r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,s.width,s.height),this.final.use(l,{u_image:t,u_bloom:a[0].picture,u_raysImage:i[1].picture,u_sunSpot:A,u_wide:y,u_flareColor:M>0?n.flare:[0,0,0],u_raysColor:n.rays.map(g=>g*M),u_exposure:n.exposure,u_bloomForce:n.bloom,u_shadowTint:n.shadeTint,u_lightTint:n.lightTint,u_drops:Math.min(1,n.fall[0]*1.1),u_time:e.time,u_frame:e.frame%512,u_dot:[1/e.width,1/e.height]}),c()}drop(){for(let e of[...this.chain,...this.beams??[]])e.destroy();this.chain=[],this.beams=null}destroy(){this.drop();for(let e of[this.halve,this.swell,this.rays,this.final])e.destroy()}};var Vo={plane:{low:-24,high:72,near:.55,far:2.1},train:{low:2,high:60,near:.55,far:2.2},coach:{low:2,high:60,near:.55,far:2.4},car:{low:2,high:60,near:.6,far:2.8},boat:{low:2.5,high:65,near:.6,far:2.4}},Ar=2.6,zo=4,Fr=4,Tr=.055,Po=420,Bo=9,Mr={plane:14,train:8,coach:8,car:9,boat:12};function No(o,e,t){let s=e<-7,r=s||e<15,a=r?t+(s?Ge.side:0)+180+5:t+(o==="plane"?120:62),i=o==="train"?[34,-34]:r?[38,142,-142,-38]:[38,-38],n=i[0];for(let p of i)Math.abs(Be(p,a))<Math.abs(Be(n,a))&&(n=p);let l=Be(n,a),u=o==="train"?5:14;return{yaw:n+Math.max(-u,Math.min(u,l)),pitch:Mr[o],zoom:1}}var Qe=class{constructor(e,t,s=!1){h(this,"limits",t);h(this,"calm",s);h(this,"yaw");h(this,"pitch");h(this,"zoom");h(this,"spin",0);h(this,"lift",0);h(this,"held",!1);h(this,"idle",zo);h(this,"way",1);h(this,"goal",null);this.yaw=e.yaw,this.pitch=e.pitch,this.zoom=e.zoom}get moving(){return this.held||!this.calm||Math.abs(this.spin)+Math.abs(this.lift)>.05||this.goal!==null||this.outside()!==0}grab(){this.held=!0,this.idle=0,this.spin=this.lift=0,this.goal=null}drag(e,t,s){let{low:r,high:a}=this.limits,i=this.pitch<r?r-this.pitch:this.pitch>a?this.pitch-a:0;if(this.yaw+=e,this.pitch+=t/(1+i*.9),this.pitch=Math.max(r-Bo,Math.min(a+Bo,this.pitch)),s>0){let n=l=>Math.max(-Po,Math.min(Po,l));this.spin=this.spin*.45+n(e/s)*.55,this.lift=this.lift*.45+n(t/s)*.55}Math.abs(e)>.05&&(this.way=Math.sign(e))}pinch(e){this.idle=0,this.goal=null,this.zoom=Math.max(this.limits.near,Math.min(this.limits.far,this.zoom*e))}release(e=!1){this.held=!1,this.idle=0,(e||this.calm)&&(this.spin=this.lift=0)}turn(e,t=1){this.idle=0,this.spin=this.lift=0;let s=this.goal??{yaw:this.yaw,zoom:this.zoom};this.goal={yaw:s.yaw+e,zoom:Math.max(this.limits.near,Math.min(this.limits.far,s.zoom*t))}}outside(){let{low:e,high:t}=this.limits;return this.pitch<e?e-this.pitch:this.pitch>t?t-this.pitch:0}step(e){let t=Math.min(.1,e);if(this.held)return;if(this.idle+=t,this.goal){let a=this.calm?1:1-Math.exp(-t*5);this.yaw+=(this.goal.yaw-this.yaw)*a,this.zoom+=(this.goal.zoom-this.zoom)*a,Math.abs(this.goal.yaw-this.yaw)<.05&&Math.abs(this.goal.zoom-this.zoom)<.002&&(this.goal=null);return}let s=Math.pow(Tr,t);this.yaw+=this.spin*t,this.pitch+=this.lift*t,this.spin*=s,this.lift*=s,Math.abs(this.spin)<.05&&(this.spin=0),Math.abs(this.lift)<.05&&(this.lift=0);let r=this.outside();r!==0&&(this.lift=0,this.pitch+=Math.abs(r)<.02?r:r*(1-Math.exp(-t*9))),this.calm||(this.yaw+=this.way*Ar*k(0,1,se((this.idle-zo)/Fr))*t),Math.abs(this.yaw)>720&&(this.yaw%=360)}};var Uo=`${R}
layout(location = 0) in vec4 a_place;
layout(location = 1) in vec4 a_color;
/** Sorte (0 : lueur, 1 : vapeur), hasard, \xE9tirement le long de \`a_along\`. */
layout(location = 2) in vec3 a_kind;
layout(location = 3) in vec3 a_along;
uniform mat4 u_look;
uniform vec3 u_eye;
uniform vec3 u_right;
uniform vec3 u_up;
/** Taille d'un pixel \xE0 un m\xE8tre de l'\u0153il : une lueur ne descend jamais en dessous. */
uniform float u_least;
out vec2 v_corner;
out vec4 v_color;
flat out vec2 v_kind;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  v_corner = corner;
  v_kind = a_kind.xy;
  float far = distance(a_place.xyz, u_eye);
  float size = max(a_place.w, far * u_least);
  v_color = a_color;
  vec3 right = u_right, up = u_up;
  if (a_kind.z > 0.0) {
    vec3 eye = normalize(u_eye - a_place.xyz);
    right = normalize(a_along + 1e-5);
    up = normalize(cross(eye, right) + 1e-5);
    right *= a_kind.z;
  }
  // Une lueur se tient un peu en avant de son feu : la route ne la coupe pas en deux.
  vec3 place = a_place.xyz + (a_kind.x < 0.5 ? normalize(u_eye - a_place.xyz) * size * 0.7 : vec3(0.0));
  gl_Position = u_look * vec4(place + (right * corner.x + up * corner.y) * size, 1.0);
}`,Io=`${R}
in vec2 v_corner;
in vec4 v_color;
flat in vec2 v_kind;
out vec4 color;
uniform sampler2D u_detail;
uniform float u_time;
void main() {
  float r = length(v_corner);
  if (r > 1.0) discard;
  if (v_kind.x < 0.5) {
    float soft = 1.0 - r;
    float glow = soft * soft * soft * 0.55 + smoothstep(0.16, 0.0, r) * 1.6;
    color = vec4(v_color.rgb * glow * v_color.a, 0.0);
    return;
  }
  vec2 at = v_corner * 0.16 + v_kind.y;
  float a = texture(u_detail, at + u_time * 0.004).a, b = texture(u_detail, at * 2.7 - u_time * 0.007).a;
  float body = smoothstep(0.0, 0.62, (1.0 - r * r) * (0.35 + a * 0.75 + b * 0.35) - 0.28);
  color = vec4(v_color.rgb, 1.0) * body * v_color.a;
}`;var ke=14,bt=600,Je=class{constructor(e,t){h(this,"gl",e);h(this,"detail",t);h(this,"pass");h(this,"shape");h(this,"buffer");h(this,"data",new Float32Array(bt*ke));h(this,"count",0);this.pass=new L(e,Uo,Io),this.shape=new oe(e);let s=e.FLOAT;this.buffer=this.shape.points(bt*ke*4,ke*4,[{at:0,count:4,type:s,offset:0,each:!0},{at:1,count:4,type:s,offset:16,each:!0},{at:2,count:3,type:s,offset:32,each:!0},{at:3,count:3,type:s,offset:44,each:!0}],e.DYNAMIC_DRAW)}add({at:e,size:t,color:s,alpha:r,glow:a=!1,seed:i=0,along:n,stretch:l=1}){this.count>=bt||r<=.002||this.data.set([...e,t,...s,r,a?0:1,i,n?l:0,...n??[0,0,0]],this.count++*ke)}draw({look:e,eye:t,height:s,common:r,time:a}){let{gl:i}=this;this.count>0&&(i.bindBuffer(i.ARRAY_BUFFER,this.buffer),i.bufferSubData(i.ARRAY_BUFFER,0,this.data,0,this.count*ke),i.enable(i.BLEND),i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE_MINUS_SRC_ALPHA),i.depthMask(!1),this.pass.use(r,{u_look:e,u_right:t.right,u_up:t.up,u_detail:this.detail,u_time:a,u_least:2.2/s}),i.bindVertexArray(this.shape.vao),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,4,this.count),i.bindVertexArray(null),i.depthMask(!0),i.disable(i.BLEND)),this.count=0}destroy(){this.pass.destroy(),this.shape.destroy()}};var et=9,Oo=`
uniform vec4 u_waves[${et}];
uniform float u_time;
/** Rend le d\xE9placement ; \`n\` : pentes ; \`tight\` : l\xE0 o\xF9 la cr\xEAte se resserre et mousse. */
vec3 swell(vec2 at, float far, out vec2 slope, out float tight) {
  vec3 p = vec3(0.0); slope = vec2(0.0); tight = 0.0;
  for (int i = 0; i < ${et}; i++) {
    vec4 w = u_waves[i];
    // Au loin, les petites vagues se perdent dans l'image : on les laisse au bruit.
    float keep = 1.0 - smoothstep(w.w * 9.0, w.w * 34.0, far);
    if (keep <= 0.0) continue;
    float k = 6.2831853 / w.w, a = w.z * keep;
    float f = k * dot(w.xy, at) - sqrt(9.81 * k) * u_time;
    float s = sin(f), c = cos(f);
    p += vec3(w.x * a * c * 0.78, a * s, w.y * a * c * 0.78);
    slope += w.xy * k * a * c;
    tight += k * a * s;
  }
  return p;
}`,Go=`${R}
layout(location = 0) in vec2 a_ring;
uniform vec3 u_eye;
uniform mat4 u_look;
uniform vec2 u_flow;
out vec3 v_world;
out vec2 v_flat;
${Oo}
void main() {
  // Un disque de mailles serr\xE9es sous l'\u0153il, de plus en plus larges vers l'horizon.
  vec2 at = u_eye.xz * 0.0 + a_ring;
  float far = length(at - u_eye.xz);
  vec2 slope; float tight;
  vec3 p = swell(at + u_flow, far, slope, tight);
  v_flat = at;
  v_world = vec3(at.x, 0.0, at.y) + p;
  gl_Position = u_look * vec4(v_world, 1.0);
}`,qo=`${R}
in vec3 v_world;
in vec2 v_flat;
out vec4 color;
uniform vec3 u_eye;
uniform vec2 u_flow;
uniform vec3 u_light;
uniform vec3 u_lightColor;
uniform vec3 u_deepSea;
uniform vec3 u_shallow;
uniform vec3 u_foam;
uniform sampler2D u_detail;
uniform sampler2D u_mirror;
uniform float u_mirrored;
uniform vec2 u_fall;
/** Longueur du bateau, sa vitesse (0 \xE0 1). */
uniform vec2 u_boat;
uniform vec4 u_lamps;
${H}${K}${de}${Ae}${Fe}${Oo}
float sq(float x) { return x * x; }
float five(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * x * x; }
void main() {
  vec2 at = v_flat + u_flow;
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec2 slope; float tight;
  swell(at, far, slope, tight);
  float crest = v_world.y;

  // Le sillage, dans le rep\xE8re du bateau : il avance vers les x.
  vec2 b = v_flat / u_boat.x;
  float back = -0.38 - b.x, side = abs(b.y);
  float spread = 0.10 + max(back, 0.0) * 0.17;
  float churn = back > -0.10 ? exp(-sq(side / spread) * 1.6) * smoothstep(-0.10, 0.05, back) * exp(-max(back, 0.0) * 0.34) : 0.0;
  float from = 0.47 - b.x;
  float arm = from > 0.0 ? exp(-sq((side - 0.025 - from * 0.30 - 0.10 * sqrt(max(from, 0.0))) / (0.020 + max(from, 0.0) * 0.055))) * exp(-from * 0.62) * smoothstep(0.0, 0.10, from) : 0.0;
  float hull = smoothstep(0.075, 0.0, length(vec2(max(abs(b.x) - 0.24, 0.0) * 0.72, side)) - 0.185);
  float wake = (churn * 0.95 + arm * 0.85) * u_boat.y + hull * (0.30 + 0.50 * u_boat.y);
  float herring = sin((from * 1.6 + side * 2.6) * 17.0) * exp(-side * 0.7) * smoothstep(0.32, 0.10, side / (from + 0.12)) * step(0.0, from) * exp(-max(from, 0.0) * 0.35) * u_boat.y;

  // Rides fines, \xE0 trois tailles qui glissent l'une sur l'autre.
  float near = exp(-far / 90.0), wideNear = exp(-far / 620.0);
  vec2 r1 = texture(u_detail, at / 41.0 + u_time * vec2(0.011, 0.007)).rg - 0.5;
  vec2 r2 = texture(u_detail, at.yx / 13.5 - u_time * vec2(0.017, 0.023)).rg - 0.5;
  vec2 r3 = texture(u_detail, at / 4.1 + u_time * vec2(0.05, -0.04)).rg - 0.5;
  vec2 fine = r1 * 0.34 * mix(0.45, 1.0, wideNear) + r2 * 0.30 * wideNear + r3 * 0.22 * near;
  slope += fine * mix(1.0, 0.6, wake) + herring * 0.05;
  if (u_fall.x > 0.0) {
    // Les gouttes font des ronds.
    for (int i = 0; i < 2; i++) {
      vec2 g = at * (1.15 + float(i) * 0.7) + float(i) * 7.3, id = floor(g), f = fract(g) - 0.5;
      float t = fract(u_time * 1.4 + hash(id)), d = length(f - (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.4);
      slope += normalize(f + 1e-4) * sin((d - t * 0.42) * 46.0) * exp(-abs(d - t * 0.42) * 26.0) * (1.0 - t) * 0.55 * u_fall.x * near;
    }
  }
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  float ndv = max(dot(n, eye), 0.0);

  // De loin, la surface est faite de mille facettes : le reflet s'\xE9tale.
  float rough = mix(0.16, 0.055, wideNear);
  float fresnel = 0.022 + 0.978 * five(1.0 - max(dot(normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.25)), eye), 0.0));
  fresnel = min(fresnel, mix(0.62, 0.86, wideNear));
  vec3 bounce = reflect(-eye, n);
  bounce.y = abs(bounce.y) + 0.02;
  vec3 mirror = aroundAt(normalize(bounce), 1.0 + rough * 12.0);
  float shade = shadeAt(v_world, n);

  // La lumi\xE8re traverse les cr\xEAtes : turquoise \xE0 contre-jour.
  float tall = smoothstep(-0.7, 1.5, crest);
  vec3 body = mix(u_deepSea, u_shallow, 0.12 + 0.30 * tall * tall);
  vec3 above = aroundAt(vec3(0.0, 1.0, 0.0), 5.4);
  float through = pow(max(dot(-eye, normalize(u_light + vec3(0.0, -0.15, 0.0))), 0.0), 3.0) * smoothstep(-0.2, 1.4, crest) * (1.0 - ndv);
  vec3 seen = body * (above * 1.15 + u_lightColor * (0.20 + 0.60 * max(u_light.y, 0.0)) * mix(0.45, 1.0, shade));
  seen += u_shallow * u_lightColor * (through * 1.3 + 0.10 * tall * max(0.0, dot(n, u_light)));
  seen += u_shallow * churn * u_boat.y * 0.30 * (above + u_lightColor * 0.4);

  if (u_mirrored > 0.0) {
    vec2 spot = gl_FragCoord.xy / vec2(textureSize(u_mirror, 0)) * u_mirrored + n.xz * vec2(0.05, 0.10);
    vec4 boat = texture(u_mirror, spot);
    mirror = mix(mirror, boat.rgb, boat.a * 0.92 * (1.0 - wake * 0.7));
  }
  seen = mix(seen, mirror, fresnel);

  // Le chemin de soleil : une nappe douce, et des \xE9clats qui scintillent.
  vec3 h = normalize(u_light + eye);
  float nh = max(dot(n, h), 0.0);
  float a2 = rough * rough;
  float k = nh * nh * (a2 - 1.0) + 1.0;
  float sheet = a2 / (3.14159 * k * k);
  float facet = pow(max(0.0, texture(u_detail, at / 2.3 + u_time * vec2(0.03, 0.05)).b), 2.0) + pow(max(0.0, texture(u_detail, at.yx / 7.9 - u_time * 0.021).b), 2.0);
  float f = 0.022 + 0.978 * five(1.0 - max(dot(h, eye), 0.0));
  seen += u_lightColor * f * min(sheet * 0.5, 26.0) * (0.55 + facet * 1.5) * mix(0.15, 1.0, shade) * (1.0 - wake * 0.6);

  // L'\xE9cume : en filets sur les cr\xEAtes, en nappe derri\xE8re le bateau.
  float net1 = texture(u_detail, at / 11.0 + slope * 0.05).b, net2 = texture(u_detail, at.yx / 4.3 + 0.31).b, soft = texture(u_detail, at / 37.0).a;
  float lace = net1 * 0.62 + net2 * 0.5;
  float caps = smoothstep(0.42, 0.95, tight + (soft - 0.5) * 0.9) * mix(0.4, 1.0, wideNear);
  float want = clamp(max(wake * (0.75 + soft * 0.6), caps * 0.85), 0.0, 1.0);
  float foam = smoothstep(1.0 - want, 1.0 - want * 0.35 + 0.02, lace * 0.72 + want * 0.42) * smoothstep(0.02, 0.2, want);
  vec3 white = u_foam * (above * 0.95 + u_lightColor * (0.35 + 0.65 * max(dot(n, u_light), 0.0)) * mix(0.35, 1.0, shade));
  seen = mix(seen, white, foam * mix(0.55, 0.94, near));

  // La nuit, les hublots et les feux posent leur couleur sur l'eau.
  seen += u_lamps.rgb * u_lamps.a * exp(-dot(b, b) * 5.0) * (0.10 + foam * 0.5 + 0.5 * pow(ndv, 0.5) * max(0.0, fine.x + 0.12) * 4.0);
  color = vec4(hazed(seen, -eye, far, 3.0), 0.0);
}`;var Rr=[[158,.62,74],[186,.42,47],[131,.3,31],[204,.2,21],[166,.135,13.7],[112,.1,9.6],[221,.066,6.4],[147,.045,4.3],[193,.03,2.9]],Le=190,ae=220,kr=42e3,Wo=.045;function Ho(o){let e=new Float32Array(et*4);return Rr.forEach(([t,s,r],a)=>{let i=t*Math.PI/180;e.set([Math.cos(i),Math.sin(i),s*(1+o*(a<3?1.1:.7)),r],a*4)}),e}function Lr(o,e,t,s,r=4){let[a,i,n]=[0,0,0];for(let l=0;l<r;l++){let[u,p,c,m]=o.subarray(l*4,l*4+4),f=Math.PI*2/m,d=f*(u*e+p*t)-Math.sqrt(9.81*f)*s;a+=c*Math.sin(d),i+=u*f*c*Math.cos(d),n+=p*f*c*Math.cos(d)}return{y:a,dx:i,dz:n}}var tt=class{constructor(e,t){h(this,"gl",e);h(this,"textures",t);h(this,"pass");h(this,"shape");h(this,"count");h(this,"glass",null);h(this,"waves",Ho(0));h(this,"rough",0);h(this,"flow",0);h(this,"clock",0);h(this,"reflected",!1);this.pass=new L(e,Go,qo);let s=new Float32Array((Le+1)*(ae+1)*2),r=0;for(let i=0;i<=Le;i++){let n=i/Le,l=.4+60*n+(kr-60)*Math.pow(n,9);for(let u=0;u<=ae;u++){let p=u/ae*Math.PI*2;s[r++]=Math.cos(p)*l,s[r++]=Math.sin(p)*l}}let a=new Uint32Array(Le*ae*6);r=0;for(let i=0;i<Le;i++)for(let n=0;n<ae;n++){let l=i*(ae+1)+n;a.set([l,l+ae+1,l+1,l+1,l+ae+1,l+ae+2],r),r+=6}this.count=r,this.shape=new oe(e),this.shape.points(s,8,[{at:0,count:2,type:e.FLOAT,offset:0}]),this.shape.order(a)}resize(e,t,s){this.glass?.destroy(),this.glass=new U(this.gl,e,Math.ceil(t/2),Math.ceil(s/2),{depth:!0})}afloat(e,t,s){let a=[[.3,0],[-.3,0],[0,.16],[0,-.16]].map(([n,l])=>Lr(this.waves,e[0]+n*44+this.flow,e[2]+l*44,s,4).y),i=(a[0]+a[1]+a[2]+a[3])/4;return{at:[e[0],i*.85-Wo*44,e[2]],yaw:t+Math.sin(s*.23)*.012,pitch:(a[0]-a[1])/(.6*44)*.9+.012,roll:(a[3]-a[2])/(.32*44)*.75+Math.sin(s*.61)*.014}}reflect(e,t){let{gl:s,glass:r}=this;r&&(r.open(),s.clearColor(0,0,0,0),s.enable(s.DEPTH_TEST),s.depthFunc(s.LEQUAL),s.depthMask(!0),s.clear(s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT),t.draw(e,{},{matrix:Ve(0),level:0},!0),r.close(),this.reflected=!0)}draw(e){let{gl:t,glass:s}=this,{mood:r,common:a,look:i}=e,n=Math.max(r.fall[0]*.7,r.storm);Math.abs(n-this.rough)>.002&&(this.rough=F(this.rough,n,e.dt>0?Math.min(1,e.dt):1),this.waves=Ho(this.rough)),this.flow=e.way,this.clock=e.time;let{sea:l}=P,u=1-r.dark*.35;this.pass.use(a,{u_look:i,u_flow:[e.way,0],u_waves:this.waves,u_time:e.time,u_detail:this.textures.detail,u_deepSea:C(S(l.deep),u),u_shallow:C(S(l.shallow),u),u_foam:S(l.foam),u_fall:r.fall,u_boat:[e.size,Math.min(1,e.speed/8)],u_lamps:[1,.62,.26,r.lit[1]*.5],u_mirrored:s&&this.reflected?.5*(s.width/(e.width/2)):0,...s?{u_mirror:s.picture}:{}}),t.bindVertexArray(this.shape.vao),t.drawElements(t.TRIANGLES,this.count,t.UNSIGNED_INT,0),t.bindVertexArray(null),this.reflected=!1}breath(e,t,s){let{mood:r,size:a,time:i,speed:n}=e,l=O(r.high,r.lightColor,.3),u=t.spot([-.062,0,.6]);for(let m=0;m<16;m++){let f=(m+i*.8%1)/16,d=Math.floor(i*.8)-m;s.add({at:[u[0]-f*a*.95,u[1]+Math.pow(f,.7)*a*.24,u[2]+Math.sin(d*1.7)*f*a*.05+f*a*.1],size:a*(.018+.1*f),color:l,alpha:.34*Math.min(1,f*8)*(1-f)**1.5,seed:d*.173})}let p=Math.min(1,n/8);if(p<.05)return;let c=C(O(r.high,r.lightColor,.75),1.1);for(let m of[-1,1])for(let f=0;f<12;f++){let d=(i*1.5+f*.618)%1,_=t.spot([.44-.03*(f%4),m*(.04+.025*(f%4)),Wo]);s.add({at:[_[0]-d*a*.16,Math.max(.1,_[1]+(.7+2.4*Math.sin(d*Math.PI))*.6),_[2]+m*d*a*.085],size:a*(.012+.03*d),color:c,alpha:.42*p*Math.sin(d*Math.PI)*(.5+.5*Math.sin(f*4.1)),seed:f*.31+Math.floor(i*1.5+f*.618)*.19})}}destroy(){this.pass.destroy(),this.shape.destroy(),this.glass?.destroy()}};var Cr=`
#ifdef SEA
#define EDGE 7.0
#else
#define EDGE 4.0
#endif
uniform sampler3D u_noise;
/** O\xF9 en est le nuage qui d\xE9file (m\xE8tres). */
uniform vec3 u_drift;
/** Bas et haut de la couche (m\xE8tres), part du ciel couverte, \xE9paisseur. */
uniform vec4 u_slab;
/** Taille des bulles, bosses des sommets, hauteur des tours. */
uniform vec3 u_puff;
vec4 noise(vec3 p) { return textureLod(u_noise, p, 0.0); }

uniform vec3 u_eye;
uniform float u_open;
/** Creux entre deux bulles (0) ou sommet d'une bulle (1), au dernier endroit regard\xE9. */
float g_crest = 1.0;

/** Dans un nuage : plus grand que z\xE9ro. \`fine\` : avec les petits d\xE9tails. */
float bodyAt(vec3 p, bool fine) {
  vec3 q = p + u_drift;
#ifdef SEA
  float wide = noise(vec3(q.xz / 6900.0, 0.31)).r;
  float mid = noise(vec3(q.zx / 2300.0, 0.73)).r;
  float land = wide * 0.6 + mid * 0.4;
  // Vers l'horizon, la mer s'aplatit : une ligne nette au loin, de gros nuages tout pr\xE8s.
  float calm = smoothstep(2600.0, 11000.0, distance(p.xz, u_eye.xz));
  float tower = smoothstep(0.50, 0.72, land) * (1.0 - calm * 0.8);
  float top = mix(u_slab.x, u_slab.y, clamp(0.66 + (land - 0.5) * mix(2.1, 0.5, calm) + (u_slab.z - 0.7) * 0.6, 0.0, 1.0)) + tower * tower * u_puff.z;
  // Des masses rondes, s\xE9par\xE9es par de vrais creux.
  float mass = noise(vec3(q.x / 3300.0, q.y / 5200.0 + 0.2, q.z / 3300.0)).g;
  float s = (top - p.y) / 165.0 + (mass - 0.60) * mix(6.0, 1.6, calm);
  // Dans la couche, l'avion garde une trou\xE9e autour de lui : on voit les murs de nuages, pas du gris partout.
  s = min(s, 2.4) - u_open * 4.6 * (1.0 - smoothstep(420.0, 1500.0, length(p * vec3(0.62, 1.25, 1.0))));
  if (s < -2.2 || s > 2.6) { g_crest = 0.6; return s; }
#else
  float wide = noise(vec3(q.xz / 21000.0, 0.31)).r;
  float cells = noise(vec3(q.xz / 9000.0, 0.62)).g;
  float land = wide * 0.62 + cells * 0.46;
  float tall = (p.y - u_slab.x) / (u_slab.y - u_slab.x);
  if (tall < 0.0 || tall > 1.0) return -1.0;
  float room = land - mix(0.80, 0.30, u_slab.z);
  // Dessous plat, dessus en d\xF4me : plus le nuage est large, plus il monte.
  float s = room * 7.0 - tall * tall * 2.4 - smoothstep(0.09, 0.0, tall) * 1.6 - tall * 0.55;
  if (s < -1.9) return s;
#endif
  float r = u_puff.x;
  float big = noise(q / r).g;
  s += (big - 0.60) * 3.6 * u_puff.y;
  float small = noise(q.zxy / (r * 0.29) + 0.37).g;
  s += (small - 0.58) * 2.1 * u_puff.y;
  g_crest = big * 0.55 + small * 0.45;
  if (fine) {
    s += (noise(q.yzx / (r * 0.095)).b - 0.55) * 0.72 * u_puff.y;
    s += (noise(q.zxy / (r * 0.036)).b - 0.55) * 0.24 * u_puff.y;
  }
  return s;
}
float thickAt(vec3 p, bool fine) { return clamp(bodyAt(p, fine) * EDGE, 0.0, 1.0); }`,Dr=`
/** Vers la lumi\xE8re (soleil ou lune), et sa couleur. */
uniform vec3 u_light;
uniform vec3 u_lightColor;
/** Lumi\xE8re du ciel dans les creux, puis sur les sommets. */
uniform vec3 u_deepColor;
uniform vec3 u_highColor;
uniform float u_flash;
/** Longueur du v\xE9hicule : son ombre tombe sur la mer de nuages. Z\xE9ro : pas d'ombre. */
uniform float u_plane;
float lobe(float mu, float g) { float k = 1.0 + g * g - 2.0 * g * mu; return (1.0 - g * g) / (k * sqrt(k)); }

vec3 litAt(vec3 p, float mu) {
  float crest = smoothstep(0.44, 0.74, g_crest);
  float path = 0.0, step_ = u_puff.x * 0.011, along = 0.0;
  for (int i = 0; i < LIGHT_STEPS; i++) {
    along += step_;
    path += thickAt(p + u_light * along, i < 2) * step_;
    step_ *= 1.9;
  }
  float deep = path * u_slab.w;
  vec3 glow = u_lightColor;
  // Un liser\xE9 d'or au bord, l\xE0 o\xF9 la lumi\xE8re traverse ; puis deux rebonds, de plus en plus doux.
  float sun = exp(-deep) * mix(0.80, min(lobe(mu, 0.56), 3.0), exp(-deep * 1.1)) + 0.27 * exp(-deep * 0.34) + 0.09 * exp(-deep * 0.10);
#ifdef SEA
  sun *= mix(1.12, 1.30, smoothstep(0.12, 0.45, u_light.y));
  float high = clamp((p.y - u_slab.x) / (u_slab.y - u_slab.x + u_puff.z * 0.5), 0.0, 1.0);
  if (u_plane > 0.0) {
    float back = dot(p, u_light);
    float away = length(p - u_light * back) / u_plane;
    if (back < 0.0) sun *= mix(0.35, 1.0, smoothstep(0.18, 0.62, away));
  }
#else
  float high = clamp((p.y - u_slab.x) / (u_slab.y - u_slab.x) * 1.5 + 0.12, 0.0, 1.0);
#endif
  // Les bords fins laissent passer la lumi\xE8re, le c\u0153ur est plus dense.
  vec3 ambient = mix(u_deepColor, u_highColor, high * high * (3.0 - 2.0 * high)) * (0.52 + 0.48 * exp(-deep * 0.35)) * mix(0.50, 1.14, crest);
#ifdef SEA
  // Le soleil haut \xE9claire tout pareil : les creux entre les bulles redonnent leur rondeur aux masses.
  float noon = smoothstep(0.14, 0.50, u_light.y);
  sun *= mix(1.0, mix(0.62, 1.34, crest) * mix(0.86, 1.10, high), noon);
  // En plein jour, un nuage est blanc, pas cr\xE8me.
  glow = mix(glow, vec3(0.96, 1.0, 1.04) * dot(glow, vec3(0.3, 0.55, 0.15)) * 1.16, noon * 0.85);
#endif
  return glow * sun * 0.60 + ambient + vec3(0.72, 0.78, 1.0) * u_flash * exp(-length(p.xz - vec2(900.0, 500.0)) / 1500.0);
}`,yt=(o,e,t)=>`${R}
#define STEPS ${e}
#define LIGHT_STEPS ${t}
${o?"#define SEA":""}
in vec3 v_ray;
layout(location = 0) out vec4 far_;
layout(location = 1) out vec4 near_;
layout(location = 2) out vec4 away_;
uniform float u_frame;
/** Distance du v\xE9hicule : ce qui est devant lui est gard\xE9 \xE0 part. */
uniform float u_meet;
uniform float u_reach;
${H}${K}${Cr}${Dr}
void main() {
  vec3 ray = normalize(v_ray);
  float low = u_slab.x, high = u_slab.y;
#ifdef SEA
  high += u_puff.z + 60.0;
#endif
  float a = (low - u_eye.y) / ray.y, b = (high - u_eye.y) / ray.y;
  float from = max(0.0, min(a, b)), to = min(u_reach, max(a, b));
  if (abs(ray.y) < 1e-4) { from = 0.0; to = u_eye.y > low && u_eye.y < high ? u_reach : -1.0; }
  far_ = vec4(0.0, 0.0, 0.0, 1.0); near_ = far_; away_ = vec4(u_reach, 0.0, 0.0, 1.0);
  if (to <= from) return;
  float mu = dot(ray, u_light);
  vec3 light = vec3(0.0);
  float clear = 1.0, mean = 0.0, weight = 0.0;
#ifdef SEA
  float base = u_puff.x * 0.012, grow = 0.028;
#else
  float base = max((to - from) / float(STEPS), 60.0), grow = 0.0;
#endif
  float t = from, d = base + from * grow;
  t += d * speckle(gl_FragCoord.xy, u_frame);
  bool met = false;
  for (int i = 0; i < STEPS; i++) {
    if (t > to || clear < 0.015) break;
    if (!met && t > u_meet) { met = true; near_ = vec4(light, clear); }
    vec3 p = u_eye + ray * t;
    float s = bodyAt(p, true);
    d = base + t * grow;
    if (s > 0.0) {
      float thick = clamp(s * EDGE, 0.0, 1.0) * u_slab.w;
      // L'air du lointain prend la couleur du ciel.
      vec3 seen = mix(litAt(p, mu), skyAt(normalize(vec3(ray.x, 0.03, ray.z))), 1.0 - exp(-pow(t / u_reach * 1.65, 1.8)));
      float pass_ = exp(-thick * d);
      light += clear * seen * (1.0 - pass_);
      mean += t * clear * (1.0 - pass_); weight += clear * (1.0 - pass_);
      clear *= pass_;
    } else d *= clamp(-s * 1.1, 1.0, 2.6);
    t += d;
  }
  if (!met) near_ = vec4(light, clear);
#ifdef SEA
  // Au bout de la vue, la mer de nuages se fond dans l'horizon.
  if (ray.y < 0.0 && t > to * 0.9) { float hide = smoothstep(0.0, -0.03, ray.y) * clear; light += skyAt(normalize(vec3(ray.x, 0.02, ray.z))) * hide; clear -= hide; }
#endif
  far_ = vec4(light, clear);
  away_ = vec4(weight > 0.01 ? mean / weight : u_reach * 0.6, 0.0, 0.0, 1.0);
}`,Xo=`${R}
in vec2 v_spot;
in vec3 v_ray;
layout(location = 0) out vec4 far_;
layout(location = 1) out vec4 near_;
uniform sampler2D u_far;
uniform sampler2D u_near;
uniform sampler2D u_away;
uniform sampler2D u_oldFar;
uniform sampler2D u_oldNear;
uniform vec3 u_eye;
/** L'ancien regard : matrice compl\xE8te, et ce dont le nuage a boug\xE9 depuis. */
uniform mat4 u_old;
uniform vec3 u_moved;
uniform vec2 u_dot;
uniform float u_keep;
void main() {
  vec4 a = texture(u_far, v_spot), b = texture(u_near, v_spot);
  vec4 midA = a, midB = b, powA = a * a, powB = b * b;
  // Au bord d'un nuage, on suit le nuage et non le vide derri\xE8re lui.
  float away = texture(u_away, v_spot).r;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    if (x == 0 && y == 0) continue;
    vec2 at = v_spot + vec2(float(x), float(y)) * u_dot;
    vec4 s = texture(u_far, at); midA += s; powA += s * s;
    s = texture(u_near, at); midB += s; powB += s * s;
    away = min(away, texture(u_away, at).r);
  }
  midA /= 9.0; midB /= 9.0;
  vec4 seen = u_old * vec4(u_eye + normalize(v_ray) * away + u_moved, 1.0);
  vec2 at = seen.xy / seen.w * 0.5 + 0.5;
  float keep = seen.w > 0.0 && all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0))) ? u_keep : 0.0;
  if (keep <= 0.0) { far_ = mix(a, midA, 0.6); near_ = mix(b, midB, 0.6); return; }
  // Une image trop diff\xE9rente de ses voisines n'est plus la m\xEAme chose : on ne la garde pas.
  vec4 wideA = sqrt(max(powA / 9.0 - midA * midA, 0.0)) * 1.4 + 0.004, wideB = sqrt(max(powB / 9.0 - midB * midB, 0.0)) * 1.4 + 0.004;
  far_ = mix(a, clamp(texture(u_oldFar, at), midA - wideA, midA + wideA), keep);
  near_ = mix(b, clamp(texture(u_oldNear, at), midB - wideB, midB + wideB), keep);
}`;var _e={width:256,height:128,steps:30,light:3},Sr=20,Ce=class{constructor(e,t,s,r,a){h(this,"gl",e);h(this,"depths",t);h(this,"textures",s);h(this,"sea",a);h(this,"march");h(this,"marchAround");h(this,"settle");h(this,"back");h(this,"lay");h(this,"aroundPass");h(this,"raw",null);h(this,"kept",null);h(this,"aroundRaw");h(this,"around");h(this,"turn",0);h(this,"old",null);h(this,"oldDrift",[0,0,0]);h(this,"aroundAge",1/0);this.march=new L(e,$,yt(a,r.steps,r.lightSteps)),this.marchAround=new L(e,$,mo(yt(a,_e.steps,_e.light))),this.settle=new L(e,$,Xo),this.back=new L(e,$,lo),this.lay=new L(e,$,uo),this.aroundPass=new L(e,$,co),this.aroundRaw=new U(e,t,_e.width,_e.height,{count:3,repeat:!0}),this.around=new U(e,t,_e.width,_e.height,{mips:!0,repeat:!0})}resize(e,t){this.raw?.destroy(),this.kept?.forEach(s=>s.destroy()),this.raw=new U(this.gl,this.depths,e,t,{count:3}),this.kept=[new U(this.gl,this.depths,e,t,{count:2}),new U(this.gl,this.depths,e,t,{count:2})],this.old=null}get reflections(){return this.around.picture}forget(){this.old=null,this.aroundAge=1/0}values(e,t){return{u_noise:this.textures.noise,u_drift:t,u_slab:e.slab,u_puff:e.puff,u_reach:e.reach,u_plane:e.shade,u_open:e.open}}draw(){this.gl.drawArrays(this.gl.TRIANGLES,0,3)}prepare(e,t,s,r){let{gl:a,raw:i,kept:n}=this;if(!i||!n)return;a.disable(a.BLEND),a.disable(a.DEPTH_TEST);let l=this.values(t,s);if(this.aroundAge>Sr){this.aroundAge=0;let m=[e.at[0],t.sea?e.at[1]:2,e.at[2]];this.marchAround.use(e.common,l,{u_eye:m,u_meet:0,u_frame:0,u_plane:0}),this.aroundRaw.open(),this.draw(),this.aroundRaw.close(),this.aroundPass.use(e.common,{u_clouds:this.aroundRaw.pictures[0],u_detail:this.textures.detail}),this.around.open(),this.draw(),this.around.close()}this.aroundAge++,this.march.use(e.common,l,{u_frame:e.frame%64,u_meet:t.meet}),i.open(),this.draw();let u=n[this.turn],p=n[1-this.turn];this.turn=1-this.turn;let c=[s[0]-this.oldDrift[0],s[1]-this.oldDrift[1],s[2]-this.oldDrift[2]];this.settle.use(e.common,{u_far:i.pictures[0],u_near:i.pictures[1],u_away:i.pictures[2],u_oldFar:p.pictures[0],u_oldNear:p.pictures[1],u_old:this.old??e.look,u_moved:c,u_dot:[1/i.width,1/i.height],u_keep:this.old?r:0}),u.open(),this.draw(),u.close(),this.old=e.look,this.oldDrift=[...s]}drawBack(e){let{gl:t}=this;t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL),t.depthMask(!1),t.disable(t.BLEND),this.back.use(e.common,{u_detail:this.textures.detail,u_deep:1}),this.draw(),this.layClouds(e,0),t.depthMask(!0)}drawFront(e){let{gl:t}=this;t.enable(t.DEPTH_TEST),t.depthFunc(t.GREATER),t.depthMask(!1),this.layClouds(e,1),t.depthMask(!0),t.depthFunc(t.LEQUAL)}layClouds(e,t){let{gl:s,kept:r}=this;if(!r)return;let a=r[1-this.turn];s.enable(s.BLEND),s.blendFuncSeparate(s.ONE,s.SRC_ALPHA,s.ZERO,s.SRC_ALPHA),this.lay.use(e.common,{u_clouds:a.pictures[t],u_dot:[1/a.width,1/a.height],u_deep:1,u_misty:this.sea?0:1}),this.draw(),s.disable(s.BLEND)}destroy(){for(let e of[this.march,this.marchAround,this.settle,this.back,this.lay,this.aroundPass])e.destroy();this.raw?.destroy(),this.kept?.forEach(e=>e.destroy()),this.aroundRaw.destroy(),this.around.destroy()}},$o=(o,e,t,s,r,a)=>{let i=St(e,t,s,r);return i[9]=-a,he(i,o)};var G=64;function Ko(o){let e={wide:!1,inner:o.RGBA8,type:o.UNSIGNED_BYTE,samples:0},t={inner:o.RGBA8},s={u_ahead:[0,0,1],u_side:[1,0,0],u_over:[0,1,0],u_deep:0},r=(d,_)=>{let v=new L(o,$,d);return v.use(s),_.open(),o.drawArrays(o.TRIANGLES,0,3),v},a=new U(o,e,G*8,G*8,t),i=r(Vt,a),n=new Uint8Array(G*8*G*8*4);o.readPixels(0,0,G*8,G*8,o.RGBA,o.UNSIGNED_BYTE,n),a.close(),a.destroy(),i.destroy();let l=new Uint8Array(G*G*G*4),u=G*4;for(let d=0;d<G;d++)for(let _=0;_<G;_++){let v=((Math.floor(d/8)*G+_)*G*8+d%8*G)*4;l.set(n.subarray(v,v+u),(d*G+_)*u)}let p=o.createTexture();o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_3D,p),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o.texImage3D(o.TEXTURE_3D,0,o.RGBA8,G,G,G,0,o.RGBA,o.UNSIGNED_BYTE,l),o.texParameteri(o.TEXTURE_3D,o.TEXTURE_MIN_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_3D,o.TEXTURE_MAG_FILTER,o.LINEAR);for(let d of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T,o.TEXTURE_WRAP_R])o.texParameteri(o.TEXTURE_3D,d,o.REPEAT);let c={texture:p,target:o.TEXTURE_3D},m=new U(o,e,512,512,{...t,mips:!0,repeat:!0});r(Nt,m).destroy(),m.close(),o.bindTexture(o.TEXTURE_2D,m.picture.texture),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.REPEAT);let f=o.getExtension("EXT_texture_filter_anisotropic");return f&&o.texParameterf(o.TEXTURE_2D,f.TEXTURE_MAX_ANISOTROPY_EXT,6),{noise:c,detail:m.picture}}var Yo={plane:95,train:38,coach:19,car:17,boat:8},jo=50*Q,zr=.2,Pr=2.4,Br=26;function xt(o,e,t){return typeof o=="number"?F(o,e,t):Array.isArray(o)?o.map((s,r)=>xt(s,e[r],t)):Object.fromEntries(Object.entries(o).map(([s,r])=>[s,xt(r,e[s],t)]))}var ot=class{constructor(e,t,s,r){h(this,"canvas",e);h(this,"options",t);h(this,"assets",s);h(this,"orbit");h(this,"gl");h(this,"depths");h(this,"textures");h(this,"ride");h(this,"puffs");h(this,"lens");h(this,"fall");h(this,"sea");h(this,"land");h(this,"shadows");h(this,"sky");h(this,"image",null);h(this,"mood");h(this,"wanted");h(this,"above");h(this,"speed");h(this,"way",0);h(this,"wind",0);h(this,"time",0);h(this,"frame",0);h(this,"quiet",0);h(this,"arrived",0);h(this,"yaw",0);h(this,"governor");h(this,"ready",!1);let a=e.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1});if(!a)throw new Error("webgl2");this.gl=a;let{scene:i,calm:n}=t;this.governor=new Pe(r),this.depths=Ct(a),this.textures=Ko(a),this.wanted=mt(i),this.mood=this.wanted,this.above=i.above,this.speed=i.moving&&!n?Yo[i.vehicle]:0,this.sky=new Ce(a,this.depths,this.textures,this.level,i.vehicle==="plane"),this.ride=new Ke(a,i.vehicle,this.textures.detail),this.puffs=new Je(a,this.textures.detail),this.lens=new Ze(a,this.depths),this.fall=new Ne(a),this.sea=i.vehicle==="boat"?new tt(a,this.textures):null,this.land=i.vehicle==="boat"||i.vehicle==="plane"?null:new je(a,this.textures,i.vehicle),this.shadows=new ye(a,this.level.shadows,2),this.orbit=new Qe(No(i.vehicle,i.sun,i.sunSide),Vo[i.vehicle],n),this.way=1290}async load(){await this.ride.load(this.assets.folder,this.assets.version,this.options.name),this.ready=!0}get level(){return ze[this.governor.level]}get levelNumber(){return this.governor.level}get lost(){return this.gl.isContextLost()}set(e){let t=this.options;this.options=e,this.orbit.calm=e.calm,JSON.stringify(t.scene)!==JSON.stringify(e.scene)&&(this.wanted=mt(e.scene),e.calm&&this.settleMood()),this.quiet=0}settleMood(){this.mood=this.wanted,this.above=this.options.scene.above,this.sky.forget(),this.quiet=0}get busy(){return!this.ready||this.options.paused?!1:!this.options.calm||this.orbit.moving||this.quiet<Br}resize(){let{canvas:e,gl:t}=this,s=e.getBoundingClientRect(),{width:r,height:a}=Rt(s.width,s.height,window.devicePixelRatio||1,this.level);this.image?.width===r&&this.image.height===a||(e.width=r,e.height=a,this.image?.destroy(),this.image=new U(t,this.depths,r,a,{depth:!0,samples:Math.min(this.depths.samples,this.level.samples)}),this.sky.resize(Math.ceil(r*this.level.clouds),Math.ceil(a*this.level.clouds)),this.lens.resize(r,a),this.land?.resize(this.depths,r,a),this.sea?.resize(this.depths,r,a),this.quiet=0)}lighten(){this.sky.destroy(),this.shadows.destroy(),this.sky=new Ce(this.gl,this.depths,this.textures,this.level,this.options.scene.vehicle==="plane"),this.shadows=new ye(this.gl,this.level.shadows,2),this.image?.destroy(),this.image=null,this.resize()}poses(e,t){let{vehicle:s}=this.options.scene,r=this.time,a={part:"body",turned:!1};if(s==="plane"){let i=1+this.mood.fall[0]*1.6+(1-this.above)*.6;return[{...a,at:[e[0],e[1]+(Math.sin(r*.7)*.32+Math.sin(r*1.9)*.07*i)*1.4,e[2]],yaw:t,pitch:(1.6+Math.sin(r*.52+1)*.5*i)*Q,roll:(Math.sin(r*.31)*3.4+Math.sin(r*1.3)*.45*i)*Q}]}return this.sea?[{...a,...this.sea.afloat(e,t,r)}]:this.land.poses(this.way,r,this.speed)}clouds(e,t){let{mood:s}=this,r=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]);if(this.options.scene.vehicle==="plane"){let a=1-this.above;return{sea:!0,slab:[F(-1050,-760,a),F(-310,-130,a),F(.62,1,s.cover),.05*s.thick],puff:[1050,1,F(270,360,a)],reach:15e3,meet:r,shade:this.ride.size*s.shadow,open:a}}return{sea:!1,slab:[1150,3900,s.cover,.0042*s.thick],puff:[5200,1,0],reach:34e3,meet:1e6,shade:0,open:0}}draw(e,t){let{gl:s,options:r,ride:a,orbit:i}=this;if(!this.image||!this.busy)return!1;let{calm:n,scene:l}=r,u=Math.min(.1,Math.max(0,(e-t)/1e3));i.moving&&n&&(this.quiet=0),i.step(u);let p=n?0:u;if(this.frame++,this.quiet++,this.time+=p,this.speed=F(this.speed,l.moving&&!n?Yo[l.vehicle]:0,1-Math.exp(-p*.6)),this.way+=this.speed*p,this.wind+=p,this.mood!==this.wanted){let Y=n?1:1-Math.exp(-u*1.7);this.mood=Y>.98?this.wanted:xt(this.mood,this.wanted,Y),this.above=F(this.above,l.above,Y)}let{mood:c}=this,m=Te[l.vehicle],f=this.land?.spot(this.way)??{at:[0,0,0],yaw:0,shift:0},d=[...f.at],_=Math.abs(f.yaw-this.yaw)>1||this.frame===1||p===0?1:1-Math.exp(-u*1.6);this.yaw=F(this.yaw,f.yaw,_);let v=this.image.width/this.image.height,b=Math.tan(jo/2),x=Math.min(b*v,b*(1-r.bottom)*.82);this.arrived=n?1:Math.min(1,this.arrived+u/Pr);let w=Math.pow(1-this.arrived,3),A=m.size*m.span/2/x*i.zoom*(1+w*1.5),M=[d[0],d[1]+m.size*m.middle,d[2]];this.land&&(M[0]-=Math.cos(f.yaw)*m.size*this.land.back),this.land&&(M[2]-=Math.sin(f.yaw)*m.size*this.land.back);let y=O(M,ce(i.yaw-w*26+this.yaw/Q,i.pitch+w*(this.sky.sea?14:20)),A);if(!n&&l.moving){let Y=m.size*.0016;y=O(y,[Math.sin(this.time*1.7)*Y,Math.sin(this.time*2.3+1)*Y,Math.sin(this.time*1.9+2)*Y])}let g=this.land?.heightAt(y[0],y[2])??(this.sea?0:-1/0);y[1]=Math.max(y[1],g+m.size*.11);let T=st(y,M),E=r.bottom-zr,V=$o(T.view,jo,v,Math.max(.1,A*.06),6e4,E);a.setPoses(this.poses(d,f.yaw));let W=c.light[1]<.12&&!this.ride.kind.startsWith("p")?ce(Math.atan2(c.light[2],c.light[0])/Q,7):c.light,I=(Y,Et)=>he(zt(Y,1,Y*14),st(O(Et,W,Y*7),Et,Math.abs(W[1])>.98?[1,0,0]:[0,1,0]).view),Z=I(m.size*(l.vehicle==="train"?1.7:.82),M),X=I(this.land?Math.max(46,m.size*3.4):m.size*2,M);c.shadow>.02&&(s.disable(s.BLEND),s.enable(s.DEPTH_TEST),s.depthFunc(s.LEQUAL),s.depthMask(!0),s.enable(s.POLYGON_OFFSET_FILL),s.polygonOffset(2.2,4),this.shadows.open(),this.shadows.tile(0),a.drawShadow(Z),this.shadows.tile(1),a.drawShadow(X),this.land?.drawShadow(X,T,d,m.size,this.time,this.level),s.disable(s.POLYGON_OFFSET_FILL));let le=b*v,rt=n?0:c.storm*this.flash(),De={u_ahead:O(T.ahead,T.up,-E*b),u_side:[T.right[0]*le,T.right[1]*le,T.right[2]*le],u_over:[T.up[0]*b,T.up[1]*b,T.up[2]*b],u_deep:0,u_eye:T.at,u_zenith:c.zenith,u_middle:c.middle,u_horizon:c.horizon,u_glow:c.glow,u_sunWay:c.sunWay,u_air:c.air,u_disc:c.disc,u_moonWay:c.moonWay,u_moon:c.moon,u_light:c.light,u_lightColor:c.lightColor,u_deepColor:c.deep,u_highColor:c.high,u_flash:rt,u_haze:c.haze,u_time:this.time,u_veil:[c.veil,this.wind*9e-4,.3],u_pixel:2*b/this.image.height,u_floor:[...this.land?this.land.floor(c):c.floor,l.vehicle==="plane"?0:1],u_shadows:this.shadows.picture,u_shade0:Z,u_shade1:X,u_shadow:c.shadow>.02?c.shadow:0,u_snowColor:[.86,.9,.96]},q={eye:T,look:V,mood:c,level:this.level,common:De,time:this.time,dt:p,frame:this.frame,way:this.way,speed:this.speed,at:d,yaw:f.yaw,size:m.size,width:this.image.width,height:this.image.height},ve=this.land?[f.shift+this.wind*9,0,this.wind*4]:[this.way*(this.sea,1)+this.wind*6,-this.wind*(this.sea?0:1.1),this.wind*5],Se=n?Math.min(.94,1-1/(this.quiet+1)):.88;this.sky.prepare(q,this.clouds(T.at,M),ve,Se),De.u_around=this.sky.reflections,this.level.mirror&&(this.sea?.reflect(q,a),this.land?.reflect(q,a)),this.image.open(),s.depthMask(!0),s.clearColor(0,0,0,1),s.clear(s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT),s.disable(s.BLEND),s.enable(s.DEPTH_TEST),s.depthFunc(s.LEQUAL),this.land?.draw(q,a),a.draw(q),this.sea?.draw(q),this.sky.drawBack(q),l.vehicle==="plane"&&this.sky.drawFront(q),this.breath(q),a.shine(q,this.puffs),this.puffs.draw(q);let ue=this.land?{fast:0,way:0}:{fast:this.speed,way:this.way},be=l.vehicle==="plane"?null:this.land?this.land.wetPlace(q):{at:[0,.1,0],along:m.size*2.4,across:m.size*2.4};return this.fall.draw(q,ue,be,this.land?.light(q,a)??null),this.image.close(),this.lens.finish(q,this.image.picture,this.canvas),!n&&this.governor.frame(e)&&this.lighten(),!0}flash(){let e=this.time%11;return .8*k(0,.35,e)*(1-k(.35,1.7,e))+.5*k(6.1,6.6,e)*(1-k(6.6,8,e))}breath(e){let{ride:t,puffs:s}=this,{mood:r,size:a,time:i,speed:n}=e;if(t.kind!=="plane"){this.sea?.breath(e,t,s),this.land?.breath(e,t,s);return}let l=O(r.high,r.lightColor,.42),u=se(n/60)*.32*F(.35,1,this.above);for(let p of[-1,1]){let c=t.spot([-.03,p*.205,-.075]);for(let m=0;m<60;m++){let f=(m+i*2.6%1)/60,d=.1+Math.pow(f,1.5)*13,_=Math.sin(d*.8+p)*.05*f;s.add({at:[c[0]-d*a,c[1]+(_+.01)*a,c[2]+(_*.8+p*f*.05)*a],size:(.009+.12*Math.pow(f,1.1))*a,color:l,alpha:u*k(0,.05,f)*(1-f)**1.1,seed:(Math.floor(i*2.6)-m)*.137+p,along:[1,0,0],stretch:3+9*(1-f)})}}}destroy(){this.image?.destroy(),this.shadows.destroy(),this.sky.destroy(),this.ride.destroy(),this.puffs.destroy(),this.lens.destroy(),this.fall.destroy(),this.sea?.destroy(),this.land?.destroy(),this.gl.deleteTexture(this.textures.noise.texture),this.gl.deleteTexture(this.textures.detail.texture),this.gl.getExtension("WEBGL_lose_context")?.loseContext()}};var Vr=215,Nr=70,Ur=2;function wt(){try{let o=document.createElement("canvas").getContext("webgl2");return o?.getExtension("WEBGL_lose_context")?.loseContext(),!!o}catch{return!1}}function gt(o,e,t){let s={...Ft,...e.options},r=null,a=null,i=!1,n=0,l=0,u=0,p=!1,c=!1,m=e.version?`?v=${e.version}`:"",f=y=>{if(l=0,i||!r||r.lost)return;let g=r.draw(y,u||y-16);u=y,g&&!p&&(p=!0,t({type:"ready"})),d()},d=()=>{if(l||i||!r?.busy||document.hidden){l||(u=0);return}l=requestAnimationFrame(f)},_=async(y,g)=>{let T=document.createElement("canvas");T.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none",T.addEventListener("webglcontextlost",E=>{if(E.preventDefault(),i||a!==T)return;let V=r&&{yaw:r.orbit.yaw,pitch:r.orbit.pitch,zoom:r.orbit.zoom},W=(r?.levelNumber??y)+1;r=null,a=null,T.remove(),++n>Ur?t({type:"failed",reason:"webgl"}):setTimeout(()=>!i&&void _(W,V??void 0),400)}),a=T,o.append(T),M(T);try{let E=new ot(T,s,{folder:e.assets,version:m},y);if(g&&Object.assign(E.orbit,g),await E.load(),i||a!==T)return E.destroy();E.set(s),E.settleMood(),E.resize(),r=E,d()}catch(E){!i&&a===T&&t({type:"failed",reason:E instanceof TypeError?"script":"webgl"})}},v=new Map,b=0,x=0,w=()=>{let[y,g]=[...v.values()];return Math.hypot(y.x-g.x,y.y-g.y)},A=()=>{c||t({type:"touched"}),c=!0};function M(y){let g=E=>({x:E.clientX,y:E.clientY});y.addEventListener("pointerdown",E=>{y.setPointerCapture(E.pointerId),v.set(E.pointerId,g(E)),b=E.timeStamp,r?.orbit.grab(),v.size===2&&(x=w()),d()}),y.addEventListener("pointermove",E=>{let V=v.get(E.pointerId);if(!V||!r)return;let W=g(E);if(v.set(E.pointerId,W),v.size===1){let I=Vr/Math.max(280,Math.min(o.clientWidth,620));r.orbit.drag(-(W.x-V.x)*I,(W.y-V.y)*I*.72,(E.timeStamp-b)/1e3),Math.abs(W.x-V.x)+Math.abs(W.y-V.y)>1&&A()}else if(v.size===2){let I=w();x>0&&I>0&&r.orbit.pinch(x/I),x=I,A()}b=E.timeStamp,d()});let T=E=>{v.delete(E.pointerId)&&(v.size===0?r?.orbit.release(E.timeStamp-b>Nr):r?.orbit.grab(),x=v.size===2?w():0,d())};y.addEventListener("pointerup",T),y.addEventListener("pointercancel",T),y.addEventListener("wheel",E=>{E.preventDefault(),r?.orbit.pinch(Math.exp(Math.max(-60,Math.min(60,E.deltaY))*.004)),d()},{passive:!1}),y.tabIndex=0,y.addEventListener("keydown",E=>{let V={ArrowLeft:[-20,1],ArrowRight:[20,1],"+":[0,.8],"=":[0,.8],"-":[0,1.25]}[E.key];V&&(E.preventDefault(),r?.orbit.turn(V[0],V[1]),A(),d())}),y.addEventListener("contextmenu",E=>E.preventDefault())}return document.addEventListener("visibilitychange",d),_(kt(window.matchMedia("(pointer: coarse)").matches)),{send(y){if(y.type==="turn")r?.orbit.turn(y.by,y.closer);else{let g=s.scene.vehicle;if(s={...s,...y.options},s.scene.vehicle!==g){let T=r?.levelNumber??0,[E,V]=[r,a];r=null,a=null,E?.destroy(),V?.remove(),v.clear(),p=!1,_(T)}else r?.set(s)}d()},resize(){r?.resize(),d()},destroy(){i=!0,l&&cancelAnimationFrame(l),document.removeEventListener("visibilitychange",d),r?.destroy(),a?.remove(),r=null,a=null}}}Object.assign(window,{BagaCinema:{createCinema:gt,canDrawCinema:wt}});function Ir(o){let e=window.ReactNativeWebView;if(!e)return;let t=i=>e.postMessage(JSON.stringify(i)),s=new URL(".",location.href).href.replace(/\/$/,""),r=null;Object.assign(window,{cinemaPage:i=>{if("send"in i)return r?.send(i.send);r?.destroy(),r=gt(o,{assets:s,...i.create},t)}}),window.addEventListener("resize",()=>r?.resize()),t({type:"page",works:wt()})}var Zo=document.getElementById("cinema-page");Zo&&Ir(Zo);})();
