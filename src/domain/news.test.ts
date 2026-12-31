import { addedExpenseNews, editedExpenseNews, movedEventNews, newsSince, tripNews, type NewsEntry } from './news';
import { makeEvent, makeExpense } from './testing';
import type { PlanEvent } from './types';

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

  it('dépense modifiée par quelqu’un d’autre : on le dit, sauf si on la découvre en même temps', () => {
    const old = '2026-06-01T10:00:00.000Z';
    const fresh = '2026-06-11T10:00:00.000Z';
    const edited = (ownerId: string, createdAt: string, editedBy?: string, editedAt = '2026-06-12T10:00:00.000Z') =>
      ({ id: 'dinner', kind: 'expense' as const, ownerId, createdAt, title: 'Dîner', ...(editedBy ? { editedBy, editedAt } : null) });
    const news = (...rows: ReturnType<typeof edited>[]) => tripNews(editedExpenseNews(rows, { me: 'moi', since }), { me: 'moi', since }).lines;
    const line = { kind: 'edit', authorId: 'lea', count: 1, title: 'Dîner', lastAt: '2026-06-12T10:00:00.000Z', opens: 'dinner' };
    // La mienne, même ajoutée depuis ma dernière visite, et une ancienne de Malik.
    expect(news(edited('moi', fresh, 'lea'))).toEqual([line]);
    expect(news(edited('malik', old, 'lea'))).toEqual([line]);
    // Jamais modifiée, modifiée par moi, avant ma dernière visite, ou découverte en même temps.
    expect(news(edited('moi', old), edited('moi', old, 'moi'), edited('moi', old, 'lea', since), edited('malik', fresh, 'lea'))).toEqual([]);
  });

  it('un remboursement n’est pas une dépense : seuls ceux qu’il concerne l’apprennent', () => {
    const at = '2026-06-11T10:00:00.000Z';
    const spent = makeExpense('lea', 3000, { lea: 1500, moi: 1500 }, { id: 'pizza', title: 'Pizza', ownerId: 'lea', createdAt: at });
    const back = makeExpense('malik', 1500, { lea: 1500 }, { id: 'retour', kind: 'settlement', title: 'Remboursement', ownerId: 'malik', createdAt: at });
    const news = (me: string) => tripNews(addedExpenseNews([spent, back], me), { me, since }).lines.map(({ kind, count, title }) => ({ kind, count, title }));
    expect(news('moi')).toEqual([{ kind: 'expense', count: 1, title: 'Pizza' }]);
    expect(news('lea')).toEqual([{ kind: 'repayment', count: 1, title: null }]);
    // Corrigé ensuite : ce n'est pas « une dépense modifiée ».
    expect(editedExpenseNews([{ ...back, editedBy: 'lea', editedAt: at }], { me: 'malik', since })).toEqual([]);
  });

  it('rendez-vous déplacé : annoncé devant le reste, avec ce qui change, et il s’ouvre', () => {
    const dinner = (overrides: Partial<PlanEvent> = {}) =>
      makeEvent({ id: 'dinner', title: 'Dîner', ownerId: 'lea', visibility: 'group', createdAt: '2026-06-01T10:00:00.000Z', startTimezone: 'UTC', startsAt: '2026-07-04T21:00:00.000Z',
        movedBy: 'lea', movedAt: '2026-06-11T10:00:00.000Z', movedFrom: '2026-07-04T20:00:00.000Z', ...overrides });
    const news = (me: string, ...events: PlanEvent[]) =>
      tripNews([...['a', 'b', 'c'].map((who) => e('photo', who, '2026-06-12T09:00:00.000Z')), ...movedEventNews(events, { me, since, describe: (event, from) => `${from.slice(11, 13)} → ${event.startsAt.slice(11, 13)}` })], { me, since }).lines;
    expect(news('moi', dinner())[0]).toEqual({
      kind: 'move', authorId: 'lea', count: 1, title: 'Dîner', detail: '20 → 21', opens: 'dinner', day: '2026-07-04', lastAt: '2026-06-11T10:00:00.000Z',
    });
    expect(news('moi', dinner())).toHaveLength(3);
    const none = (me: string, overrides: Partial<PlanEvent>) => expect(news(me, dinner(overrides)).map((line) => line.kind)).not.toContain('move');
    // Déplacé par moi, revenu à la même heure, privé, avant mon dernier « Vu », ou une étape que je découvre avec son heure.
    none('lea', {});
    none('moi', { startsAt: '2026-07-04T20:00:00.000Z' });
    none('moi', { visibility: 'private' });
    none('moi', { movedAt: since });
    none('moi', { createdAt: '2026-06-10T12:00:00.000Z' });
    // Je viens de rejoindre le voyage : l'étape est arrivée ici avec sa nouvelle heure.
    none('moi', { heardAt: null });
    // Fait sans réseau avant mon dernier « Vu », arrivé après.
    expect(news('moi', dinner({ movedAt: '2026-06-10T09:00:00.000Z', heardAt: '2026-06-10T11:00:00.000Z' }))[0].kind).toBe('move');
    // Plusieurs : leur liste, au premier jour.
    const other = dinner({ id: 'visit', startsAt: '2026-07-02T10:00:00.000Z' });
    expect(news('moi', dinner(), other)[0]).toMatchObject({ count: 2, title: null, day: '2026-07-02', opens: undefined });
    expect(news('moi', dinner(), other)[0].detail).toBeUndefined();
  });

  it('plusieurs photos d’un même album ouvrent l’album ; de deux albums, la liste', () => {
    const photo = (album: string) => ({ ...e('photo', 'lea', '2026-06-11T10:00:00.000Z'), opens: album });
    const opens = (...albums: string[]) => tripNews(albums.map(photo), { me: 'moi', since }).lines[0].opens;
    expect(opens('plage', 'plage', 'plage')).toBe('plage');
    expect(opens('plage', 'fête', 'plage')).toBeUndefined();
  });

  it('première visite : remonte à 7 jours', () => {
    expect(newsSince(undefined, new Date('2026-06-10T10:00:00.000Z'))).toBe('2026-06-03T10:00:00.000Z');
    expect(newsSince(since, new Date())).toBe(since);
  });
});
