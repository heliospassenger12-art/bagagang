import {
  circlePath,
  fiberPath,
  filmHolesPath,
  patternLayers,
  perforatedPath,
  postmarkWavesPath,
  roundRectPath,
  starPath,
} from './postcardShapes';
import { POSTCARD_PATTERN_IDS } from './postcards';

/** Un chemin SVG correct : commence par « M », ne contient ni NaN ni Infinity ni « undefined ». */
function expectPath(d: string) {
  expect(d.startsWith('M')).toBe(true);
  expect(d).not.toMatch(/NaN|Infinity|undefined/);
}

describe('formes de base', () => {
  it('dessine un cercle fermé', () => {
    const d = circlePath(10, 10, 5);
    expectPath(d);
    expect(d).toBe('M 5 10 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0 Z');
  });

  it('dessine un rectangle, arrondi ou non', () => {
    expect(roundRectPath(0, 0, 10, 4, 0)).toBe('M 0 0 h 10 v 4 h -10 Z');
    const rounded = roundRectPath(0, 0, 10, 4, 1);
    expectPath(rounded);
    expect(rounded).toContain('a 1 1 0 0 1');
  });

  it('limite le rayon à la moitié du plus petit côté', () => {
    // Rayon demandé de 50 dans un rectangle de 10 × 4 : il est ramené à 2.
    expect(roundRectPath(0, 0, 10, 4, 50)).toContain('a 2 2 0 0 1');
  });

  it('dessine une étoile avec le bon nombre de pointes', () => {
    const five = starPath(0, 0, 10, 4);
    const four = starPath(0, 0, 10, 4, 4);
    expectPath(five);
    expect(five.match(/L /g)).toHaveLength(9);
    expect(four.match(/L /g)).toHaveLength(7);
    // La première pointe est en haut.
    expect(five.startsWith('M 0 -10')).toBe(true);
  });
});

describe('bord dentelé des timbres', () => {
  it('fait le tour complet et se referme', () => {
    const d = perforatedPath(100, 125, 3);
    expectPath(d);
    expect(d.endsWith('Z')).toBe(true);
    expect(d).toContain('H 100');
    expect(d).toContain('V 125');
    expect(d).toContain('H 0');
  });

  it('pose autant de dents en haut qu en bas, à gauche qu à droite', () => {
    const d = perforatedPath(100, 125, 3);
    const count = (pattern: RegExp) => (d.match(pattern) ?? []).length;
    expect(count(/0 0 0 6 0/g)).toBe(count(/0 0 0 -6 0/g));
    expect(count(/0 0 0 0 6/g)).toBe(count(/0 0 0 0 -6/g));
    expect(count(/0 0 0 6 0/g)).toBeGreaterThanOrEqual(2);
  });

  it('reste correct pour une taille minuscule ou nulle', () => {
    expect(perforatedPath(0, 10, 3)).toBe('');
    expect(perforatedPath(10, -1, 3)).toBe('');
    expectPath(perforatedPath(4, 4, 30));
  });
});

describe('motifs de fond', () => {
  it.each(POSTCARD_PATTERN_IDS)('le motif %s se dessine en paysage et en portrait', (pattern) => {
    for (const [vw, vh] of [
      [296, 210],
      [210, 296],
    ]) {
      const layers = patternLayers(pattern, vw, vh);
      expect(layers.length).toBeGreaterThan(0);
      for (const layer of layers) {
        expectPath(layer.d);
        expect(['fill', 'stroke']).toContain(layer.mode);
        if (layer.mode === 'stroke') expect(layer.width).toBeGreaterThan(0);
      }
    }
  });

  it('donne toujours le même dessin (hasard à graine fixe)', () => {
    expect(patternLayers('confetti', 296, 210)).toEqual(patternLayers('confetti', 296, 210));
    expect(patternLayers('stars', 296, 210)).toEqual(patternLayers('stars', 296, 210));
  });

  it('regroupe les formes : au plus trois chemins par motif', () => {
    for (const pattern of POSTCARD_PATTERN_IDS) expect(patternLayers(pattern, 296, 210).length).toBeLessThanOrEqual(3);
  });
});

describe('fibres, cachet et pellicule', () => {
  it('les fibres du papier sont reproductibles et changent avec la graine', () => {
    expectPath(fiberPath(296, 210));
    expect(fiberPath(296, 210, 7)).toBe(fiberPath(296, 210, 7));
    expect(fiberPath(296, 210, 7)).not.toBe(fiberPath(296, 210, 3));
  });

  it('le cachet a le nombre de lignes demandé', () => {
    const d = postmarkWavesPath(100, 40, 4);
    expectPath(d);
    expect(d.match(/M 0 /g)).toHaveLength(4);
    expect(postmarkWavesPath(100, 40, 2).match(/M 0 /g)).toHaveLength(2);
  });

  it('les perforations de pellicule tiennent dans la longueur', () => {
    const horizontal = filmHolesPath(200, 10, true);
    const vertical = filmHolesPath(200, 10, false);
    expectPath(horizontal);
    expectPath(vertical);
    // Trou de 5, pas de 10,5 : 19 trous sur 200.
    expect(horizontal.match(/M /g)).toHaveLength(19);
    expect(vertical.match(/M /g)).toHaveLength(19);
    expect(filmHolesPath(1, 10, true).match(/M /g)).toHaveLength(1);
  });
});
