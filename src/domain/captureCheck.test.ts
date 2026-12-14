import { looksBlankCapture, preferSecondCapture } from './captureCheck';

/** Carte A6 à 300 points par pouce : 1748 × 1240 pixels. */
const CARD_PIXELS = 1748 * 1240;

describe('looksBlankCapture', () => {
  it('repère un JPEG tout blanc (quelques dizaines de kilo-octets pour une carte entière)', () => {
    expect(looksBlankCapture(34_000, CARD_PIXELS, 'jpg')).toBe(true);
    expect(looksBlankCapture(59_000, CARD_PIXELS, 'jpg')).toBe(true);
  });

  it('accepte une carte avec une photo ou du texte', () => {
    expect(looksBlankCapture(420_000, CARD_PIXELS, 'jpg')).toBe(false);
    expect(looksBlankCapture(90_000, CARD_PIXELS, 'jpg')).toBe(false);
  });

  it('utilise un seuil bien plus bas pour un PNG', () => {
    expect(looksBlankCapture(6_000, CARD_PIXELS, 'png')).toBe(true);
    expect(looksBlankCapture(34_000, CARD_PIXELS, 'png')).toBe(false);
  });

  it('considère un fichier vide ou illisible comme une image vide', () => {
    expect(looksBlankCapture(0, CARD_PIXELS, 'jpg')).toBe(true);
    expect(looksBlankCapture(Number.NaN, CARD_PIXELS, 'jpg')).toBe(true);
  });

  it('ne conclut rien quand la taille attendue est inconnue', () => {
    expect(looksBlankCapture(10, 0, 'jpg')).toBe(false);
    expect(looksBlankCapture(10, Number.NaN, 'png')).toBe(false);
  });
});

describe('preferSecondCapture', () => {
  it('garde la seconde capture quand la première était vide', () => {
    expect(preferSecondCapture(34_000, 300_000)).toBe(true);
    expect(preferSecondCapture(0, 50_000)).toBe(true);
  });

  it('garde la première quand les deux se valent (carte réellement dépouillée)', () => {
    expect(preferSecondCapture(60_000, 62_000)).toBe(false);
    expect(preferSecondCapture(60_000, 60_000)).toBe(false);
  });

  it('garde la première quand la seconde a échoué', () => {
    expect(preferSecondCapture(60_000, 0)).toBe(false);
    expect(preferSecondCapture(60_000, Number.NaN)).toBe(false);
  });
});
