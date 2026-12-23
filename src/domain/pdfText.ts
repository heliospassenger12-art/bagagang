/**
 * Lecture du TEXTE d'un PDF, en JavaScript pur : même code sur iPhone, Android et navigateur,
 * aucun module natif, rien n'est envoyé nulle part. De quoi relire une confirmation de réservation
 * ou un billet ; ce n'est pas un afficheur de PDF.
 *
 * Ce qui est lu : les PDF « avec du texte » (ceux qu'un site ou une app fabrique), compressés ou non.
 * Ce qui ne l'est pas : un scan (c'est une image, il n'y a aucun texte dedans), un PDF protégé par
 * mot de passe, une écriture sans table de correspondance. `failure` le dit, et l'écran propose
 * alors de copier le texte à la main.
 *
 * La décompression (zlib) est donnée par l'appelant : ce fichier reste sans dépendance.
 */

/** Une image rangée dans le PDF : un JPEG tel quel, ou des pixels en niveaux de gris (0 = noir). */
export interface PdfImage {
  kind: 'jpeg' | 'gray';
  width: number;
  height: number;
  data: Uint8Array;
}

/** Décompresse un flux zlib (« FlateDecode »). Peut lever une erreur : le flux est alors ignoré. */
export type Inflate = (data: Uint8Array) => Uint8Array;

export type PdfTextFailure = 'not-pdf' | 'protected' | 'no-text';

export interface PdfText {
  /** Texte lu, ligne par ligne (vide si rien n'a pu être lu). */
  text: string;
  /** Nombre de pages lues. */
  pages: number;
  failure: PdfTextFailure | null;
}

/** Garde-fous : un fichier énorme ou piégé ne doit ni bloquer ni remplir le téléphone. */
const MAX_PAGES = 30;
const MAX_TEXT = 80_000;
const MAX_STREAM = 4 * 1024 * 1024;
const MAX_OPERATORS = 1_500_000;
const MAX_FORM_DEPTH = 5;
/** Total décompressé accepté pour UN document : au-delà, on arrête de lire (PDF piégé qui gonfle sans fin). */
const MAX_TOTAL_DECODED = 48 * 1024 * 1024;
/** Caractères de contenu parcourus pour UN document (pages et formulaires, répétitions comprises). */
const MAX_SCANNED = 32 * 1024 * 1024;
/** Nombre de formulaires (`Do`) déroulés par document. */
const MAX_FORMS = 2000;
const MAX_CMAP_ENTRIES = 70_000;
/** Images lues au plus dans un document, et taille maximale de chacune. */
const MAX_IMAGES = 24;
const MAX_IMAGE_PIXELS = 4_000_000;

// ---------------------------------------------------------------------------
// Valeurs d'un PDF
// ---------------------------------------------------------------------------

interface PdfName {
  t: 'n';
  v: string;
}
/** Chaîne d'octets : un caractère par octet. */
interface PdfStr {
  t: 's';
  v: string;
}
interface PdfRef {
  t: 'r';
  n: number;
}
interface PdfDict {
  t: 'd';
  v: Record<string, PdfValue>;
}
interface PdfKeyword {
  t: 'k';
  v: string;
}
type PdfValue = number | boolean | null | PdfName | PdfStr | PdfRef | PdfDict | PdfValue[];
type Token = PdfValue | PdfKeyword;

function isTagged(value: unknown): value is { t: string } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isName(value: Token | undefined): value is PdfName {
  return isTagged(value) && value.t === 'n';
}
function isStr(value: Token | undefined): value is PdfStr {
  return isTagged(value) && value.t === 's';
}
function isRef(value: Token | undefined): value is PdfRef {
  return isTagged(value) && value.t === 'r';
}
function isDict(value: Token | undefined): value is PdfDict {
  return isTagged(value) && value.t === 'd';
}
function isKeyword(value: Token | undefined): value is PdfKeyword {
  return isTagged(value) && value.t === 'k';
}
function numberOf(value: Token | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function isSpace(code: number): boolean {
  return code === 32 || code === 10 || code === 13 || code === 9 || code === 12 || code === 0;
}
/** ( ) < > [ ] { } / % */
function isDelimiter(code: number): boolean {
  return (
    code === 40 || code === 41 || code === 60 || code === 62 || code === 91 || code === 93 ||
    code === 123 || code === 125 || code === 47 || code === 37
  );
}
function isDigit(code: number): boolean {
  return code >= 48 && code <= 57;
}

/** Octets → chaîne (un caractère par octet), par morceaux pour ménager la pile. */
function latin1(bytes: Uint8Array): string {
  let out = '';
  for (let index = 0; index < bytes.length; index += 8192) {
    out += String.fromCharCode.apply(null, bytes.subarray(index, index + 8192) as unknown as number[]);
  }
  return out;
}

function bytesOf(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index) & 255;
  return bytes;
}

const END_OF_DATA = new Error('pdf: fin des données');

/** Lit les valeurs d'un PDF (nombres, noms, chaînes, tableaux, dictionnaires) dans une chaîne d'octets. */
class Reader {
  constructor(
    readonly s: string,
    public pos = 0,
    /** Dans le contenu d'une page il n'y a jamais de renvoi « 12 0 R ». */
    private readonly refs = true,
  ) {}

  skip(): void {
    const { s } = this;
    for (;;) {
      const code = s.charCodeAt(this.pos);
      if (isSpace(code)) this.pos += 1;
      else if (code === 37) {
        // Commentaire : jusqu'à la fin de la ligne.
        while (this.pos < s.length && s.charCodeAt(this.pos) !== 10 && s.charCodeAt(this.pos) !== 13) this.pos += 1;
      } else return;
    }
  }

  value(depth = 0): Token {
    this.skip();
    const { s } = this;
    if (this.pos >= s.length || depth > 60) throw END_OF_DATA;
    const code = s.charCodeAt(this.pos);
    if (code === 47) return this.name();
    if (code === 40) return this.literal();
    if (code === 60) return s.charCodeAt(this.pos + 1) === 60 ? this.dict(depth) : this.hex();
    if (code === 91) return this.array(depth);
    if (isDigit(code) || code === 43 || code === 45 || code === 46) return this.number();
    const start = this.pos;
    while (this.pos < s.length && !isSpace(s.charCodeAt(this.pos)) && !isDelimiter(s.charCodeAt(this.pos))) this.pos += 1;
    // Signe inattendu (« ) », « > », « } ») : on l'avale pour ne pas tourner en rond.
    if (this.pos === start) this.pos += 1;
    const word = s.slice(start, this.pos);
    if (word === 'true') return true;
    if (word === 'false') return false;
    if (word === 'null') return null;
    return { t: 'k', v: word };
  }

