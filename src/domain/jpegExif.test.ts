import { readJpegDates } from './jpegExif';

const u16 = (n: number) => [n & 255, n >> 8];
const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];
const chars = (text: string) => [...text].map((letter) => letter.charCodeAt(0));

/** Un JPEG réduit à son bloc EXIF (petit-boutiste), avec date et décalage horaire. */
function sample(): Uint8Array {
  const date = chars('2027:01:23 18:03:22\0');
  const offset = chars('+01:00\0');
  const data = 26 + 2 + 24 + 4;
  const tiff = [
    ...chars('II'), ...u16(42), ...u32(8),
    ...u16(1), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(26), ...u32(0),
    ...u16(2), ...u16(0x9003), ...u16(2), ...u32(date.length), ...u32(data), ...u16(0x9011), ...u16(2), ...u32(offset.length), ...u32(data + date.length), ...u32(0),
    ...date, ...offset,
  ];
  const length = tiff.length + 8;
  return Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xe1, length >> 8, length & 255, ...chars('Exif\0\0'), ...tiff]);
}

describe('date de prise de vue d’un JPEG', () => {
  it('lit la date et le décalage horaire', () => {
    expect(readJpegDates(sample())).toEqual({ DateTimeOriginal: '2027:01:23 18:03:22', OffsetTimeOriginal: '+01:00' });
  });

  it('ne plante jamais sur un fichier coupé ou d’un autre genre', () => {
    const whole = sample();
    for (let end = 0; end < whole.length; end += 1) expect(() => readJpegDates(whole.slice(0, end))).not.toThrow();
    expect(readJpegDates(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBeNull();
  });
});
