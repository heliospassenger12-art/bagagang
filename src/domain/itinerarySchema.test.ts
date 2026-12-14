import { clampToSchemaBox, estimateTextWidth, farSchemaKeys, isFree, midLabelRect, placeSchemaLabels, shortenLabel } from './itinerarySchema';

const box = { width: 300, height: 200, padding: 20 };

describe('plan simplifié : étiquettes', () => {
  it('place l’étiquette à droite quand la place est libre', () => {
    const [label] = placeSchemaLabels([{ x: 50, y: 100 }], [{ width: 80, height: 18 }], box, 12);
    expect(label.side).toBe('right');
    expect(label.x).toBeGreaterThan(62);
  });

  it('passe à gauche près du bord droit', () => {
    const [label] = placeSchemaLabels([{ x: 280, y: 100 }], [{ width: 80, height: 18 }], box, 12);
    expect(label.side).toBe('left');
    expect(label.x + label.width).toBeLessThanOrEqual(280);
  });

  it('évite deux étiquettes superposées', () => {
    const labels = placeSchemaLabels(
      [
        { x: 100, y: 100 },
        { x: 100, y: 112 },
      ],
      [
        { width: 90, height: 18 },
        { width: 90, height: 18 },
      ],
      box,
      12,
    );
    expect(isFree(labels[1], [labels[0]])).toBe(true);
  });

  it('signale une étiquette qui ne trouve pas de place libre (à masquer)', () => {
    const crowd = [0, 1, 2, 3, 4].map((i) => ({ x: 60 + i * 4, y: 60 + i * 3 }));
    const labels = placeSchemaLabels(crowd, crowd.map(() => ({ width: 90, height: 18 })), { width: 160, height: 120, padding: 10 }, 12);
    expect(labels[0].clear).toBe(true);
    expect(labels.some((label) => !label.clear)).toBe(true);
  });

  it('garde toujours les étiquettes dans le cadre', () => {
    const labels = placeSchemaLabels([{ x: 5, y: 5 }], [{ width: 120, height: 18 }], { width: 100, height: 60, padding: 0 }, 10);
    expect(labels[0].x).toBeGreaterThanOrEqual(2);
    expect(labels[0].y).toBeGreaterThanOrEqual(2);
  });

  it('respecte les zones réservées (boussole)', () => {
    const [label] = placeSchemaLabels([{ x: 200, y: 30 }], [{ width: 60, height: 18 }], box, 12, [{ x: 210, y: 0, width: 90, height: 60 }]);
    expect(label.side).not.toBe('right');
  });
});

describe('plan simplifié : textes', () => {
  it('raccourcit au mot', () => {
    expect(shortenLabel('Visite du Colisée', 30)).toBe('Visite du Colisée');
    expect(shortenLabel('Arrivée à l’appartement du Trastevere', 20)).toBe('Arrivée à l’apparte…');
    expect(shortenLabel('Musées du Vatican et chapelle Sixtine', 24)).toBe('Musées du Vatican et…');
    expect(shortenLabel('Supercalifragilistique', 8)).toBe('Superca…');
  });

  it('estime une largeur croissante', () => {
    expect(estimateTextWidth('10:00 Colisée', 11)).toBeGreaterThan(estimateTextWidth('10:00', 11));
    expect(estimateTextWidth('', 11)).toBe(0);
  });

  it('centre une distance au milieu du trait', () => {
    expect(midLabelRect({ x: 0, y: 0 }, { x: 100, y: 50 }, { width: 40, height: 16 })).toEqual({ x: 30, y: 17, width: 40, height: 16 });
  });
});

describe('cadrage du plan simplifié avec un vol', () => {
  const CDG = { latitude: 49.0097, longitude: 2.5479 };
  const FCO = { latitude: 41.8003, longitude: 12.2389 };
  const HOTEL = { latitude: 41.8986, longitude: 12.4768 };
  const COLISEE = { latitude: 41.8902, longitude: 12.4922 };

  it('laisse le départ lointain d’un vol hors du cadre quand la journée se passe sur place', () => {
    const far = farSchemaKeys([
      { key: 'vol-stop', point: CDG, transportEnd: true },
      { key: 'vol-arrival', point: FCO, transportEnd: true },
      { key: 'hotel', point: HOTEL, transportEnd: false },
      { key: 'colisee', point: COLISEE, transportEnd: false },
    ]);
    expect([...far]).toEqual(['vol-stop']);
  });

  it('garde tout quand il n’y a que le vol, ou quand la journée relie vraiment deux villes', () => {
    expect(farSchemaKeys([
      { key: 'vol-stop', point: CDG, transportEnd: true },
      { key: 'vol-arrival', point: FCO, transportEnd: true },
    ]).size).toBe(0);
    expect(farSchemaKeys([
      { key: 'louvre', point: { latitude: 48.8606, longitude: 2.3376 }, transportEnd: false },
      { key: 'vol-stop', point: CDG, transportEnd: true },
      { key: 'vol-arrival', point: FCO, transportEnd: true },
      { key: 'colisee', point: COLISEE, transportEnd: false },
    ]).size).toBe(0);
  });

  it('pose un point hors du dessin sur son bord, du bon côté', () => {
    const box = { width: 300, height: 200, padding: 20 };
    expect(clampToSchemaBox({ x: 150, y: 100 }, box)).toEqual({ x: 150, y: 100 });
    expect(clampToSchemaBox({ x: -1000, y: -1000 }, box)).toEqual({ x: 20, y: 20 });
    expect(clampToSchemaBox({ x: 5000, y: 120 }, box)).toEqual({ x: 280, y: 120 });
  });
});
