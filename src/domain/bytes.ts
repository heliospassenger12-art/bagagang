/**
 * Petits outils sur les octets (texte ↔ UTF-8, base64), écrits ici pour marcher partout de la même
 * façon : le moteur de l'iPhone n'a pas toujours `TextDecoder`. Servent au chiffrement sur l'appareil.
 */

/** Texte → octets UTF-8. Une moitié d'émoji isolée devient « ? » (U+FFFD), comme partout. */
export function utf8Encode(text: string): Uint8Array {
  // Au pire 3 octets par unité (une paire d'émoji = 2 unités → 4 octets).
  const out = new Uint8Array(text.length * 3);
  let at = 0;
  for (let i = 0; i < text.length; i += 1) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
        i += 1;
      }
    }
    if (code >= 0xd800 && code <= 0xdfff) code = 0xfffd;
    if (code < 0x80) out[at++] = code;
    else if (code < 0x800) {
      out[at++] = 0xc0 | (code >> 6);
      out[at++] = 0x80 | (code & 63);
    } else if (code < 0x10000) {
      out[at++] = 0xe0 | (code >> 12);
      out[at++] = 0x80 | ((code >> 6) & 63);
      out[at++] = 0x80 | (code & 63);
    } else {
      out[at++] = 0xf0 | (code >> 18);
      out[at++] = 0x80 | ((code >> 12) & 63);
      out[at++] = 0x80 | ((code >> 6) & 63);
      out[at++] = 0x80 | (code & 63);
    }
  }
  return out.subarray(0, at);
}

/** Octets UTF-8 → texte. Ne lève jamais d'erreur : un octet inattendu devient « ? » (U+FFFD). */
export function utf8Decode(bytes: Uint8Array): string {
  const parts: string[] = [];
  let units: number[] = [];
  const push = (unit: number) => {
    units.push(unit);
    // Par paquets : `String.fromCharCode` n'accepte pas un nombre illimité d'arguments.
    if (units.length >= 8192) {
      parts.push(String.fromCharCode.apply(null, units));
      units = [];
    }
  };
  let i = 0;
  while (i < bytes.length) {
    const first = bytes[i];
    let need = 0;
    let code = first;
    if (first >= 0xf0 && first < 0xf8) {
      need = 3;
      code = first & 7;
    } else if (first >= 0xe0) {
      need = first < 0xf0 ? 2 : -1;
      code = first & 15;
    } else if (first >= 0xc0) {
      need = 1;
      code = first & 31;
    } else if (first >= 0x80) need = -1;
    let ok = need >= 0 && i + need < bytes.length;
    for (let k = 1; ok && k <= need; k += 1) {
      const next = bytes[i + k];
      if ((next & 0xc0) !== 0x80) ok = false;
      else code = (code << 6) | (next & 63);
    }
    if (!ok) {
      push(0xfffd);
      i += 1;
      continue;
    }
    i += need + 1;
    if (code >= 0x10000) {
      const rest = code - 0x10000;
      push(0xd800 + (rest >> 10));
      push(0xdc00 + (rest & 1023));
    } else push(code);
  }
  if (units.length > 0) parts.push(String.fromCharCode.apply(null, units));
  return parts.join('');
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const VALUE_OF: Record<string, number> = {};
for (let i = 0; i < ALPHABET.length; i += 1) VALUE_OF[ALPHABET[i]] = i;

/** Octets → base64 (avec les « = » de fin). */
export function bytesToBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  let piece = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    piece += ALPHABET[a >> 2] + ALPHABET[((a & 3) << 4) | (b >> 4)];
    piece += i + 1 < bytes.length ? ALPHABET[((b & 15) << 2) | (c >> 6)] : '=';
    piece += i + 2 < bytes.length ? ALPHABET[c & 63] : '=';
    if (piece.length >= 8192) {
      parts.push(piece);
      piece = '';
    }
  }
  parts.push(piece);
  return parts.join('');
}

/** base64 → octets, ou `null` si le texte n'en est pas (caractère inattendu, longueur fausse). */
export function base64ToBytes(text: string): Uint8Array | null {
  const clean = text.replace(/=+$/, '');
  if (clean.length % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let at = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = VALUE_OF[clean[i]];
    const b = VALUE_OF[clean[i + 1]];
    const c = i + 2 < clean.length ? VALUE_OF[clean[i + 2]] : 0;
    const d = i + 3 < clean.length ? VALUE_OF[clean[i + 3]] : 0;
    if (a === undefined || b === undefined || c === undefined || d === undefined) return null;
    out[at++] = (a << 2) | (b >> 4);
    if (i + 2 < clean.length) out[at++] = ((b & 15) << 4) | (c >> 2);
    if (i + 3 < clean.length) out[at++] = ((c & 3) << 6) | d;
  }
  return out;
}