  private name(): PdfName {
    const { s } = this;
    const start = (this.pos += 1);
    while (this.pos < s.length && !isSpace(s.charCodeAt(this.pos)) && !isDelimiter(s.charCodeAt(this.pos))) this.pos += 1;
    const raw = s.slice(start, this.pos);
    return {
      t: 'n',
      v: raw.includes('#') ? raw.replace(/#([0-9A-Fa-f]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))) : raw,
    };
  }

  private number(): PdfValue {
    const { s } = this;
    const start = this.pos;
    this.pos += 1;
    while (this.pos < s.length) {
      const code = s.charCodeAt(this.pos);
      if (isDigit(code) || code === 46 || code === 45 || code === 43) this.pos += 1;
      else break;
    }
    const raw = s.slice(start, this.pos);
    const value = Number.parseFloat(raw);
    if (this.refs && /^\d+$/.test(raw)) {
      // « 12 0 R » : renvoi vers l'objet 12.
      const back = this.pos;
      let at = this.pos;
      while (isSpace(s.charCodeAt(at))) at += 1;
      const generation = at;
      while (isDigit(s.charCodeAt(at))) at += 1;
      if (at > generation) {
        while (isSpace(s.charCodeAt(at))) at += 1;
        const after = s.charCodeAt(at + 1);
        if (s.charCodeAt(at) === 82 && (Number.isNaN(after) || isSpace(after) || isDelimiter(after))) {
          this.pos = at + 1;
          return { t: 'r', n: value };
        }
      }
      this.pos = back;
    }
    return Number.isFinite(value) ? value : 0;
  }

  private literal(): PdfStr {
    const { s } = this;
    let out = '';
    let depth = 1;
    let from = (this.pos += 1);
    while (this.pos < s.length) {
      const code = s.charCodeAt(this.pos);
      if (code === 92) {
        out += s.slice(from, this.pos);
        const next = s.charAt(this.pos + 1);
        this.pos += 2;
        if (next === 'n') out += '\n';
        else if (next === 'r') out += '\r';
        else if (next === 't') out += '\t';
        else if (next === 'b') out += '\b';
        else if (next === 'f') out += '\f';
        else if (next >= '0' && next <= '7') {
          let octal = next;
          while (octal.length < 3 && s.charAt(this.pos) >= '0' && s.charAt(this.pos) <= '7') {
            octal += s.charAt(this.pos);
            this.pos += 1;
          }
          out += String.fromCharCode(parseInt(octal, 8) & 255);
        } else if (next === '\r') {
          // Barre oblique en fin de ligne : la chaîne continue.
          if (s.charAt(this.pos) === '\n') this.pos += 1;
        } else if (next !== '\n') out += next;
        from = this.pos;
      } else if (code === 40) {
        depth += 1;
        this.pos += 1;
      } else if (code === 41) {
        depth -= 1;
        if (depth === 0) break;
        this.pos += 1;
      } else this.pos += 1;
    }
    out += s.slice(from, this.pos);
    this.pos += 1;
    return { t: 's', v: out };
  }

  private hex(): PdfStr {
    const { s } = this;
    const end = s.indexOf('>', this.pos);
    const stop = end < 0 ? s.length : end;
    const digits = s.slice(this.pos + 1, stop).replace(/[^0-9A-Fa-f]/g, '');
    this.pos = stop + 1;
    let out = '';
    for (let index = 0; index < digits.length; index += 2) {
      out += String.fromCharCode(parseInt((digits.slice(index, index + 2) + '0').slice(0, 2), 16));
    }
    return { t: 's', v: out };
  }

  private array(depth: number): PdfValue[] {
    const { s } = this;
    const out: PdfValue[] = [];
    this.pos += 1;
    for (;;) {
      this.skip();
      if (this.pos >= s.length) throw END_OF_DATA;
      if (s.charCodeAt(this.pos) === 93) {
        this.pos += 1;
        return out;
      }
      const item = this.value(depth + 1);
      if (!isKeyword(item)) out.push(item);
    }
  }

  private dict(depth: number): PdfDict {
    const { s } = this;
    const out: Record<string, PdfValue> = {};
    this.pos += 2;
    for (;;) {
      this.skip();
      if (this.pos >= s.length) throw END_OF_DATA;
      if (s.charCodeAt(this.pos) === 62 && s.charCodeAt(this.pos + 1) === 62) {
        this.pos += 2;
        return { t: 'd', v: out };
      }
      const key = this.value(depth + 1);
      if (!isName(key)) continue;
      const value = this.value(depth + 1);
      out[key.v] = isKeyword(value) ? null : value;
    }
  }
}

// ---------------------------------------------------------------------------
// Filtres des flux
// ---------------------------------------------------------------------------

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const a = Math.abs(estimate - left);
  const b = Math.abs(estimate - up);
  const c = Math.abs(estimate - upLeft);
  if (a <= b && a <= c) return left;
  return b <= c ? up : upLeft;
}

/** Défait le « prédicteur PNG » parfois appliqué avant la compression. */
function unpredict(bytes: Uint8Array, parms: Record<string, PdfValue> | null): Uint8Array {
  const predictor = numberOf(parms?.Predictor) ?? 1;
  if (predictor < 10) return bytes;
  const colors = numberOf(parms?.Colors) ?? 1;
  const bits = numberOf(parms?.BitsPerComponent) ?? 8;
  const columns = numberOf(parms?.Columns) ?? 1;
  const step = Math.max(1, Math.ceil((colors * bits) / 8));
  const row = Math.ceil((colors * bits * columns) / 8);
  if (row <= 0) return bytes;
  const rows = Math.floor(bytes.length / (row + 1));
  const out = new Uint8Array(rows * row);
  for (let r = 0; r < rows; r += 1) {
    const filter = bytes[r * (row + 1)];
    for (let i = 0; i < row; i += 1) {
      const raw = bytes[r * (row + 1) + 1 + i] ?? 0;
      const left = i >= step ? out[r * row + i - step] : 0;
      const up = r > 0 ? out[(r - 1) * row + i] : 0;
      const upLeft = r > 0 && i >= step ? out[(r - 1) * row + i - step] : 0;
      let value = raw;
      if (filter === 1) value = raw + left;
      else if (filter === 2) value = raw + up;
      else if (filter === 3) value = raw + ((left + up) >> 1);
      else if (filter === 4) value = raw + paeth(left, up, upLeft);
      out[r * row + i] = value & 255;
    }
  }
  return out;
}

function hexDecode(data: string): string {
  const digits = data.split('>')[0].replace(/[^0-9A-Fa-f]/g, '');
  let out = '';
  for (let index = 0; index < digits.length; index += 2) {
    out += String.fromCharCode(parseInt((digits.slice(index, index + 2) + '0').slice(0, 2), 16));
  }
  return out;
}

