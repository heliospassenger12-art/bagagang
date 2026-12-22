import { base64ToBytes, bytesToBase64, utf8Decode, utf8Encode } from './bytes';

const SAMPLES = ['', 'a', 'Zermatt', 'Où allez-vous ? Très loin : Åre, Çeşme, Kraków', '日本語のテキスト', '🧳✈️ émoji 👨‍👩‍👧 fin', '\u0000\u007f\u0080\u07ff\u0800\uffff'];

describe('UTF-8', () => {
  it.each(SAMPLES)('encode comme le reste du monde : %j', (text) => {
    expect(Array.from(utf8Encode(text))).toEqual(Array.from(Buffer.from(text, 'utf8')));
    expect(utf8Decode(utf8Encode(text))).toBe(text);
  });

  it('tient un long texte (plusieurs paquets)', () => {
    const long = 'Dépense partagée 🍕 '.repeat(20000);
    expect(utf8Decode(utf8Encode(long))).toBe(long);
  });

  it('ne plante pas sur des octets abîmés ou une moitié d’émoji', () => {
    expect(utf8Decode(new Uint8Array([0x41, 0xff, 0x42, 0xe2, 0x82]))).toBe('A\ufffdB\ufffd\ufffd');
    expect(utf8Decode(utf8Encode('a\ud83db'))).toBe('a\ufffdb');
  });
});

describe('base64', () => {
  it.each([0, 1, 2, 3, 4, 5, 255, 256, 10000])('aller-retour de %i octets', (size) => {
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i += 1) bytes[i] = (i * 31 + 7) % 256;
    const text = bytesToBase64(bytes);
    expect(text).toBe(Buffer.from(bytes).toString('base64'));
    expect(Array.from(base64ToBytes(text) ?? [])).toEqual(Array.from(bytes));
  });

  it('refuse ce qui n’est pas du base64', () => {
    expect(base64ToBytes('{"state":1}')).toBeNull();
    expect(base64ToBytes('abcde')).toBeNull();
  });
});
