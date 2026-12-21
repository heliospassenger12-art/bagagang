import { newsSince, tripNews, type NewsEntry } from './news';

const e = (kind: NewsEntry['kind'], authorId: string, at: string, title?: string): NewsEntry => ({ kind, authorId, at, title });

describe('tripNews', () => {
  const since = '2026-06-10T10:00:00.000Z';

  it('ignore mes ajouts et ce qui date d’avant ma dernière visite', () => {
    const { lines, total } = tripNews(
      [e('wish', 'moi', '2026-06-11T10:00:00.000Z', 'Colisée'), e('wish', 'lea', '2026-06-09T10:00:00.000Z', 'Panthéon'), e('wish', 'lea', since, 'Pile')],
      { me: 'moi', since },
    );
    expect(lines).toEqual([]);
    expect(total).toBe(0);
  });

  it('regroupe par personne et par type, garde le nom s’il n’y en a qu’un', () => {
    const { lines, total } = tripNews(
      [
        e('wish', 'lea', '2026-06-11T10:00:00.000Z', 'Colisée'),
        e('wish', 'lea', '2026-06-11T12:00:00.000Z', 'Panthéon'),
        e('expense', 'malik', '2026-06-12T09:00:00.000Z', ' Pizza '),
      ],
      { me: 'moi', since },
    );
    expect(total).toBe(3);
    expect(lines).toEqual([
      { kind: 'expense', authorId: 'malik', count: 1, title: 'Pizza', lastAt: '2026-06-12T09:00:00.000Z' },
      { kind: 'wish', authorId: 'lea', count: 2, title: null, lastAt: '2026-06-11T12:00:00.000Z' },
    ]);
  });

  it('limite le nombre de lignes mais compte tout', () => {
    const entries = ['a', 'b', 'c', 'd', 'f', 'g'].map((who, i) => e('photo', who, `2026-06-1${i + 1}T12:00:00.000Z`));
    const { lines, total } = tripNews(entries, { me: 'moi', since });
    expect(lines).toHaveLength(3);
    expect(total).toBe(6);
    expect(lines[0].authorId).toBe('g');
  });

  it('première visite : remonte à 7 jours', () => {
    expect(newsSince(undefined, new Date('2026-06-10T10:00:00.000Z'))).toBe('2026-06-03T10:00:00.000Z');
    expect(newsSince(since, new Date())).toBe(since);
  });
});
