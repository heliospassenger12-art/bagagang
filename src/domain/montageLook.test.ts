import { inflateSync } from 'zlib';

import { POSTCARD_FILTERS } from './postcardFilters';
import { crc32, encodeGrayAlphaPng, grainDataUri, grainPixels, matrixValues, montageFilter, toBase64 } from './montageLook';

describe('filtres du montage', () => {
  it('reprennent les matrices des cartes postales, avec un voile pour les vidéos', () => {
    expect(montageFilter('sepia').matrix).toEqual(POSTCARD_FILTERS.sepia.matrix);
    expect(montageFilter('none').veil).toBeNull();
    expect(montageFilter('vivid').veil).not.toBeNull();
    expect(matrixValues([1, 0.5])).toBe('1 0.5');
  });
});

describe('image de grain', () => {
  it('encode le base64 comme Node', () => {
    for (const text of ['', 'a', 'ab', 'abc', 'Escale !']) {
      const bytes = Uint8Array.from(Buffer.from(text));
      expect(toBase64(bytes)).toBe(Buffer.from(text).toString('base64'));
    }
  });

  it('calcule le CRC des blocs PNG', () => {
    expect(crc32([...'IEND'].map((c) => c.charCodeAt(0)))).toBe(0xae426082);
  });

  it('fabrique un PNG valide et relisible', () => {
    const size = 8;
    const pixels = grainPixels(size, 3);
    const png = Buffer.from(encodeGrayAlphaPng(size, size, pixels));
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(png.readUInt32BE(16)).toBe(size);
    expect(png.readUInt32BE(20)).toBe(size);
    const idatLength = png.readUInt32BE(33);
    expect(png.toString('ascii', 37, 41)).toBe('IDAT');
    const raw = inflateSync(png.subarray(41, 41 + idatLength));
    expect(raw.length).toBe(size * (1 + size * 2));
    expect(raw[2 * size]).toBe(pixels[2 * size - 1]);
    expect(raw[1 + 2 * size]).toBe(0);
    expect(png.toString('ascii', png.length - 8, png.length - 4)).toBe('IEND');
  });

  it('donne toujours la même adresse data:', () => {
    const uri = grainDataUri();
    expect(uri.startsWith('data:image/png;base64,')).toBe(true);
    expect(grainDataUri()).toBe(uri);
    expect(grainPixels(4, 9)).toEqual(grainPixels(4, 9));
  });
});
