import { deflateSync } from 'zlib';

import { inflateBytes, readPdfText } from './pdfText';

// Le module natif de fichiers est remplacé : `bytes()` renvoie le fichier préparé par le test.
const mockFile: { bytes: Uint8Array | null } = { bytes: null };

jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    async bytes(): Promise<Uint8Array> {
      if (!mockFile.bytes) throw new Error('fichier absent');
      return mockFile.bytes;
    }
  },
}));

jest.mock('@/services/files', () => ({
  uriFor: (relativePath: string | null | undefined) => (relativePath ? `file:///app/escale/${relativePath}` : null),
}));

function latin1(text: string): Uint8Array {
  return new Uint8Array(Buffer.from(text, 'latin1'));
}

/** Un PDF d'une page dont le contenu est compressé, comme ceux des sites de réservation. */
function samplePdf(lines: string[]): Uint8Array {
  const content = `BT /F1 12 Tf 72 720 Td ${lines.map((line) => `(${line}) Tj 0 -16 Td`).join(' ')} ET`;
  const packed = deflateSync(Buffer.from(content, 'latin1')).toString('latin1');
  return latin1(
    '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n' +
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n' +
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> >> /Contents 4 0 R >>\nendobj\n' +
      `4 0 obj\n<< /Length ${packed.length} /Filter /FlateDecode >>\nstream\n${packed}\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`,
  );
}

describe('inflateBytes', () => {
  it('décompresse un flux zlib', () => {
    const packed = new Uint8Array(deflateSync(Buffer.from('Bonjour Camille, bon voyage !'.repeat(50), 'latin1')));
    expect(Buffer.from(inflateBytes(packed)).toString('latin1')).toBe('Bonjour Camille, bon voyage !'.repeat(50));
  });

  it('garde le début d’un flux dont la fin est abîmée', () => {
    const packed = new Uint8Array(deflateSync(Buffer.from('ABCDEFGHIJ'.repeat(4000), 'latin1')));
    const start = Buffer.from(inflateBytes(packed.subarray(0, packed.length - 8))).toString('latin1');
    expect(start.length).toBeGreaterThan(1000);
    expect('ABCDEFGHIJ'.repeat(4000).startsWith(start)).toBe(true);
    expect(inflateBytes(new Uint8Array([1, 2, 3, 4, 5])).length).toBe(0);
  });

  it('s’arrête à 8 Mo (fichier piégé qui gonfle sans fin)', () => {
    const packed = new Uint8Array(deflateSync(Buffer.alloc(30 * 1024 * 1024)));
    expect(packed.length).toBeLessThan(100_000);
    const out = inflateBytes(packed);
    expect(out.length).toBeGreaterThan(1024 * 1024);
    expect(out.length).toBeLessThanOrEqual(8 * 1024 * 1024);
  });
});

describe('readPdfText', () => {
  beforeEach(() => {
    mockFile.bytes = null;
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('lit le texte d’un PDF rangé dans l’app', async () => {
    mockFile.bytes = samplePdf(['Confirmation de r\\351servation', 'Arriv\\351e : 12 mars 2027', 'Prix total : 286,40 \\200']);
    expect(await readPdfText('tickets/abc.pdf')).toEqual({
      text: 'Confirmation de réservation\nArrivée : 12 mars 2027\nPrix total : 286,40 €',
      pages: 1,
      failure: null,
    });
  });

  it('ne lève jamais d’erreur : fichier absent, vide, trop gros ou qui n’est pas un PDF', async () => {
    expect(await readPdfText('tickets/absent.pdf')).toEqual({ text: '', pages: 0, failure: 'no-text' });
    expect(await readPdfText('')).toEqual({ text: '', pages: 0, failure: 'no-text' });
    mockFile.bytes = new Uint8Array(0);
    expect((await readPdfText('tickets/vide.pdf')).failure).toBe('no-text');
    mockFile.bytes = new Uint8Array(9 * 1024 * 1024);
    expect((await readPdfText('tickets/gros.pdf')).failure).toBe('no-text');
    mockFile.bytes = latin1('Ceci est une image renommée en .pdf');
    expect((await readPdfText('tickets/faux.pdf')).failure).toBe('not-pdf');
  });
});
