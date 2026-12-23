import { closeRange, monthOf, monthWeeks, openRange, pickDay } from './dateRange';

const NEW = openRange(null, null, 'start');

describe('dates du voyage en deux touchers', () => {
  it('départ, puis retour : le calendrier ne se ferme qu’au deuxième', () => {
    const first = pickDay(NEW, '2027-05-03');
    expect(first).toEqual({ draft: { start: '2027-05-03', end: null, picking: 'end', touched: true }, done: false });
    const second = pickDay(first.draft, '2027-05-07');
    expect(second.done).toBe(true);
    expect(closeRange(second.draft, null, false)).toEqual({ start: '2027-05-03', end: '2027-05-07', chosen: true });
  });

  it('retour au plus tôt le lendemain : le même jour est ignoré, un jour d’avant devient le départ', () => {
    const { draft } = pickDay(NEW, '2027-05-03');
    expect(pickDay(draft, '2027-05-03')).toEqual({ draft, done: false });
    expect(pickDay(draft, '2027-05-01')).toMatchObject({ draft: { start: '2027-05-01', end: null, picking: 'end' }, done: false });
    expect(pickDay(draft, '2027-05-04').done).toBe(true);
  });

  it('fermé après un seul toucher : le lendemain, ou le retour déjà choisi s’il tient encore', () => {
    const { draft } = pickDay(NEW, '2027-05-31');
    expect(closeRange(draft, null, false)).toEqual({ start: '2027-05-31', end: '2027-06-01', chosen: false });
    expect(closeRange(draft, '2027-06-10', true)).toEqual({ start: '2027-05-31', end: '2027-06-10', chosen: true });
    expect(closeRange(draft, '2027-05-20', true)?.end).toBe('2027-06-01');
  });

  it('corriger : « Retour » garde le départ ; ouvrir et fermer ne change rien', () => {
    const opened = openRange('2027-05-03', '2027-05-07', 'end');
    expect(closeRange(opened, '2027-05-07', true)).toBeNull();
    const { draft, done } = pickDay(opened, '2027-05-09');
    expect(done).toBe(true);
    expect(draft).toMatchObject({ start: '2027-05-03', end: '2027-05-09' });
    expect(openRange(null, null, 'end').picking).toBe('start');
  });

  it('mois : décalage d’une année à l’autre, semaines du lundi au dimanche', () => {
    expect(monthOf('2027-01-15', -1)).toBe('2026-12-01');
    expect(monthOf('2026-12-31', 1)).toBe('2027-01-01');
    expect(monthOf('2027-05-03', 12)).toBe('2028-05-01');
    const may = monthWeeks('2027-05-01'); // le 1er mai 2027 est un samedi
    expect(may).toHaveLength(6);
    expect(may[0]).toEqual([null, null, null, null, null, '2027-05-01', '2027-05-02']);
    expect(may.flat().filter(Boolean)).toHaveLength(31);
    expect(may.every((week) => week.length === 7)).toBe(true);
  });
});
