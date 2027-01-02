/**
 * Une photo ou une vidéo qui quitte l'app perd sa position cachée, même une très longue vidéo ; en cas de doute, rien ne part.
 */
import { File } from 'expo-file-system';

import { eraseLocationInCopy } from './locationFreeCopy';

const mockDisk = new Map<string, Uint8Array>();
const mockState = { failWrite: false, longestRead: 0, opened: 0, closed: 0, wholeReads: 0 };

jest.mock('expo-file-system', () => {
  class Handle {
    offset = 0;
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
      mockState.opened += 1;
    }
    private get content(): Uint8Array {
      return mockDisk.get(this.uri)!;
    }
    get size() {
      return this.content.length;
    }
    async readBytes(length: number) {
      mockState.longestRead = Math.max(mockState.longestRead, length);
      const part = this.content.slice(this.offset, this.offset + length);
      this.offset += part.length;
      return part;
    }
    async writeBytes(part: Uint8Array) {
      if (mockState.failWrite) throw new Error('disque plein');
      this.content.set(part, this.offset);
      this.offset += part.length;
    }
    close() {
      mockState.closed += 1;
    }
  }
  return {
    FileMode: { ReadWrite: 'rw', ReadOnly: 'r' },
    File: class {
      uri: string;
      constructor(uri: string) {
        this.uri = uri;
      }
      get exists() {
        return mockDisk.has(this.uri);
      }
      get size() {
        return mockDisk.get(this.uri)?.length ?? 0;
      }
      async bytes() {
        mockState.wholeReads += 1;
        const found = mockDisk.get(this.uri);
        if (!found) throw new Error('absent');
        return new Uint8Array(found);
      }
      async write(content: Uint8Array) {
        if (mockState.failWrite) throw new Error('disque plein');
        mockDisk.set(this.uri, content);
      }
      delete() {
        mockDisk.delete(this.uri);
      }
      open() {
        return new Handle(this.uri);
      }
    },
  };
});

const COPY = 'file:///cache/copie';
const PLACE = '+45.7678+004.8366+170.000/';
const LONG = 51 * 1024 * 1024;

/** Un bloc de vidéo : taille sur 4 octets, genre, contenu. */
function block(kind: string, content: Uint8Array | string): Uint8Array {
  const body = typeof content === 'string' ? new Uint8Array(Buffer.from(content, 'latin1')) : content;
  const out = new Uint8Array(8 + body.length);
  new DataView(out.buffer).setUint32(0, out.length);
  out.set(Buffer.from(kind, 'latin1'), 4);
  out.set(body, 8);
  return out;
}

function put(...parts: Uint8Array[]): File {
  mockDisk.set(COPY, new Uint8Array(Buffer.concat(parts)));
  return new File(COPY);
}

const disk = () => Buffer.from(mockDisk.get(COPY)!);

beforeEach(() => {
  mockDisk.clear();
  Object.assign(mockState, { failWrite: false, longestRead: 0, opened: 0, closed: 0, wholeReads: 0 });
});

describe('copie sans position', () => {
  it('photo : la position disparaît, la longueur ne change pas', async () => {
    const copy = put(new Uint8Array(Buffer.from('\xff\xd8 exif:GPSLatitude="45,46.07N" fin', 'latin1')));
    const before = disk().length;
    await eraseLocationInCopy(copy);
    expect(disk().toString('latin1')).toBe('\xff\xd8 exif:GPSLatitude="00,00.00N" fin');
    expect(disk()).toHaveLength(before);
  });

  it('courte vidéo : même chose', async () => {
    const copy = put(block('ftyp', 'qt  '), block('moov', PLACE), block('mdat', 'images'));
    await eraseLocationInCopy(copy);
    expect(disk().toString('latin1')).not.toMatch(/45\.7678|4\.8366/);
  });

  it('longue vidéo : position effacée avant ET après les images, sans jamais charger tout le fichier', async () => {
    const images = new Uint8Array(LONG).fill(7);
    const head = [block('ftyp', 'qt  '), block('free', PLACE)];
    const copy = put(...head, block('mdat', images), block('moov', PLACE));
    const firstImage = head[0].length + head[1].length + 8;
    const before = disk().length;
    await eraseLocationInCopy(copy);
    const after = disk();
    expect(after).toHaveLength(before);
    expect(after.subarray(0, 200).toString('latin1')).not.toContain('45.7678');
    expect(after.subarray(-60).toString('latin1')).toContain('+00.0000+000.0000');
    expect(after.subarray(firstImage, firstImage + LONG).every((value) => value === 7)).toBe(true);
    expect(mockState.wholeReads).toBe(0);
    expect(mockState.longestRead).toBeLessThan(1000);
    expect(mockState.closed).toBe(mockState.opened);
  });

  it('très grande photo (HEIC de 51 Mo) : traitée comme une photo', async () => {
    const copy = put(block('ftyp', 'heic'), block('mdat', new Uint8Array(LONG)), new Uint8Array(Buffer.from('exif:GPSLatitude="45,46.07N"', 'latin1')));
    await eraseLocationInCopy(copy);
    expect(disk().subarray(-30).toString('latin1')).toContain('00,00.00N');
  });

  it.each([
    ['photo', () => put(new Uint8Array(Buffer.from('\xff\xd8', 'latin1')))],
    ['longue vidéo', () => put(block('ftyp', 'qt  '), block('mdat', new Uint8Array(LONG)), block('moov', PLACE))],
  ])('%s, écriture impossible : erreur, et la copie est supprimée', async (_name, make) => {
    const copy = make();
    mockState.failWrite = true;
    await expect(eraseLocationInCopy(copy)).rejects.toThrow('disque plein');
    expect(mockDisk.has(COPY)).toBe(false);
    expect(mockState.closed).toBe(mockState.opened);
  });

  it('longue vidéo abîmée, sans fin lisible : rien ne part', async () => {
    const broken = block('moov', new Uint8Array(LONG));
    new DataView(broken.buffer).setUint32(0, 3); // taille impossible
    await expect(eraseLocationInCopy(put(block('ftyp', 'qt  '), broken))).rejects.toThrow('trop lourde');
    expect(mockDisk.has(COPY)).toBe(false);
  });
});
