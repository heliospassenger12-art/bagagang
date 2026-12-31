/** Deux textes d'une carte ne se touchent jamais, quel que soit le nom de la ville ; l'image finale lit les mêmes calques. */
import { setOrientation } from './postcardEdit';
import { layoutGeometry } from './postcardLayouts';
import { cardSize, createBlankDesign, defaultTextLayer, type PostcardDesign, type PostcardOrientation, type PostcardTextLayer } from './postcards';
import { POSTCARD_TEMPLATE_IDS, buildTemplateDesign, type PostcardTemplateId } from './postcardTemplates';
import { POSTCARD_LINE_HEIGHT, POSTCARD_PLATE_PADDING, spreadTexts } from './postcardTexts';

const SHORT = ['Oyé', 'Faro', 'Rome', 'Perpignan', 'Copenhague', 'Sagres → Faro', 'Lisbonne → Lagos', 'Saint-Rémy-de-Provence', 'Les Saintes-Maries-de-la-Mer'];
const LONG = ['Bora Bora et les îles Sous-le-Vent', 'Saint-Remy-en-Bouzemont-Saint-Genest-et-Isson', 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch'];
const BOTH: PostcardOrientation[] = ['landscape', 'portrait'];

const card = (id: PostcardTemplateId, destination: string, orientation: PostcardOrientation) =>
  buildTemplateDesign(
    id,
    {
      destination,
      dateLabel: 'septembre 2027',
      dayLabel: '12.09.2027',
      name: 'Camille',
      lead: 'Bons baisers de',
      greeting: `Bons baisers de ${destination}`,
      closing: 'Bises,',
      stampValue: 'Lettre verte',
    },
    orientation,
  );
const textsOf = (design: PostcardDesign) => design.front.layers.filter((layer): layer is PostcardTextLayer => layer.kind === 'text');

/** Haut et bas d'un texte d'UNE ligne, en petits côtés de carte. */
function edges(layer: PostcardTextLayer, orientation: PostcardOrientation) {
  const { height, unit } = cardSize(orientation, 1);
  const half = ((POSTCARD_LINE_HEIGHT[layer.font] + 2 * POSTCARD_PLATE_PADDING[layer.plate][1]) * layer.size) / 2;
  return { top: (layer.y * height) / unit - half, bottom: (layer.y * height) / unit + half };
}

describe('textes d’une carte postale', () => {
  it.each(SHORT)('« Sur la route » : « %s » est écrit au-dessus de la date, sous la photo', (destination) => {
    for (const orientation of BOTH) {
      const design = card('roadtrip', destination, orientation);
      const [title, date] = textsOf(design);
      const { height, unit } = cardSize(orientation, 1);
      const photo = layoutGeometry(design.front.layout, orientation).slots[0];
      expect(edges(title, orientation).bottom).toBeLessThan(edges(date, orientation).top);
      expect(edges(title, orientation).top).toBeGreaterThan(((photo.y + photo.h) * height) / unit);
      expect(edges(date, orientation).bottom).toBeLessThan(height / unit);
    }
  });

  it('aucun modèle ne laisse deux textes se toucher, même avec un nom très long', () => {
    for (const id of POSTCARD_TEMPLATE_IDS) {
      for (const orientation of BOTH) {
        for (const destination of [...SHORT, ...LONG]) {
          const { layers } = card(id, destination, orientation).front;
          // Rien à écarter : la liste est rendue telle quelle.
          expect({ id, orientation, destination, moved: spreadTexts(layers, orientation) !== layers }).toMatchObject({ moved: false });
        }
      }
    }
  });

  it('un nom très long prend plusieurs lignes, plus petites : le bloc ne déborde pas de la carte', () => {
    for (const orientation of BOTH) {
      const [short] = textsOf(card('polaroid', 'Rome', orientation));
      const [long] = textsOf(card('polaroid', LONG[2], orientation));
      expect(long.size).toBeLessThan(short.size + 0.001);
      const room = (long.width * cardSize(orientation, 1).width) / cardSize(orientation, 1).unit;
      // Trois lignes au plus dans la place d'un titre.
      expect((Array.from(long.text).length * 0.42 * long.size) / room).toBeLessThan(3);
    }
  });

  it('changer le format d’une carte n’écrit pas un texte sur l’autre', () => {
    const portrait = card('roadtrip', 'Faro', 'portrait');
    const landscape = setOrientation(portrait, 'landscape');
    const [title, date] = textsOf(landscape);
    expect(edges(title, 'landscape').bottom).toBeLessThan(edges(date, 'landscape').top);
    // Rien à écarter en revenant : les calques ne bougent plus.
    expect(setOrientation(landscape, 'portrait').front.layers).toEqual(landscape.front.layers);
  });

  it('ne sépare pas deux textes posés l’un sur l’autre exprès', () => {
    const blank = createBlankDesign('landscape');
    const layers = [
      { ...defaultTextLayer('a'), text: 'ROME', size: 0.3, y: 0.5 },
      { ...defaultTextLayer('b'), text: 'mai 2027', size: 0.05, y: 0.55 },
    ];
    const design = { ...blank, front: { ...blank.front, layers } };
    expect(setOrientation(design, 'portrait').front.layers).toEqual(layers);
  });

  it('laisse tranquilles deux textes côte à côte ou posés à la verticale', () => {
    const left = { ...defaultTextLayer('a'), text: 'Faro', size: 0.1, width: 0.3, x: 0.2, y: 0.5 };
    const right = { ...defaultTextLayer('b'), text: '2027', size: 0.1, width: 0.3, x: 0.8, y: 0.52 };
    expect(spreadTexts([left, right], 'landscape')).toEqual([left, right]);
    const upright = { ...left, x: 0.5, rotation: 90 };
    const layers = [upright, { ...right, x: 0.5 }];
    expect(spreadTexts(layers, 'landscape')).toBe(layers);
  });
});
