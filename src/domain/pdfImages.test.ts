import { Inflate } from 'pako';

import { extractPdfImages } from './pdfText';

/** PDF d'essai fabriqué pour ce test : une ligne de texte et un QR code inventé, rangé comme une image. */
const PDF = 'JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0JpdHNQZXJDb21wb25lbnQgOCAvQ29sb3JTcGFjZSAvRGV2aWNlUkdCIC9GaWx0ZXIgWyAvQVNDSUk4NURlY29kZSAvRmxhdGVEZWNvZGUgXSAvSGVpZ2h0IDIxIC9MZW5ndGggMTcwIC9TdWJ0eXBlIC9JbWFnZSAKICAvVHlwZSAvWE9iamVjdCAvV2lkdGggMjEKPj4Kc3RyZWFtCkdhdD0lOElFNnUja1MoZ1tZS0RXQTdNUW5kVj5MSjNiKW9LblRpN1gjNj5YPCdeRmAuX0NoM14jaGVHam1nI0Q+TTY+XyY/MGc9JFI+YFEiZi07V0U8TzhdZWdoQkE7bUE/dU9GPm5uTUE/NDRIclZddDtAJ2QvODcvTiQlKyQ7aExnUldYQGQ3WGIlWTBAJFNyTjdyJTpTL3EpOGdgNjNrbShVRUcsPn4+ZW5kc3RyZWFtCmVuZG9iago0IDAgb2JqCjw8Ci9Db250ZW50cyA4IDAgUiAvTWVkaWFCb3ggWyAwIDAgNTk1LjI3NTYgODQxLjg4OTggXSAvUGFyZW50IDcgMCBSIC9SZXNvdXJjZXMgPDwKL0ZvbnQgMSAwIFIgL1Byb2NTZXQgWyAvUERGIC9UZXh0IC9JbWFnZUIgL0ltYWdlQyAvSW1hZ2VJIF0gL1hPYmplY3QgPDwKL0Zvcm1Yb2IuZjJmZjNiZTk2NjVkNmEwOTdlNWJmN2Y4ZWY2MWI1ZmMgMyAwIFIKPj4KPj4gL1JvdGF0ZSAwIC9UcmFucyA8PAoKPj4gCiAgL1R5cGUgL1BhZ2UKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL1BhZ2VNb2RlIC9Vc2VOb25lIC9QYWdlcyA3IDAgUiAvVHlwZSAvQ2F0YWxvZwo+PgplbmRvYmoKNiAwIG9iago8PAovQXV0aG9yIChhbm9ueW1vdXMpIC9DcmVhdGlvbkRhdGUgKEQ6MjAyNjEyMjMwNzIxNDIrMDAnMDAnKSAvQ3JlYXRvciAoYW5vbnltb3VzKSAvS2V5d29yZHMgKCkgL01vZERhdGUgKEQ6MjAyNjEyMjMwNzIxNDIrMDAnMDAnKSAvUHJvZHVjZXIgKFJlcG9ydExhYiBQREYgTGlicmFyeSAtIFwob3BlbnNvdXJjZVwpKSAKICAvU3ViamVjdCAodW5zcGVjaWZpZWQpIC9UaXRsZSAodW50aXRsZWQpIC9UcmFwcGVkIC9GYWxzZQo+PgplbmRvYmoKNyAwIG9iago8PAovQ291bnQgMSAvS2lkcyBbIDQgMCBSIF0gL1R5cGUgL1BhZ2VzCj4+CmVuZG9iago4IDAgb2JqCjw8Ci9GaWx0ZXIgWyAvQVNDSUk4NURlY29kZSAvRmxhdGVEZWNvZGUgXSAvTGVuZ3RoIDE5NAo+PgpzdHJlYW0KR2FwQEZfJFwlNShrXzoqTUIjWENbPDY/QmRHWTpdKEw3UFhmQnJUSFo4cF1mSipeLDkkJiVlOjV0N2lXMlpvLmcsYy0rQG4ta1RNO1lVViwwNE0tYTtsQVRVS0hJR0BdPXQxJT4wb0NgKk9gSGlkbVZOOjpmUSE4U0VgITAiK0lSIT86I1AqQSZPPD9BIV11UlBpRlVVYTA5J3VdRlU2MENLYXJjYmBONHVwY3JYcTBca1NDTVE7OiYhOzc2XE5Xfj5lbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA5CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMDkyIDAwMDAwIG4gCjAwMDAwMDAxOTkgMDAwMDAgbiAKMDAwMDAwMDU1NyAwMDAwMCBuIAowMDAwMDAwODIzIDAwMDAwIG4gCjAwMDAwMDA4OTEgMDAwMDAgbiAKMDAwMDAwMTE1MiAwMDAwMCBuIAowMDAwMDAxMjExIDAwMDAwIG4gCnRyYWlsZXIKPDwKL0lEIApbPDMyYmVhNzcwY2UzMTAyYzRkZjc2Y2E4YWJiYzIwZGRiPjwzMmJlYTc3MGNlMzEwMmM0ZGY3NmNhOGFiYmMyMGRkYj5dCiUgUmVwb3J0TGFiIGdlbmVyYXRlZCBQREYgZG9jdW1lbnQgLS0gZGlnZXN0IChvcGVuc291cmNlKQoKL0luZm8gNiAwIFIKL1Jvb3QgNSAwIFIKL1NpemUgOQo+PgpzdGFydHhyZWYKMTQ5NQolJUVPRgo=';

function inflate(data: Uint8Array): Uint8Array {
  const chunks: number[] = [];
  const inflator = new Inflate();
  inflator.onData = (chunk) => chunks.push(...chunk);
  inflator.push(data, true);
  return Uint8Array.from(chunks);
}

describe('images rangées dans un PDF (pour y lire un code-barres)', () => {
  const bytes = Uint8Array.from(Buffer.from(PDF, 'base64'));

  it('sort l’image du code en niveaux de gris, cases noires et blanches', () => {
    const images = extractPdfImages(bytes, (data) => inflate(data));
    expect(images).toHaveLength(1);
    const [image] = images;
    expect([image!.kind, image!.width, image!.height]).toEqual(['gray', 21, 21]);
    const at = (x: number, y: number) => image!.data[y * 21 + x];
    // Repère d'angle d'un QR code : bord noir, anneau blanc, cœur noir.
    expect([at(0, 0), at(6, 0), at(1, 1), at(3, 3), at(7, 7)]).toEqual([0, 0, 255, 0, 255]);
    expect(new Set(image!.data)).toEqual(new Set([0, 255]));
  });

  it('ne lève jamais d’erreur : rien pour un fichier qui n’est pas un PDF ou qui est abîmé', () => {
    expect(extractPdfImages(new Uint8Array([1, 2, 3]), (data) => inflate(data))).toEqual([]);
    expect(extractPdfImages(bytes.subarray(0, 400), (data) => inflate(data))).toEqual([]);
    expect(extractPdfImages(bytes, () => { throw new Error('x'); })).toEqual([]);
  });
});
