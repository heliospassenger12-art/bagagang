import { readPlan } from '@/domain/liveTransit';

import { ageNote, endsLabel, groupLabel, kindsLabel, lineTitle, thenLabel, timeLabel } from './liveDisplay';

const line = (over: object) => ({ id: 'x', name: '', title: '', kind: 'metro', color: null, text: null, ways: [{ dir: 0, to: '', shape: '??_ibE_ibE', stops: [0, 1] }], ...over });
const plan = readPlan({
  version: 1, network: 'essai', date: '2026-12-26', until: '',
  stops: [['Perrache', 0, 0, []], ['Vaulx-en-Velin', 0, 1000, []]],
  lines: [
    line({ id: 'A', name: 'A' }),
    line({ id: 'F', kind: 'funicular', title: 'Funiculaire de Montmartre' }),
    line({ id: 'B', kind: 'boat' }),
    line({ id: 'N', kind: 'cable', ways: [{ dir: 0, to: '', shape: '??_ibE_ibE', stops: [] }] }),
    line({ id: 'R', name: '2', kind: 'tram', ways: [{ dir: 0, to: '', shape: '??_ibE_ibE', stops: [0, 1, 0] }] }),
  ],
});

describe('mots du plan des lignes', () => {
  it('nomme une ligne : son numéro, sinon son nom, sinon ses deux bouts, sinon son genre', () => {
    expect(plan.lines.map((one) => lineTitle(plan, one))).toEqual(['Métro A', 'Funiculaire de Montmartre', 'Perrache ↔ Vaulx-en-Velin', 'Téléphérique', 'Tram 2']);
  });

  it('dit les deux bouts, ou la boucle ; rien si les arrêts manquent', () => {
    expect(plan.lines.map((one) => endsLabel(plan, one.ways[0]))).toEqual(['Perrache ↔ Vaulx-en-Velin', 'Perrache ↔ Vaulx-en-Velin', 'Perrache ↔ Vaulx-en-Velin', '', 'Boucle · Perrache']);
  });

  it('dit « RER » à Paris, « Trains » là où chaque ligne a son nom', () => {
    const rer = { ...plan, lines: readPlan({ version: 1, network: 'essai', source: '© OpenStreetMap contributors', date: '2026-12-26', stops: [['A', 0, 0, []], ['B', 0, 9, []]], lines: [line({ id: 'a', name: 'A', title: 'RER A', kind: 'train' }), line({ id: 'b', name: 'B', title: 'RER B', kind: 'train' })] }).lines };
    expect(rer.lines.map((one) => lineTitle(rer, one))).toEqual(['RER A', 'RER B']);
    expect(groupLabel(rer, 'train')).toBe('RER');
    const mixed = { ...rer, lines: [rer.lines[0], { ...rer.lines[1], name: 'S1', title: '' }] };
    expect(lineTitle(mixed, mixed.lines[1])).toBe('Train S1');
    expect(groupLabel(mixed, 'train')).toBe('Trains');
    expect(groupLabel(plan, 'tram')).toBe('Trams');
  });

  it('énumère les genres en une phrase', () => {
    expect(kindsLabel([])).toBe('');
    expect(kindsLabel(['tram'])).toBe('Tram');
    expect(kindsLabel(['metro', 'tram', 'funicular'])).toBe('Métro, tram et funiculaire');
  });
});

describe('mots du direct', () => {
  it('ne fait jamais passer une vieille position pour du direct', () => {
    expect(ageNote(40)).toEqual({ text: 'en direct', live: true });
    expect(ageNote(240)).toEqual({ text: 'vu il y a 4 min', live: false });
    expect(ageNote(null).live).toBe(false);
  });

  it('dit l’attente en minutes, puis l’heure', () => {
    const at = Date.UTC(2026, 11, 26, 9, 5);
    const time = (minutes: number, live = true) => ({ minutes, at, live, tripId: null });
    expect(timeLabel(time(0), 'Europe/Paris')).toBe('à l’approche');
    expect(timeLabel(time(0, false), 'Europe/Paris')).toBe('< 1 min');
    expect(timeLabel(time(4), 'Europe/Paris')).toBe('4 min');
    expect(timeLabel(time(75), 'Europe/Paris')).toMatch(/10.05/);
    expect(thenLabel([time(1), time(5), time(12)], 'Europe/Paris')).toBe('puis 5 et 12 min');
    expect(thenLabel([time(1)], 'Europe/Paris')).toBe('');
  });
});
