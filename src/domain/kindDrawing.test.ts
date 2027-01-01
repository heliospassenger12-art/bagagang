import { KIND_ART } from '@/data/kindArt';

import { drawingIndex, drawingKey } from './kindDrawing';
import { DEFAULT_DURATION_BY_KIND, type PlaceKind } from './places';

const place = (kind: PlaceKind, extra: { id?: string; topKind?: Parameters<typeof drawingKey>[0]['topKind'] } = {}) => ({ id: 'osm:node/1', kind, ...extra });

describe('dessin d’un lieu sans photo', () => {
  it('suit le genre du lieu', () => {
    expect(drawingKey(place('escapeGame'))).toBe('escapeGame');
    expect(drawingKey(place('viewpoint', { topKind: 'castle' }))).toBe('monument');
  });

  it('garde l’icône quand aucun dessin ne dirait juste', () => {
    expect(drawingKey(place('viewpoint', { topKind: 'volcano' }))).toBeNull();
    // Une carte « aurores boréales » n'a rien d'un belvédère en ville.
    expect(drawingKey(place('viewpoint', { id: 'idea-aurora' }))).toBeNull();
    expect(drawingKey(place('experience', { id: 'idea-iceFishing' }))).toBe('iceFishing');
  });

  it('donne toujours le même dessin au même lieu, et se sert de tous', () => {
    expect(drawingIndex('osm:node/42', 3)).toBe(drawingIndex('osm:node/42', 3));
    expect(new Set(Array.from({ length: 30 }, (_, index) => drawingIndex(`osm:node/${index}`, 3))).size).toBe(3);
  });

  it('couvre tous les genres d’activité (commerces : leur icône ; boutique ou activité de station : le dessin de son métier)', () => {
    const missing = Object.keys(DEFAULT_DURATION_BY_KIND).filter((kind) => !KIND_ART[kind]);
    expect(missing.sort()).toEqual(['adaptedToilets', 'bakery', 'grocery', 'lake', 'localShop', 'medicalShop', 'petShop', 'pharmacy', 'resortFun', 'supermarket', 'vet']);
    // Un lac prend le dessin des marcheurs au bord du lac.
    expect(drawingKey(place('lake'))).toBe('guidedHike');
    expect(KIND_ART.iceFishing).toHaveLength(1);
  });
});
