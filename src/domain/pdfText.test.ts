import { readFileSync } from 'fs';
import { join } from 'path';
import { deflateSync, inflateSync } from 'zlib';

import { parseBooking } from './bookingImport';
import { extractPdfText, tidyPdfText } from './pdfText';

const inflate = (data: Uint8Array) => new Uint8Array(inflateSync(data));

/** Chaîne → octets (un caractère = un octet, comme dans un fichier PDF). */
function bytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) out[index] = text.charCodeAt(index) & 0xff;
  return out;
}

function binary(data: Uint8Array): string {
  let out = '';
  for (const byte of data) out += String.fromCharCode(byte);
  return out;
}

function stream(content: string, dict = ''): string {
  return `<< /Length ${content.length} ${dict} >>\nstream\n${content}\nendstream`;
}

/** Un PDF minimal : ses objets, dans l'ordre, puis la table finale. */
function pdf(objects: Record<number, string>, trailer = '<< /Root 1 0 R >>'): Uint8Array {
  let out = '%PDF-1.4\n';
  for (const [id, body] of Object.entries(objects)) out += `${id} 0 obj\n${body}\nendobj\n`;
  return bytes(`${out}trailer\n${trailer}\n%%EOF\n`);
}

const HELVETICA = '/F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';

/** Une page, son contenu et ses polices. */
function page(content: string, fonts = HELVETICA, more: Record<number, string> = {}, resources = ''): Uint8Array {
  return pdf({
    1: '<< /Type /Catalog /Pages 2 0 R >>',
    2: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    3: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << ${fonts} >> ${resources} >> /Contents 4 0 R >>`,
    4: stream(content),
    ...more,
  });
}

const read = (data: Uint8Array) => extractPdfText(data, inflate);

describe('extractPdfText : texte simple', () => {
  it('refuse ce qui n’est pas un PDF', () => {
    expect(read(bytes('Bonjour, ceci est un simple texte.'))).toEqual({ text: '', pages: 0, failure: 'not-pdf' });
    expect(read(new Uint8Array(0)).failure).toBe('not-pdf');
  });

  it('lit des lignes, avec les accents et le signe €', () => {
    const result = read(page('BT /F1 12 Tf 72 720 Td (Bonjour Camille) Tj 0 -16 Td (Arriv\\351e : 12 mars 2027) Tj 0 -16 Td (Prix total : 286,40 \\200) Tj ET'));
    expect(result).toEqual({ text: 'Bonjour Camille\nArrivée : 12 mars 2027\nPrix total : 286,40 €', pages: 1, failure: null });
  });

  it('comprend les chaînes écrites en hexadécimal et les caractères protégés', () => {
    const result = read(page('BT /F1 12 Tf 72 720 Td <426F6E6A6F7572> Tj 0 -16 Td (a\\(b\\)c \\\\ fin) Tj ET'));
    expect(result.text).toBe('Bonjour\na(b)c \\ fin');
  });

  it('passe à la ligne avec T*, \' et "', () => {
    const result = read(page('BT /F1 10 Tf 14 TL 72 720 Td (un) Tj T* (deux) Tj (trois) \' 0 0 (quatre) " ET'));
    expect(result.text).toBe('un\ndeux\ntrois\nquatre');
  });
});

describe('extractPdfText : espaces et lignes retrouvés par la position', () => {
  it('ne coupe pas un mot pour un petit réglage entre deux lettres, mais met une espace pour un grand', () => {
    const result = read(page('BT /F1 10 Tf 72 700 Td [(Bon) -15 (jour) -300 (Camille) 20 (!)] TJ ET'));
    expect(result.text).toBe('Bonjour Camille!');
  });

  it('recolle deux morceaux qui se touchent et sépare ceux qu’un vide écarte (largeurs d’Helvetica)', () => {
    // « Réser » fait 26,67 points en Helvetica 10 ; « Prix » en fait 17,22 (une espace : 2,78).
    const content =
      'BT /F1 10 Tf 1 0 0 1 100 700 Tm (R\\351ser) Tj ET BT /F1 10 Tf 1 0 0 1 126.67 700 Tm (vation) Tj ET ' +
      'BT /F1 10 Tf 1 0 0 1 100 680 Tm (Prix) Tj ET BT /F1 10 Tf 1 0 0 1 120 680 Tm (total) Tj ET';
    expect(read(page(content)).text).toBe('Réservation\nPrix total');
  });

  it('garde sur une ligne les colonnes d’un tableau', () => {
    const content = 'BT /F1 10 Tf 1 0 0 1 72 700 Tm (Adresse) Tj 1 0 0 1 250 700 Tm (12 rue de l\\222Exemple, 75011 Paris) Tj 1 0 0 1 72 680 Tm (Prix total) Tj 1 0 0 1 250 680 Tm (286,40 \\200) Tj ET';
    expect(read(page(content)).text).toBe('Adresse 12 rue de l’Exemple, 75011 Paris\nPrix total 286,40 €');
  });

  it('suit un texte tourné (billet imprimé en travers)', () => {
    // Ligne écrite de bas en haut : la « ligne suivante » est décalée vers la droite.
    const content = 'BT /F1 10 Tf 0 1 -1 0 100 100 Tm (Paris) Tj 0 1 -1 0 100 140 Tm (Lyon) Tj 0 1 -1 0 120 100 Tm (12 mars) Tj ET';
    expect(read(page(content)).text).toBe('Paris Lyon\n12 mars');
  });

  it('tient compte de l’agrandissement de la page (cm) pour mesurer les vides', () => {
    const content = 'q 0.1 0 0 0.1 0 0 cm BT /F1 100 Tf 1 0 0 1 720 7000 Tm (Prix) Tj 1 0 0 1 920 7000 Tm (total) Tj ET Q';
    expect(read(page(content)).text).toBe('Prix total');
  });
});

describe('extractPdfText : polices', () => {
  it('suit la table « ToUnicode » d’une police à deux octets (PDF de Chrome)', () => {
    const cmap =
      '/CIDInit /ProcSet findresource begin 12 dict begin begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange ' +
      '2 beginbfchar <0001> <0048> <0002> <00F4> endbfchar 1 beginbfrange <0003> <0005> <0074> endbfrange ' +
      '1 beginbfrange <0006> <0007> [<0065> <006C>] endbfrange 1 beginbfchar <0008> <FB01> endbfchar endcmap end end';
    const fonts = '/F1 5 0 R';
    const more = {
      5: '<< /Type /Font /Subtype /Type0 /BaseFont /AAAAAA+Essai /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 7 0 R >>',
      6: '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /AAAAAA+Essai /DW 500 /W [1 [722 556] 3 5 300] >>',
      7: stream(cmap),
    };
    // H ô t e l, puis la ligature « fi » ; codes 3 à 5 = t, u, v.
    const result = read(page('BT /F1 10 Tf 72 700 Td <00010002000300060007> Tj 0 -14 Td <00080003> Tj ET', fonts, more));
    expect(result.text).toBe('Hôtel\nfit');
  });

  it('applique les « Differences » d’un encodage (noms de glyphes)', () => {
    const fonts = '/F1 << /Type /Font /Subtype /Type1 /BaseFont /ABCDEF+Essai /FirstChar 1 /LastChar 6 /Widths [500 500 500 500 500 500] /Encoding << /Type /Encoding /Differences [1 /eacute /Euro /uni00E7 /f_i 5 /g17 /space] >> >>';
    const result = read(page('BT /F1 10 Tf 72 700 Td (\\001t\\001 20 \\002 gar\\003on \\004n) Tj ET', fonts));
    expect(result.text).toBe('été 20 € garçon fin');
  });

  it('lit un PDF fait sur Mac sans table de lettres (encodage MacRoman)', () => {
    const fonts = '/F1 << /Type /Font /Subtype /TrueType /BaseFont /Helvetica /Encoding /MacRomanEncoding >>';
    // 0x8E = é, 0xDB = €, 0xD5 = ’ en MacRoman.
    expect(read(page('BT /F1 10 Tf 72 700 Td (Arriv\\216e l\\325apr\\217s-midi : 40 \\333) Tj ET', fonts)).text).toBe('Arrivée l’après-midi : 40 €');
  });

  it('un signe sans lettre connue vaut une espace, jamais une lettre inventée', () => {
    const fonts = '/F1 << /Type /Font /Subtype /Type1 /BaseFont /ABCDEF+Essai /FirstChar 1 /LastChar 1 /Widths [0] /Encoding << /Differences [1 /g42] >> >>';
    expect(read(page('BT /F1 10 Tf 72 700 Td (Paris) Tj (\\001) Tj (Lyon) Tj ET', fonts)).text).toBe('Paris Lyon');
  });

  it('préfère le « texte réel » annoncé par le document (ActualText)', () => {
    const content = 'BT /F1 10 Tf 72 700 Td (Con) Tj /Span << /ActualText (fi) >> BDC (\\001) Tj EMC (rmation) Tj /Span << /ActualText <FEFF00E9> >> BDC (e) Tj (x) Tj EMC ET';
    const fonts = '/F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /FirstChar 1 /LastChar 255 /Encoding /WinAnsiEncoding >>';
    expect(read(page(content, fonts)).text).toBe('Confirmationé');
  });
});

describe('extractPdfText : structure du fichier', () => {
  it('décompresse le contenu (FlateDecode) et suit une longueur donnée par renvoi', () => {
    const content = 'BT /F1 12 Tf 72 720 Td (Texte compress\\351) Tj ET';
    const packed = binary(new Uint8Array(deflateSync(Buffer.from(content, 'latin1'))));
    const data = pdf({
      1: '<< /Type /Catalog /Pages 2 0 R >>',
      2: `<< /Type /Pages /Kids [3 0 R] /Count 1 /Resources << /Font << ${HELVETICA} >> >> >>`,
      3: '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>',
      4: `<< /Length 5 0 R /Filter /FlateDecode >>\nstream\n${packed}\nendstream`,
      5: String(packed.length),
    });
    expect(read(data)).toEqual({ text: 'Texte compressé', pages: 1, failure: null });
  });

  it('retrouve les objets rangés dans un flux compressé (PDF 1.5 et plus)', () => {
    const inner = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /Resources << /Font << ${HELVETICA} >> >> /Contents 4 0 R >>`,
    ];
    let offset = 0;
    const head = inner.map((body, index) => {
      const entry = `${index + 1} ${offset}`;
      offset += body.length + 1;
      return entry;
    });
    const first = head.join(' ').length + 1;
    const body = `${head.join(' ')}\n${inner.join('\n')}\n`;
    const packed = binary(new Uint8Array(deflateSync(Buffer.from(body, 'latin1'))));
    const data = bytes(
      `%PDF-1.5\n4 0 obj\n${stream('BT /F1 12 Tf 72 720 Td (Objets rang\\351s) Tj ET')}\nendobj\n` +
        `9 0 obj\n<< /Type /ObjStm /N 3 /First ${first} /Length ${packed.length} /Filter /FlateDecode >>\nstream\n${packed}\nendstream\nendobj\n%%EOF\n`,
    );
    expect(read(data)).toEqual({ text: 'Objets rangés', pages: 1, failure: null });
  });

  it('lit le texte d’un bloc réutilisé (Form XObject), à sa place', () => {
    const more = { 5: stream('BT /F1 10 Tf 0 0 Td (dans le bloc) Tj ET', `/Type /XObject /Subtype /Form /BBox [0 0 200 50] /Matrix [1 0 0 1 72 600] /Resources << /Font << ${HELVETICA} >> >>`) };
    const result = read(page('BT /F1 10 Tf 72 700 Td (avant) Tj ET /Fm1 Do BT /F1 10 Tf 72 500 Td (apr\\350s) Tj ET', HELVETICA, more, '/XObject << /Fm1 5 0 R >>'));
    expect(result.text).toBe('avant\ndans le bloc\naprès');
  });

  it('saute une image écrite dans le contenu', () => {
    const content = 'BT /F1 10 Tf 72 700 Td (avant) Tj ET BI /W 2 /H 2 /BPC 8 /CS /G ID \x01(Tj\x02\x03 EI BT /F1 10 Tf 72 680 Td (apr\\350s) Tj ET';
    expect(read(page(content)).text).toBe('avant\naprès');
  });

  it('garde la dernière version d’un objet (fichier complété après coup)', () => {
    const data = pdf({
      1: '<< /Type /Catalog /Pages 2 0 R >>',
      2: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      3: `<< /Type /Page /Parent 2 0 R /Resources << /Font << ${HELVETICA} >> >> /Contents 4 0 R >>`,
      4: stream('BT /F1 12 Tf 72 720 Td (ancienne version) Tj ET'),
    });
    const update = bytes(`4 0 obj\n${stream('BT /F1 12 Tf 72 720 Td (nouvelle version) Tj ET')}\nendobj\n`);
    const whole = new Uint8Array(data.length + update.length);
    whole.set(data);
    whole.set(update, data.length);
    expect(read(whole).text).toBe('nouvelle version');
  });

  it('lit plusieurs pages dans l’ordre, 30 au plus', () => {
    const objects: Record<number, string> = { 1: '<< /Type /Catalog /Pages 2 0 R >>' };
    const kids: string[] = [];
    for (let index = 0; index < 35; index += 1) {
      const id = 10 + index * 2;
      kids.push(`${id} 0 R`);
      objects[id] = `<< /Type /Page /Parent 2 0 R /Contents ${id + 1} 0 R >>`;
      objects[id + 1] = stream(`BT /F1 12 Tf 72 720 Td (page ${index + 1}) Tj ET`);
    }
    objects[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count 35 /Resources << /Font << ${HELVETICA} >> >> >>`;
    const result = read(pdf(objects));
    expect(result.pages).toBe(30);
    expect(result.text.split('\n').slice(0, 3)).toEqual(['page 1', 'page 2', 'page 3']);
    expect(result.text).toContain('page 30');
    expect(result.text).not.toContain('page 31');
  });
});

describe('extractPdfText : ce qui ne peut pas être lu', () => {
  it('dit qu’un PDF est protégé par un mot de passe', () => {
    const data = pdf({ 1: '<< /Type /Catalog /Pages 2 0 R >>', 9: '<< /Filter /Standard /V 1 /R 2 >>' }, '<< /Root 1 0 R /Encrypt 9 0 R >>');
    expect(read(data)).toEqual({ text: '', pages: 0, failure: 'protected' });
  });

  it('dit qu’un scan (une image, pas de texte) n’a rien à lire', () => {
    const more = { 5: stream('\x00\x01\x02\x03', '/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceGray /BitsPerComponent 8') };
    const result = read(page('q 595 0 0 842 0 0 cm /Im1 Do Q', HELVETICA, more, '/XObject << /Im1 5 0 R >>'));
    expect(result).toEqual({ text: '', pages: 1, failure: 'no-text' });
  });

  it('ne lève jamais d’erreur : fichier coupé, compression abîmée, boucles', () => {
    const whole = page('BT /F1 12 Tf 72 720 Td (Bonjour Camille) Tj ET');
    for (let cut = 0; cut < whole.length; cut += 7) expect(() => read(whole.subarray(0, cut))).not.toThrow();
    const broken = pdf({
      1: '<< /Type /Catalog /Pages 2 0 R >>',
      2: '<< /Type /Pages /Kids [3 0 R 2 0 R] /Count 1 >>',
      3: `<< /Type /Page /Parent 2 0 R /Resources << /Font << ${HELVETICA} /F2 3 0 R >> /XObject << /X 3 0 R >> >> /Contents 4 0 R >>`,
      4: '<< /Length 12 /Filter /FlateDecode >>\nstream\npas compressé\nendstream',
    });
    expect(read(broken).failure).toBe('no-text');
    const throwing = extractPdfText(broken, () => {
      throw new Error('décompression impossible');
    });
    expect(throwing.failure).toBe('no-text');
  });
});

describe('tidyPdfText', () => {
  it('remet au propre espaces, ligatures et signes invisibles', () => {
    expect(tidyPdfText('  Con\uFB01rmation\u00A0:\u200B  4127  \n\n\n\uE001 O\uFB03ce\t7 \n')).toBe('Confirmation : 4127\n\nOffice 7');
  });
});

describe('extractPdfText : PDF fabriqués par de vrais outils (données inventées)', () => {
  const fixture = (name: string) => new Uint8Array(readFileSync(join(__dirname, '__fixtures__', name)));

  it.each(['reservation-chromium.pdf', 'reservation-libreoffice.pdf', 'reservation-cairo.pdf'])('%s', (name) => {
    const result = read(fixture(name));
    expect(result.failure).toBeNull();
    expect(result.pages).toBe(1);
    expect(result.text).toContain('Votre réservation est confirmée');
    expect(result.text).toContain('samedi 10 juillet 2027');
    expect(result.text).toContain('12 rue de l’Exemple, 75011 Paris,');
    expect(result.text).toContain('4127.889.305');
    expect(result.text).toContain('286,40 €');
    expect(result.text).toContain('Œuvre d’art, café « spécial », naïve façade, office affiné');

    // Et le lecteur de réservations y retrouve l'essentiel.
    expect(parseBooking(result.text, '2026-12-22')).toMatchObject({
      kind: 'lodging',
      provider: 'Booking.com',
      startDate: '2027-07-10',
      endDate: '2027-07-12',
      startTime: '15:00',
      endTime: '11:00',
      amountMinor: 28640,
      currency: 'EUR',
      address: '12 rue de l’Exemple, 75011 Paris, France',
      reference: '4127.889.305',
    });
  });
});
