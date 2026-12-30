/** Page de billet en grand : nette, jamais trop lourde, et le doigt garde ce qu'il montrait. */
import { clampZoom, drawingScale, MAX_ZOOM, scrollAfterZoom, TAP_ZOOM } from './pageZoom';

const A4 = { width: 595, height: 842 };

describe('page de billet en grand', () => {
  it('nette une fois agrandie d’un toucher, sur un écran de téléphone', () => {
    const scale = drawingScale(A4, 390, 3);
    expect(A4.width * scale).toBeGreaterThan(390 * TAP_ZOOM * 2);
    expect(A4.width * scale * (A4.height * scale)).toBeLessThanOrEqual(9_000_001);
  });

  it('un petit billet n’est pas dessiné plus lourd qu’il ne faut', () => {
    const scale = drawingScale({ width: 210, height: 100 }, 390, 2);
    expect(210 * scale).toBeCloseTo(390 * 2 * TAP_ZOOM);
  });

  it('une affiche immense reste sous la limite de mémoire', () => {
    const scale = drawingScale({ width: 3370, height: 4768 }, 1200, 2);
    expect(3370 * scale * (4768 * scale)).toBeLessThanOrEqual(9_000_001);
  });

  it('ce qui est sous le doigt y reste', () => {
    // Le point à 100 + 50 du bord, une fois deux fois plus grand, est à 300 : il faut défiler de 250.
    expect(scrollAfterZoom(100, 50, 1, 2)).toBe(250);
    expect(scrollAfterZoom(250, 50, 2, 1)).toBe(100);
    expect(scrollAfterZoom(0, 200, 2, 1)).toBe(0);
  });

  it('ni plus petit que l’écran, ni sans fin', () => {
    expect(clampZoom(0.4)).toBe(1);
    expect(clampZoom(40)).toBe(MAX_ZOOM);
  });
});
