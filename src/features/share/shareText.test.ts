import type { ConsentGroup } from './shareSelection';
import {
  consentAuthorLine,
  consentConfirmLabel,
  consentRemoveLabel,
  excludedLines,
  joinNames,
  mediaLabel,
} from './shareText';

const lea: ConsentGroup = { authorId: 'lea', mediaIds: ['a', 'b'], photos: 2, videos: 0 };
const malik: ConsentGroup = { authorId: 'malik', mediaIds: ['c'], photos: 0, videos: 1 };

describe('joinNames', () => {
  it('écrit une énumération française', () => {
    expect(joinNames([])).toBe('');
    expect(joinNames(['Léa'])).toBe('Léa');
    expect(joinNames(['Léa', 'Malik'])).toBe('Léa et Malik');
    expect(joinNames(['Léa', 'Malik', 'Chloé'])).toBe('Léa, Malik et Chloé');
  });
});

describe('phrases de l’accord', () => {
  it('accorde selon le nombre et le type de média', () => {
    expect(consentAuthorLine(lea, 'Léa')).toBe('2 photos sont de Léa');
    expect(consentAuthorLine({ ...lea, mediaIds: ['a'], photos: 1 }, 'Léa')).toBe('1 photo est de Léa');
    expect(consentAuthorLine(malik, 'Malik')).toBe('1 vidéo est de Malik');
    expect(consentAuthorLine({ ...lea, videos: 1 }, 'Léa')).toBe('3 médias sont de Léa');
  });

  it('écrit la case à cocher et le bouton de retrait', () => {
    expect(consentConfirmLabel([lea], 'Léa')).toBe('J’ai l’accord de Léa pour publier ces photos');
    expect(consentConfirmLabel([malik], 'Malik')).toBe('J’ai l’accord de Malik pour publier cette vidéo');
    expect(consentConfirmLabel([lea, malik], 'Léa et Malik')).toBe(
      'J’ai l’accord de Léa et Malik pour publier ces médias',
    );
    expect(consentRemoveLabel([lea])).toBe('Retirer ces photos');
    expect(consentRemoveLabel([lea, malik])).toBe('Retirer ces médias');
  });
});

describe('excludedLines', () => {
  it('explique chaque raison, la plus grave d’abord', () => {
    const lines = excludedLines({ total: 4, missing: 1, notVisible: 1, privateOfOther: 2 });
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('2 font partie de l’album privé');
    expect(lines[2]).toContain('1 a été supprimé');
  });

  it('ne dit rien quand rien n’est exclu', () => {
    expect(excludedLines({ total: 0, missing: 0, notVisible: 0, privateOfOther: 0 })).toEqual([]);
  });
});

describe('mediaLabel', () => {
  it('numérote à partir de 1', () => {
    expect(mediaLabel({ kind: 'photo' }, 0, 3)).toBe('Photo 1 sur 3');
    expect(mediaLabel({ kind: 'video' }, 2, 3)).toBe('Vidéo 3 sur 3');
  });
});
