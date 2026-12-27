import { readPlan } from '@/domain/liveTransit';

import { ageNote, endsLabel, groupLabel, kindsLabel, lineGroups, lineRoute, lineTitle, thenLabel, timeLabel } from './liveDisplay';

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

  it('à côté du numéro, dit où va la ligne plutôt que de répéter ce numéro', () => {
    const route = (over: object) => lineRoute(plan, { ...plan.lines[0], ...over });
    expect(route({ name: 'T852', title: 'MRT Semantan - Mont Kiara' })).toBe('MRT Semantan - Mont Kiara');
    for (const [name, title] of [['A', 'RER A'], ['31', 'Lianes 31'], ['C1', 'C1'], ['27', '']]) expect(route({ name, title })).toBe('Perrache ↔ Vaulx-en-Velin');
    expect(route({ name: '', title: 'Funiculaire de Montmartre' })).toBe('Funiculaire de Montmartre');
  });

  it('range les numéros comme on compte', () => {
    const buses = readPlan({ version: 1, network: 'essai', date: '2026-12-26', until: '', stops: [['A', 0, 0, []], ['B', 0, 9, []]], lines: ['T100', '27', '', '3', '10'].map((name, i) => line({ id: String(i), kind: 'bus', name })) });
    expect(lineGroups(buses)[0].lines.map(({ name }) => name)).toEqual(['3', '10', '27', 'T100', '']);
  });

  it('dit les deux bouts, ou la boucle ; rien si les arrêts manquent', () => {
    expect(plan.lines.map((one) => endsLabel(plan, one.ways[0]))).toEqual(['Perrache ↔ Vaulx-en-Velin', 'Perrache ↔ Vaulx-en-Velin', 'Perrache ↔ Vaulx-en-Velin', '', 'Boucle · Perrache']);
  });

  const trains = (...lines: object[]) => readPlan({ version: 1, network: 'essai', source: '© OpenStreetMap contributors', date: '2026-12-26', stops: [['A', 0, 0, []], ['B', 0, 9, []]], lines: lines.map((one, i) => line({ id: String(i), kind: 'train', ...one })) });
  const rer = trains({ name: 'A', title: 'RER A' }, { name: 'B', title: 'RER B' });

  it('dit « RER » à Paris, « Trains » là où chaque ligne a son nom', () => {
    expect(rer.lines.map((one) => lineTitle(rer, one))).toEqual(['RER A', 'RER B']);
    expect(groupLabel(rer, 'train')).toBe('RER');
    const mixed = { ...rer, lines: [rer.lines[0], { ...rer.lines[1], name: 'S1', title: '' }] };
    expect(lineTitle(mixed, mixed.lines[1])).toBe('Train S1');
    expect(groupLabel(mixed, 'train')).toBe('Trains');
    expect(groupLabel(plan, 'tram')).toBe('Trams');
  });

  it('range les trains sous le mot du coin', () => {
    const paris = trains({ kind: 'tram', name: 'T1' }, { name: 'A', title: 'RER A' }, { name: 'H', title: 'Transilien H' }, { name: 'B', title: 'RER B' }, { name: 'Elizabeth', title: 'Elizabeth line' });
    expect(lineGroups(paris).map(({ label, lines }) => [label, lines.map(({ name }) => name).join(' ')])).toEqual([['Trams', 'T1'], ['RER', 'A B'], ['Transilien', 'H'], ['Trains', 'Elizabeth']]);
  });

  it('énumère les genres en une phrase', () => {
    expect(kindsLabel(trains())).toBe('');
    expect(kindsLabel(trains({ kind: 'tram', name: '1' }, { kind: 'bus', name: '2' }))).toBe('Tram');
    expect(kindsLabel(plan)).toBe('Métro, tram et funiculaire');
    expect(kindsLabel(trains({ kind: 'metro', name: '1' }, { name: 'A', title: 'RER A' }))).toBe('Métro et RER');
    expect(kindsLabel(trains({ name: 'S1' }))).toBe('Train');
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