function ascii85Decode(data: string): string {
  let text = data.replace(/\s/g, '');
  if (text.startsWith('<~')) text = text.slice(2);
  const end = text.indexOf('~>');
  if (end >= 0) text = text.slice(0, end);
  let out = '';
  let index = 0;
  while (index < text.length) {
    if (text.charAt(index) === 'z') {
      out += '\0\0\0\0';
      index += 1;
      continue;
    }
    const group = text.slice(index, index + 5);
    index += 5;
    const padded = (group + 'uuuu').slice(0, 5);
    let value = 0;
    for (let k = 0; k < 5; k += 1) value = value * 85 + (padded.charCodeAt(k) - 33);
    const four = String.fromCharCode((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    out += four.slice(0, group.length - 1);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Encodages des polices
// ---------------------------------------------------------------------------

function asciiTable(): (string | undefined)[] {
  const table: (string | undefined)[] = new Array(256).fill(undefined);
  for (let code = 32; code < 127; code += 1) table[code] = String.fromCharCode(code);
  return table;
}

/** Windows (cp1252) : l'encodage le plus répandu des polices simples. */
const WIN_ANSI: readonly (string | undefined)[] = (() => {
  const table = asciiTable();
  const specials = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
  for (let index = 0; index < specials.length; index += 1) {
    const char = specials.charAt(index);
    table[128 + index] = char.charCodeAt(0) < 160 ? undefined : char;
  }
  for (let code = 160; code < 256; code += 1) table[code] = String.fromCharCode(code);
  table[160] = ' ';
  table[173] = '-';
  return table;
})();

/** Mac OS Roman (PDF faits sur Mac ou iPhone, quand la police n'a pas sa table). */
const MAC_ROMAN: readonly (string | undefined)[] = (() => {
  const table = asciiTable();
  const upper =
    'ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»… ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔ\uF8FFÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ';
  for (let index = 0; index < upper.length; index += 1) table[128 + index] = upper.charAt(index);
  return table;
})();

/** Encodage « standard » d'Adobe : comme l'ASCII, sauf les deux apostrophes. */
const STANDARD: readonly (string | undefined)[] = (() => {
  const table = asciiTable();
  table[39] = '’';
  table[96] = '‘';
  return table;
})();

function tableNamed(name: string | null): readonly (string | undefined)[] | null {
  if (name === 'WinAnsiEncoding') return WIN_ANSI;
  if (name === 'MacRomanEncoding') return MAC_ROMAN;
  if (name === 'StandardEncoding') return STANDARD;
  return null;
}

/** Noms de glyphes courants (liste d'Adobe, réduite à ce qu'on croise dans un billet). */
const GLYPHS: Record<string, string> = {
  space: ' ', nbspace: ' ', nonbreakingspace: ' ', exclam: '!', quotedbl: '"', numbersign: '#', dollar: '$',
  percent: '%', ampersand: '&', quotesingle: "'", parenleft: '(', parenright: ')', asterisk: '*', plus: '+',
  comma: ',', hyphen: '-', minus: '-', period: '.', slash: '/', zero: '0', one: '1', two: '2', three: '3',
  four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', colon: ':', semicolon: ';', less: '<',
  equal: '=', greater: '>', question: '?', at: '@', bracketleft: '[', backslash: '\\', bracketright: ']',
  asciicircum: '^', underscore: '_', grave: '`', braceleft: '{', bar: '|', braceright: '}', asciitilde: '~',
  quoteleft: '‘', quoteright: '’', quotedblleft: '“', quotedblright: '”', quotesinglbase: '‚', quotedblbase: '„',
  endash: '–', emdash: '—', bullet: '•', ellipsis: '…', Euro: '€', euro: '€', sterling: '£', yen: '¥', cent: '¢',
  degree: '°', section: '§', paragraph: '¶', copyright: '©', registered: '®', trademark: '™',
  guillemotleft: '«', guillemotright: '»', guilsinglleft: '‹', guilsinglright: '›', periodcentered: '·',
  fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', germandbls: 'ß', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ',
  oslash: 'ø', Oslash: 'Ø', dotlessi: 'ı', multiply: '×', divide: '÷', plusminus: '±', onehalf: '½',
  onequarter: '¼', threequarters: '¾', onesuperior: '¹', twosuperior: '²', threesuperior: '³',
  ordfeminine: 'ª', ordmasculine: 'º', exclamdown: '¡', questiondown: '¿', currency: '¤', mu: 'µ',
  dagger: '†', daggerdbl: '‡', perthousand: '‰', fraction: '/', florin: 'ƒ', eth: 'ð', Eth: 'Ð', thorn: 'þ',
  Thorn: 'Þ', lslash: 'ł', Lslash: 'Ł', apostrophe: "'",
};

const ACCENTS: Record<string, string> = {
  acute: '\u0301', grave: '\u0300', circumflex: '\u0302', dieresis: '\u0308', tilde: '\u0303', cedilla: '\u0327',
  caron: '\u030C', ring: '\u030A', ogonek: '\u0328', macron: '\u0304', breve: '\u0306', dotaccent: '\u0307',
  hungarumlaut: '\u030B',
};

function compose(text: string): string {
  return typeof text.normalize === 'function' ? text.normalize('NFC') : text;
}

/** « eacute » → « é », « uni20AC » → « € », « f_i » → « fi ». Inconnu : `undefined`. */
function glyphText(name: string, depth = 0): string | undefined {
  if (name.length === 1) return name;
  const known = GLYPHS[name];
  if (known) return known;
  if (depth > 3) return undefined;
  const uni = /^uni((?:[0-9A-Fa-f]{4})+)$/.exec(name);
  if (uni) {
    let out = '';
    for (let index = 0; index < uni[1].length; index += 4) out += String.fromCharCode(parseInt(uni[1].slice(index, index + 4), 16));
    return out;
  }
  const u = /^u([0-9A-Fa-f]{4,6})$/.exec(name);
  if (u) {
    const point = parseInt(u[1], 16);
    return point <= 0x10ffff ? String.fromCodePoint(point) : undefined;
  }
  const accented = /^([A-Za-z])(acute|grave|circumflex|dieresis|tilde|cedilla|caron|ring|ogonek|macron|breve|dotaccent|hungarumlaut)$/.exec(name);
  if (accented) return compose(accented[1] + ACCENTS[accented[2]]);
  const dot = name.indexOf('.');
  if (dot > 0) return glyphText(name.slice(0, dot), depth + 1);
  if (name.includes('_')) {
    const parts = name.split('_').map((part) => glyphText(part, depth + 1));
    return parts.every((part) => part !== undefined) ? parts.join('') : undefined;
  }
  return undefined;
}

// Largeurs (millièmes de cadratin) des caractères 32 à 126 des polices « standard » qu'un PDF peut
// citer sans donner leurs largeurs. Relevées dans les fichiers AFM d'Adobe, deux signes en base 36.
const STANDARD_WIDTHS: Record<string, string> = {
  helvetica:
    '7q7q9vfgfgopij5b9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg7q7qg8g8g8fgs7ijijk2k2ijgzlmk27qdwijfgn5k2lmijlmk2ijgzk2ijq8ijijgz7q7q7qd1fg99fgfgdwfgfg7qfgfg6666dw66n5fgfgfgfg99dw7qfgdwk2dwdwdw9a789ag8',
  helveticaBold:
    '7q99d6fgfgopk26m9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg9999g8g8g8gzr3k2k2k2k2ijgzlmk27qfgk2gzn5k2lmijlmk2ijgzk2ijq8ijijgz997q99g8fg99fggzfggzfg99gzgz7q7qfg7qopgzgzgzgzatfg99gzfglmfgfgdwat7satg8',
  times:
    '6y99bcdwdwn5lm509999dwfo6y996y7qdwdwdwdwdwdwdwdwdwdw7q7qfofofoccplk2ijijk2gzfgk2k299atk2gzopk2k2fgk2ijfggzk2k2q8k2k2gz997q99d1dw99ccdwccdwcc99dwdw7q7qdw7qlmdwdwdwdw99at7qdwdwk2dwdwccdc5kdcf1',
  timesBold:
    '6y99ffdwdwrsn57q9999dwfu6y996y7qdwdwdwdwdwdwdwdwdwdw9999fufufudwpuk2ijk2k2ijgzlmlmatdwlmijq8k2lmgzlmk2fgijk2k2rsk2k2ij997q99g5dw99dwfgccfgcc99dwfg7q99fg7qn5fgdwfgfgccat99fgdwk2dwdwccay64ayeg',
  timesItalic:
    '6y99bodwdwn5lm5y9999dwir6y996y7qdwdwdwdwdwdwdwdwdwdw9999iririrdwpkgzgzijk2gzgzk2k299ccijfgn5ijk2gzk2gzdwfgk2gzn5gzfgfgat7qatbqdw99dwdwccdwcc7qdwdw7q7qcc7qk2dwdwdwdwatat7qdwccijccccatb47nb4f1',
  timesBoldItalic:
    '6yatffdwdwn5lm7q9999dwfu6y996y7qdwdwdwdwdwdwdwdwdwdw9999fufufudwn4ijijijk2ijijk2lmatdwijgzopk2k2gzk2ijfggzk2ijopijgzgz997q99fudw99dwdwccdwcc99dwfg7q7qdw7qlmfgdwdwdwatat7qfgccijdwccat9o649ofu',
};

/** Largeur d'un caractère pour une police standard citée par son seul nom (`null` : police inconnue). */
function standardWidth(baseFont: string): ((text: string) => number) | null {
  const name = baseFont.replace(/^[A-Z]{6}\+/, '').toLowerCase();
  if (name.includes('courier')) return () => 600;
  const bold = name.includes('bold');
  const italic = name.includes('italic') || name.includes('oblique');
  let key: string | null = null;
  if (name.includes('helvetica') || name.includes('arial')) key = bold ? 'helveticaBold' : 'helvetica';
  else if (name.includes('times')) key = bold ? (italic ? 'timesBoldItalic' : 'timesBold') : italic ? 'timesItalic' : 'times';
  if (!key) return null;
  const packed = STANDARD_WIDTHS[key];
  const usual = key.startsWith('helvetica') ? 556 : 500;
  return (text) => {
    if (!text) return usual;
    let code = text.charCodeAt(0);
    if (code > 126 && typeof text.normalize === 'function') code = text.normalize('NFD').charCodeAt(0);
    if (code < 32 || code > 126) return usual;
    return parseInt(packed.slice((code - 32) * 2, (code - 32) * 2 + 2), 36);
  };
}

// ---------------------------------------------------------------------------
// Polices
// ---------------------------------------------------------------------------

interface Font {
  /** Codes sur deux octets (polices « composites »). */
  wide: boolean;
  /** Texte d'un code ; `undefined` : la police ne dit pas à quelle lettre il correspond. */
  text(code: number): string | undefined;
  /** Avance du glyphe, en millièmes de la taille de police. */
  width(code: number, text: string | undefined): number;
}

const NO_FONT: Font = { wide: false, text: (code) => WIN_ANSI[code], width: () => 500 };

function utf16(hex: string): string {
  if (hex.length <= 2) return String.fromCharCode(parseInt(hex || '0', 16));
  let out = '';
  for (let index = 0; index + 4 <= hex.length; index += 4) out += String.fromCharCode(parseInt(hex.slice(index, index + 4), 16));
  return out;
}

/** Table « ToUnicode » d'une police : code → texte. */
function parseCMap(data: string): Map<number, string> {
  const map = new Map<number, string>();
  const chars = /beginbfchar([\s\S]*?)endbfchar/g;
  for (let section = chars.exec(data); section; section = chars.exec(data)) {
    const tokens = section[1].match(/<[0-9A-Fa-f\s]*>/g) ?? [];
    for (let index = 0; index + 1 < tokens.length && map.size < MAX_CMAP_ENTRIES; index += 2) {
      const source = tokens[index].replace(/[^0-9A-Fa-f]/g, '');
      const target = tokens[index + 1].replace(/[^0-9A-Fa-f]/g, '');
      if (source) map.set(parseInt(source, 16), utf16(target));
    }
  }
  const ranges = /beginbfrange([\s\S]*?)endbfrange/g;
  for (let section = ranges.exec(data); section; section = ranges.exec(data)) {
    const tokens = section[1].match(/<[0-9A-Fa-f\s]*>|\[|\]/g) ?? [];
    let index = 0;
    while (index + 2 < tokens.length && map.size < MAX_CMAP_ENTRIES) {
      const low = parseInt(tokens[index].replace(/[^0-9A-Fa-f]/g, ''), 16);
      const high = parseInt(tokens[index + 1].replace(/[^0-9A-Fa-f]/g, ''), 16);
      index += 2;
      if (!Number.isFinite(low) || !Number.isFinite(high)) break;
      const count = Math.min(high - low, 0xffff);
      if (tokens[index] === '[') {
        index += 1;
        for (let offset = 0; index < tokens.length && tokens[index] !== ']'; index += 1, offset += 1) {
          if (offset <= count) map.set(low + offset, utf16(tokens[index].replace(/[^0-9A-Fa-f]/g, '')));
        }
        index += 1;
      } else {
        const target = utf16(tokens[index].replace(/[^0-9A-Fa-f]/g, ''));
        index += 1;
        if (!target) continue;
        const head = target.slice(0, -1);
        const last = target.charCodeAt(target.length - 1);
        for (let offset = 0; offset <= count && map.size < MAX_CMAP_ENTRIES; offset += 1) {
          map.set(low + offset, head + String.fromCharCode((last + offset) & 0xffff));
        }
      }
    }
  }
  return map;
}

// ---------------------------------------------------------------------------
// Géométrie : où chaque morceau de texte est posé sur la page
// ---------------------------------------------------------------------------

type Matrix = readonly [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** `first` puis `second`. */
function multiply(first: Matrix, second: Matrix): Matrix {
  return [
    first[0] * second[0] + first[1] * second[2],
    first[0] * second[1] + first[1] * second[3],
    first[2] * second[0] + first[3] * second[2],
    first[2] * second[1] + first[3] * second[3],
    first[4] * second[0] + first[5] * second[2] + second[4],
    first[4] * second[1] + first[5] * second[3] + second[5],
  ];
}

interface Spot {
  x: number;
  y: number;
}

/** Assemble les morceaux de texte : saut de ligne quand la ligne change, espace quand il y a un vide. */
class TextBuilder {
  private parts: string[] = [];
  private size = 0;
  private tail = '\n';
  /** Fin du dernier morceau posé, direction de sa ligne et taille de ses lettres. */
  private last: { end: Spot; dx: number; dy: number; em: number } | null = null;
  /** Un signe illisible vient de passer : il vaudra une espace. */
  private gap = false;

  get full(): boolean {
    return this.size >= MAX_TEXT;
  }

  newPage(): void {
    this.last = null;
    this.gap = false;
  }

  add(text: string, start: Spot, end: Spot, dx: number, dy: number, em: number): void {
    let separator = '';
    const { last } = this;
    if (!last) separator = '\n';
    else {
      const vx = start.x - last.end.x;
      const vy = start.y - last.end.y;
      const along = vx * last.dx + vy * last.dy;
      const across = Math.abs(vy * last.dx - vx * last.dy);
      const big = Math.max(last.em, em);
      const small = Math.min(last.em, em);
      if (big > 0 && across > 0.5 * big) separator = '\n';
      else if (small > 0 && (along > 0.17 * small || along < -0.5 * big)) separator = ' ';
    }
    this.last = { end, dx, dy, em };
    if (!text) return;
    if (separator === '' && this.gap) separator = ' ';
    this.gap = false;
    if (separator === '\n' && this.tail === '\n') separator = '';
    if (separator === ' ' && (this.tail === ' ' || this.tail === '\n' || text.charAt(0) === ' ')) separator = '';
    this.parts.push(separator + text);
    this.size += separator.length + text.length;
    this.tail = text.charAt(text.length - 1);
  }

  /** Un signe que la police ne sait pas nommer (souvent une espace). */
  unknown(): void {
    this.gap = true;
  }

  text(): string {
    return this.parts.join('');
  }
}

// ---------------------------------------------------------------------------
// Le document
// ---------------------------------------------------------------------------

interface PdfObject {
  value: PdfValue;
  /** Position des données du flux dans le fichier. */
  data?: { start: number; end: number };
}

interface PageInfo {
  dict: Record<string, PdfValue>;
  resources: PdfValue | undefined;
}

interface GraphicsState {
  ctm: Matrix;
  font: Font;
  size: number;
  charSpace: number;
  wordSpace: number;
  scale: number;
  leading: number;
}

class Document {
  private readonly objects = new Map<number, PdfObject>();
  private readonly fonts = new Map<number, Font>();
  private operators = 0;
  /** Flux déjà décodés (un formulaire répété n'est décompressé qu'une fois). */
  private decoded = new Map<PdfObject, string | null>();
  private decodedTotal = 0;
  private forms = 0;
  private scanned = 0;
  protected = false;

  constructor(
    private readonly s: string,
    private readonly inflate: Inflate,
  ) {
    this.scan();
  }

  /** Repère tous les objets du fichier, dans l'ordre : la dernière version d'un objet l'emporte. */
  private scan(): void {
    const { s } = this;
    const marker = /(\d+)[\s\0]+(\d+)[\s\0]+obj(?![A-Za-z])/g;
    let pos = 0;
    for (;;) {
      marker.lastIndex = pos;
      const match = marker.exec(s);
      if (!match) break;
      pos = marker.lastIndex;
      const reader = new Reader(s, pos);
      let value: Token;
      try {
        value = reader.value();
      } catch {
        continue;
      }
      if (isKeyword(value)) continue;
      pos = reader.pos;
      const object: PdfObject = { value };
      if (isDict(value)) {
        reader.skip();
        if (s.startsWith('stream', reader.pos)) {
          let start = reader.pos + 6;
          if (s.charCodeAt(start) === 13) start += 1;
          if (s.charCodeAt(start) === 10) start += 1;
          let end = -1;
          const length = numberOf(value.v.Length);
          if (length !== null && length >= 0 && /^[\r\n \t]{0,4}endstream/.test(s.slice(start + length, start + length + 16))) {
            end = start + length;
          }
          if (end < 0) {
            const found = s.indexOf('endstream', start);
            end = found < 0 ? s.length : found;
            if (found >= 0 && s.charCodeAt(end - 1) === 10) end -= 1;
            if (found >= 0 && s.charCodeAt(end - 1) === 13) end -= 1;
          }
          object.data = { start, end: Math.max(start, end) };
          pos = Math.max(pos, end);
        }
        if (value.v.Encrypt !== undefined && nameOf(value.v.Type) === 'XRef') this.protected = true;
      }
      this.objects.set(Number(match[1]), object);
      if (object.data && isDict(value) && nameOf(value.v.Type) === 'ObjStm') this.expand(object);
    }
    // Table finale à l'ancienne : « trailer << … /Encrypt … >> ».
    const trailer = /trailer[\s\0]*<</g;
    for (let match = trailer.exec(s); match; match = trailer.exec(s)) {
      try {
        const dict = new Reader(s, match.index + 7).value();
        if (isDict(dict) && dict.v.Encrypt !== undefined) this.protected = true;
      } catch {
        // table abîmée : on continue sans elle
      }
    }
  }

  /** Objets rangés à plusieurs dans un flux compressé (PDF 1.5 et plus). */
  private expand(object: PdfObject): void {
    if (!isDict(object.value)) return;
    const data = this.decode(object);
    if (!data) return;
    const count = Math.min(numberOf(object.value.v.N) ?? 0, 100_000);
    const first = numberOf(object.value.v.First) ?? 0;
    const head = new Reader(data, 0, false);
    const entries: [number, number][] = [];
    try {
      for (let index = 0; index < count; index += 1) {
        const id = head.value();
        const offset = head.value();
        if (typeof id !== 'number' || typeof offset !== 'number') break;
        entries.push([id, offset]);
      }
    } catch {
      // en-tête tronqué : on garde ce qui a été lu
    }
    for (const [id, offset] of entries) {
      try {
        const value = new Reader(data, first + offset).value();
        if (!isKeyword(value)) this.objects.set(id, { value });
      } catch {
        // objet illisible : ignoré
      }
    }
  }

  private object(value: PdfValue | undefined): PdfObject | null {
    return isRef(value) ? (this.objects.get(value.n) ?? null) : null;
  }

  resolve(value: PdfValue | undefined): PdfValue | undefined {
    let current = value;
    for (let hop = 0; hop < 20 && isRef(current); hop += 1) current = this.objects.get(current.n)?.value;
    return isRef(current) ? undefined : current;
  }

  private dict(value: PdfValue | undefined): Record<string, PdfValue> | null {
    const resolved = this.resolve(value);
    return isDict(resolved) ? resolved.v : null;
  }

  private list(value: PdfValue | undefined): PdfValue[] {
    const resolved = this.resolve(value);
    if (resolved === undefined || resolved === null) return [];
    return Array.isArray(resolved) ? resolved : [resolved];
  }

  /** Données d'un flux, tous filtres défaits ; `null` si un filtre n'est pas géré. */
  private decode(object: PdfObject): string | null {
    const known = this.decoded.get(object);
    if (known !== undefined) return known;
    // Budget dépassé : le document n'est plus lu (ce qui a déjà été trouvé est gardé).
    if (this.decodedTotal > MAX_TOTAL_DECODED) return null;
    const result = this.decodeNow(object);
    this.decodedTotal += result ? result.length : (object.data ? object.data.end - object.data.start : 0);
    if (this.decoded.size < 5000) this.decoded.set(object, result);
    return result;
  }

  private decodeNow(object: PdfObject): string | null {
    if (!object.data || !isDict(object.value)) return null;
    const dict = object.value.v;
    let data = this.s.slice(object.data.start, object.data.end);
    const filters = this.list(dict.Filter ?? dict.F);
    const parms = this.list(dict.DecodeParms ?? dict.DP);
    for (let index = 0; index < filters.length; index += 1) {
      const filter = nameOf(this.resolve(filters[index]));
      if (filter === 'FlateDecode' || filter === 'Fl') {
        let bytes: Uint8Array;
        try {
          bytes = this.inflate(bytesOf(data));
        } catch {
          return null;
        }
        if (bytes.length > MAX_STREAM) bytes = bytes.subarray(0, MAX_STREAM);
        data = latin1(unpredict(bytes, this.dict(parms[index])));
      } else if (filter === 'ASCIIHexDecode' || filter === 'AHx') data = hexDecode(data);
      else if (filter === 'ASCII85Decode' || filter === 'A85') data = ascii85Decode(data);
      else return null;
    }
    return data.length > MAX_STREAM ? data.slice(0, MAX_STREAM) : data;
  }

  private stream(value: PdfValue | undefined): string | null {
    let current = value;
    for (let hop = 0; hop < 20 && isRef(current); hop += 1) {
      const object = this.objects.get(current.n);
      if (!object) return null;
      if (object.data) return this.decode(object);
      current = object.value;
    }
    return null;
  }

  /**
   * Images rangées dans le fichier (un code-barres y est souvent une petite image). Seules les formes
   * simples sont lues : JPEG tel quel, ou pixels compressés en gris, couleur ou palette.
   */
  images(): PdfImage[] {
    const found: PdfImage[] = [];
    for (const object of this.objects.values()) {
      if (found.length >= MAX_IMAGES) break;
      if (!object.data || !isDict(object.value)) continue;
      const dict = object.value.v;
      if (nameOf(this.resolve(dict.Subtype)) !== 'Image') continue;
      const width = numberOf(this.resolve(dict.Width) as Token) ?? 0;
      const height = numberOf(this.resolve(dict.Height) as Token) ?? 0;
      if (width < 16 || height < 8 || width > 6000 || height > 6000 || width * height > MAX_IMAGE_PIXELS) continue;
      const filters = this.list(dict.Filter ?? dict.F).map((filter) => nameOf(this.resolve(filter)));
      const last = filters[filters.length - 1];
      if (last === 'DCTDecode' || last === 'DCT') {
        // JPEG : gardé tel quel, une fois défaits les emballages qui le précèdent.
        let data: string | null = this.s.slice(object.data.start, object.data.end);
        for (const filter of filters.slice(0, -1)) {
          if (data === null) break;
          if (filter === 'ASCII85Decode' || filter === 'A85') data = ascii85Decode(data);
          else if (filter === 'ASCIIHexDecode' || filter === 'AHx') data = hexDecode(data);
          else data = null;
        }
        if (data !== null && data.length <= MAX_STREAM) found.push({ kind: 'jpeg', width, height, data: bytesOf(data) });
        continue;
      }
      try {
        const gray = this.grayPixels(object, dict, width, height);
        if (gray) found.push({ kind: 'gray', width, height, data: gray });
      } catch {
        // image abîmée : ignorée
      }
    }
    return found;
  }

  /** Pixels d'une image en niveaux de gris (0 = noir), ou `null` si sa forme n'est pas gérée. */
  private grayPixels(object: PdfObject, dict: Record<string, PdfValue>, width: number, height: number): Uint8Array | null {
    const mask = this.resolve(dict.ImageMask) === true;
    const bits = mask ? 1 : (numberOf(this.resolve(dict.BitsPerComponent) as Token) ?? 0);
    if (bits !== 1 && bits !== 2 && bits !== 4 && bits !== 8) return null;
    // Espace de couleur : nombre de composantes, et palette éventuelle.
    let components = 1;
    let palette: { base: number; table: string } | null = null;
    if (!mask) {
      const space = this.resolve(dict.ColorSpace);
      const parts = Array.isArray(space) ? space : [space];
      const count = (value: PdfValue | undefined): number | null => {
        const resolved = this.resolve(value);
        const list = Array.isArray(resolved) ? resolved : [resolved];
        const name = nameOf(this.resolve(list[0]));
        if (name === 'DeviceGray' || name === 'CalGray' || name === 'G') return 1;
        if (name === 'DeviceRGB' || name === 'CalRGB' || name === 'RGB') return 3;
        if (name === 'DeviceCMYK' || name === 'CMYK') return 4;
        if (name === 'ICCBased') return numberOf(this.dict(list[1])?.N) ?? null;
        return null;
      };
      const name = nameOf(this.resolve(parts[0]));
      if (name === 'Indexed' || name === 'I') {
        const base = count(parts[1]);
        const lookup = this.resolve(parts[3]);
        const table = isStr(lookup as Token) ? (lookup as PdfStr).v : this.stream(parts[3]);
        if (!base || table === null) return null;
        palette = { base, table };
      } else {
        const direct = count(space);
        if (!direct) return null;
        components = direct;
      }
    }
    const data = this.decode(object);
    const rowBytes = Math.ceil((width * components * bits) / 8);
    if (data === null || data.length < rowBytes * height) return null;
    const decode = this.list(dict.Decode).map((value) => numberOf(value as Token) ?? 0);
    const inverted = decode.length >= 2 && decode[0]! > decode[1]!;
    const max = (1 << bits) - 1;
    const out = new Uint8Array(width * height);
    const lum = (r: number, g: number, b: number) => Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    for (let y = 0; y < height; y += 1) {
      const row = y * rowBytes;
      const sample = (index: number): number => {
        if (bits === 8) return data.charCodeAt(row + index);
        const bit = index * bits;
        return (data.charCodeAt(row + (bit >> 3)) >> (8 - bits - (bit & 7))) & max;
      };
      for (let x = 0; x < width; x += 1) {
        let gray: number;
        if (palette) {
          const at = sample(x) * palette.base;
          const c = (offset: number) => palette!.table.charCodeAt(at + offset) || 0;
          gray = palette.base === 1 ? c(0) : palette.base === 3 ? lum(c(0), c(1), c(2)) : Math.round(255 - Math.min(255, lum(c(0), c(1), c(2)) + c(3)));
        } else if (components === 1) {
          gray = Math.round((sample(x) * 255) / max);
          if (inverted) gray = 255 - gray;
        } else if (components === 3) {
          gray = lum((sample(x * 3) * 255) / max, (sample(x * 3 + 1) * 255) / max, (sample(x * 3 + 2) * 255) / max);
        } else {
          // CMJN : plus il y a d'encre, plus c'est sombre.
          const ink = lum((sample(x * 4) * 255) / max, (sample(x * 4 + 1) * 255) / max, (sample(x * 4 + 2) * 255) / max) + (sample(x * 4 + 3) * 255) / max;
          gray = Math.round(255 - Math.min(255, ink));
        }
        out[y * width + x] = gray;
      }
    }
    return out;
  }

  /** Les pages, dans l'ordre du document. */
  pages(): PageInfo[] {
    const pages: PageInfo[] = [];
    const seen = new Set<Record<string, PdfValue>>();
    const visit = (value: PdfValue | undefined, inherited: PdfValue | undefined, depth: number): void => {
      const node = this.dict(value);
      if (!node || seen.has(node) || depth > 40 || pages.length >= MAX_PAGES) return;
      seen.add(node);
      const resources = node.Resources ?? inherited;
      const kids = this.resolve(node.Kids);
      if (Array.isArray(kids)) for (const kid of kids) visit(kid, resources, depth + 1);
      else if (node.Contents !== undefined || nameOf(this.resolve(node.Type)) === 'Page') pages.push({ dict: node, resources });
    };
    for (const object of this.objects.values()) {
      if (isDict(object.value) && nameOf(this.resolve(object.value.v.Type)) === 'Catalog') visit(object.value.v.Pages, undefined, 0);
    }
    if (pages.length === 0) {
      // Document abîmé (pas de sommaire) : les pages dans l'ordre de leurs numéros.
      const ids = [...this.objects.keys()].sort((a, b) => a - b);
      for (const id of ids) {
        const value = this.objects.get(id)?.value;
        if (isDict(value) && nameOf(this.resolve(value.v.Type)) === 'Page' && pages.length < MAX_PAGES) {
          pages.push({ dict: value.v, resources: value.v.Resources });
        }
      }
    }
    return pages;
  }

  private font(value: PdfValue | undefined): Font {
    const id = isRef(value) ? value.n : null;
    const known = id === null ? undefined : this.fonts.get(id);
    if (known) return known;
    const font = this.buildFont(this.dict(value));
    if (id !== null) this.fonts.set(id, font);
    return font;
  }

  private buildFont(dict: Record<string, PdfValue> | null): Font {
    if (!dict) return NO_FONT;
    const subtype = nameOf(this.resolve(dict.Subtype));
    const unicodeData = this.stream(dict.ToUnicode);
    const unicode = unicodeData ? parseCMap(unicodeData) : null;
    const usable = unicode && unicode.size > 0 ? unicode : null;

    if (subtype === 'Type0') {
      const descendant = this.dict(this.list(dict.DescendantFonts)[0]);
      const usual = numberOf(this.resolve(descendant?.DW)) ?? 1000;
      const single = new Map<number, number>();
      const ranges: [number, number, number][] = [];
      const widths = this.list(descendant?.W);
      for (let index = 0; index < widths.length; ) {
        const first = numberOf(this.resolve(widths[index]));
        const next = this.resolve(widths[index + 1]);
        if (first === null) break;
        if (Array.isArray(next)) {
          next.forEach((width, offset) => {
            const value = numberOf(this.resolve(width));
            if (value !== null && single.size < MAX_CMAP_ENTRIES) single.set(first + offset, value);
          });
          index += 2;
        } else {
          const last = numberOf(next);
          const width = numberOf(this.resolve(widths[index + 2]));
          if (last === null || width === null) break;
          ranges.push([first, last, width]);
          index += 3;
        }
      }
      // Sans table, certains encodages sont déjà de l'Unicode (UTF-16).
      const encoding = nameOf(this.resolve(dict.Encoding)) ?? '';
      const direct = !usable && /UCS2|UTF16/i.test(encoding);
      return {
        wide: true,
        text: (code) => usable?.get(code) ?? (direct ? String.fromCharCode(code) : undefined),
        width: (code) => {
          const exact = single.get(code);
          if (exact !== undefined) return exact;
          for (const [first, last, width] of ranges) if (code >= first && code <= last) return width;
          return usual;
        },
      };
    }

    const baseFont = nameOf(this.resolve(dict.BaseFont)) ?? '';
    const table = this.encodingTable(dict, baseFont, subtype);
    const text = (code: number): string | undefined => usable?.get(code) ?? table[code];
    const widths = this.resolve(dict.Widths);
    if (Array.isArray(widths) && widths.length > 0) {
      const first = numberOf(this.resolve(dict.FirstChar)) ?? 0;
      const missing = numberOf(this.resolve(this.dict(dict.FontDescriptor)?.MissingWidth)) ?? 0;
      // Police dessinée dans le PDF (Type 3) : ses largeurs ont leur propre échelle.
      const matrix = this.list(dict.FontMatrix);
      const unit = subtype === 'Type3' ? (numberOf(this.resolve(matrix[0])) ?? 0.001) * 1000 : 1;
      const values = widths.map((width) => numberOf(this.resolve(width)));
      return { wide: false, text, width: (code) => (values[code - first] ?? missing) * unit };
    }
    const standard = standardWidth(baseFont);
    return { wide: false, text, width: (_code, piece) => (standard ? standard(piece ?? '') : 500) };
  }

  private encodingTable(dict: Record<string, PdfValue>, baseFont: string, subtype: string | null): readonly (string | undefined)[] {
    // Polices de symboles : leurs codes ne sont pas des lettres.
    if (/symbol|dingbats/i.test(baseFont)) return new Array<string | undefined>(256).fill(undefined);
    const encoding = this.resolve(dict.Encoding);
    const fallback = subtype === 'Type1' && encoding === undefined ? STANDARD : WIN_ANSI;
    if (isName(encoding)) return tableNamed(encoding.v) ?? fallback;
    if (!isDict(encoding)) return fallback;
    const table = [...(tableNamed(nameOf(this.resolve(encoding.v.BaseEncoding))) ?? fallback)];
    let code = 0;
    for (const entry of this.list(encoding.v.Differences)) {
      const item = this.resolve(entry);
      if (typeof item === 'number') code = item;
      else if (isName(item)) {
        if (code >= 0 && code < 256) table[code] = glyphText(item.v);
        code += 1;
      }
    }
    return table;
  }

  /** Lit le contenu d'une page (ou d'un bloc réutilisé) et pose son texte dans `builder`. */
  run(data: string, resources: PdfValue | undefined, base: Matrix, depth: number, builder: TextBuilder): void {
    // Budget de lecture : un contenu rejoué sans fin (formulaire géant répété) s'arrête ici.
    this.scanned += data.length;
    if (this.scanned > MAX_SCANNED) return;
    const reader = new Reader(data, 0, false);
    const res = this.dict(resources);
    const fonts = this.dict(res?.Font);
    const xobjects = this.dict(res?.XObject);
    const stack: GraphicsState[] = [];
    let state: GraphicsState = { ctm: base, font: NO_FONT, size: 0, charSpace: 0, wordSpace: 0, scale: 1, leading: 0 };
    let tm: Matrix = IDENTITY;
    let line: Matrix = IDENTITY;
    // Texte « réel » annoncé par le document pour un groupe de signes (ligatures, écritures complexes).
    const marked: (string | null)[] = [];
    let hidden = 0;
    let actual: string | null = null;
    let operands: PdfValue[] = [];
    const num = (index: number): number => numberOf(operands[index]) ?? 0;

    const move = (tx: number, ty: number): void => {
      line = multiply([1, 0, 0, 1, tx, ty], line);
      tm = line;
    };

    const show = (value: PdfValue | undefined): void => {
      if (!isStr(value)) return;
      const { font, size, charSpace, wordSpace, scale } = state;
      const before = multiply(tm, state.ctm);
      const length = Math.hypot(before[0], before[1]);
      const dx = length > 0 ? before[0] / length : 1;
      const dy = length > 0 ? before[1] / length : 0;
      const bytes = value.v;
      const step = font.wide ? 2 : 1;
      let text = '';
      let advance = 0;
      let unknown = false;
      for (let index = 0; index + step <= bytes.length; index += step) {
        const code = font.wide ? (bytes.charCodeAt(index) << 8) | bytes.charCodeAt(index + 1) : bytes.charCodeAt(index);
        const piece = font.text(code);
        if (piece === undefined) unknown = true;
        else text += piece;
        advance += ((font.width(code, piece) / 1000) * size + charSpace + (!font.wide && code === 32 ? wordSpace : 0)) * scale;
      }
      tm = multiply([1, 0, 0, 1, advance, 0], tm);
      const after = multiply(tm, state.ctm);
      if (hidden > 0) {
        text = actual ?? '';
        actual = null;
      } else if (unknown && !text) builder.unknown();
      builder.add(text, { x: before[4], y: before[5] }, { x: after[4], y: after[5] }, dx, dy, Math.abs(size) * length);
    };

    for (;;) {
      if (builder.full) return;
      this.operators += 1;
      if (this.operators > MAX_OPERATORS) return;
      let token: Token;
      try {
        token = reader.value();
      } catch {
        return;
      }
      if (!isKeyword(token)) {
        if (operands.length < 64) operands.push(token);
        continue;
      }
      switch (token.v) {
        case 'q':
          if (stack.length < 200) stack.push(state);
          break;
        case 'Q':
          state = stack.pop() ?? state;
          break;
        case 'cm':
          state = { ...state, ctm: multiply([num(0), num(1), num(2), num(3), num(4), num(5)], state.ctm) };
          break;
        case 'BT':
          tm = IDENTITY;
          line = IDENTITY;
          break;
        case 'Tf': {
          const name = operands[0];
          state = { ...state, font: isName(name) && fonts ? this.font(fonts[name.v]) : NO_FONT, size: num(1) };
          break;
        }
        case 'Tc':
          state = { ...state, charSpace: num(0) };
          break;
        case 'Tw':
          state = { ...state, wordSpace: num(0) };
          break;
        case 'Tz':
          state = { ...state, scale: num(0) / 100 };
          break;
        case 'TL':
          state = { ...state, leading: num(0) };
          break;
        case 'Td':
          move(num(0), num(1));
          break;
        case 'TD':
          state = { ...state, leading: -num(1) };
          move(num(0), num(1));
          break;
        case 'Tm':
          tm = [num(0), num(1), num(2), num(3), num(4), num(5)];
          line = tm;
          break;
        case 'T*':
          move(0, -state.leading);
          break;
        case 'Tj':
          show(operands[0]);
          break;
        case "'":
          move(0, -state.leading);
          show(operands[0]);
          break;
        case '"':
          state = { ...state, wordSpace: num(0), charSpace: num(1) };
          move(0, -state.leading);
          show(operands[2]);
          break;
        case 'TJ': {
          const items = operands[0];
          if (Array.isArray(items)) {
            for (const item of items) {
              if (typeof item === 'number') tm = multiply([1, 0, 0, 1, (-item / 1000) * state.size * state.scale, 0], tm);
              else show(item);
            }
          }
          break;
        }
        case 'BMC':
          marked.push(null);
          break;
        case 'BDC': {
          const props = operands[1];
          const real = isDict(props) && isStr(props.v.ActualText) ? textString(props.v.ActualText.v) : null;
          marked.push(real);
          if (real !== null) {
            hidden += 1;
            if (hidden === 1) actual = real;
          }
          break;
        }
        case 'EMC':
          if (marked.pop() != null) hidden = Math.max(0, hidden - 1);
          break;
        case 'Do': {
          const name = operands[0];
          const target = isName(name) && xobjects ? xobjects[name.v] : undefined;
          const form = this.dict(target);
          this.forms += 1;
          if (form && depth < MAX_FORM_DEPTH && this.forms <= MAX_FORMS && nameOf(this.resolve(form.Subtype)) === 'Form') {
            const content = this.stream(target);
            if (content) {
              const m = this.list(form.Matrix).map((entry) => numberOf(this.resolve(entry)) ?? 0);
              const matrix: Matrix = m.length === 6 ? [m[0], m[1], m[2], m[3], m[4], m[5]] : IDENTITY;
              this.run(content, form.Resources ?? resources, multiply(matrix, state.ctm), depth + 1, builder);
            }
          }
          break;
        }
        case 'BI': {
          // Image écrite dans le contenu : on saute ses octets jusqu'à « EI ».
          const begin = /[\s\0]ID[\s\0]/g;
          begin.lastIndex = reader.pos;
          const image = begin.exec(data);
          if (!image) return;
          const finish = /[\s\0]EI(?=[\s\0]|$)/g;
          finish.lastIndex = begin.lastIndex;
          const done = finish.exec(data);
          if (!done) return;
          reader.pos = finish.lastIndex;
          break;
        }
        default:
          break;
      }
      operands = [];
    }
  }

  /** Texte d'une page. */
  readPage(page: PageInfo, builder: TextBuilder): void {
    const contents = this.resolve(page.dict.Contents);
    const parts = Array.isArray(contents) ? contents : [page.dict.Contents];
    const data = parts.map((part) => this.stream(part) ?? '').join('\n');
    builder.newPage();
    this.run(data, page.resources, IDENTITY, 0, builder);
  }
}

function nameOf(value: PdfValue | undefined): string | null {
  return isName(value) ? value.v : null;
}

/** Chaîne de texte d'un PDF : UTF-16 (avec sa marque) ou caractères latins. */
function textString(bytes: string): string {
  if (bytes.charCodeAt(0) === 0xfe && bytes.charCodeAt(1) === 0xff) {
    let out = '';
    for (let index = 2; index + 1 < bytes.length; index += 2) {
      out += String.fromCharCode((bytes.charCodeAt(index) << 8) | bytes.charCodeAt(index + 1));
    }
    return out;
  }
  return bytes;
}

/** Remet le texte au propre : espaces insécables, ligatures, signes invisibles, lignes vides. */
export function tidyPdfText(text: string): string {
  const lines = text
    .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000\t]/g, ' ')
    .replace(/[\u00AD\u200B-\u200F\u2028-\u202E\u2060\uFEFF]/g, '')
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    // Signes de commande, pictogrammes de polices d'icônes, « caractère inconnu ».
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\uE000-\uF8FF\uFFFD]/g, '')
    .split('\n')
    .map((line) => line.replace(/ {2,}/g, ' ').trim());
  return lines.filter((line, index) => line !== '' || (index > 0 && lines[index - 1] !== '')).join('\n').trim();
}

/**
 * Texte d'un PDF. Ne lève jamais d'erreur : un fichier illisible donne un texte vide et la raison
 * (`not-pdf` : ce n'est pas un PDF ; `protected` : mot de passe ; `no-text` : scan ou fichier abîmé).
 */
export function extractPdfText(bytes: Uint8Array, inflate: Inflate): PdfText {
  let pages = 0;
  try {
    const head = latin1(bytes.subarray(0, 1024));
    if (!head.includes('%PDF-')) return { text: '', pages: 0, failure: 'not-pdf' };
    const document = new Document(latin1(bytes), inflate);
    if (document.protected) return { text: '', pages: 0, failure: 'protected' };
    const builder = new TextBuilder();
    for (const page of document.pages()) {
      if (builder.full) break;
      pages += 1;
      try {
        document.readPage(page, builder);
      } catch {
        // page abîmée : on garde les autres
      }
    }
    const text = tidyPdfText(builder.text()).slice(0, MAX_TEXT);
    // Quelques lettres au moins : sinon c'est un scan, ou une police sans table de lettres.
    const letters = text.replace(/[^\p{L}\p{N}]/gu, '').length;
    return letters >= 3 ? { text, pages, failure: null } : { text: '', pages, failure: 'no-text' };
  } catch {
    return { text: '', pages, failure: 'no-text' };
  }
}

/**
 * Images rangées dans un PDF (pour y chercher un code-barres). Ne lève jamais d'erreur : liste vide
 * pour un fichier illisible ou protégé. Un code DESSINÉ (traits, police) n'est pas une image : il
 * n'est pas vu ici.
 */
export function extractPdfImages(bytes: Uint8Array, inflate: Inflate): PdfImage[] {
  try {
    if (!latin1(bytes.subarray(0, 1024)).includes('%PDF-')) return [];
    const document = new Document(latin1(bytes), inflate);
    return document.protected ? [] : document.images();
  } catch {
    return [];
  }
}
