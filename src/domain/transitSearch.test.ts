import { readFileSync } from 'node:fs';

import { live } from '@/i18n/fr/live';

import { readPlan, type LivePlan } from './liveTransit';
import { foldWords, searchPlan, type KindWords } from './transitSearch';

const WORDS = live.kindWords as KindWords;
const plans = new Map<string, LivePlan>();
const planOf = (city: string) => {
  const plan = plans.get(city) ?? readPlan(JSON.parse(readFileSync(`public/transit/${city}.json`, 'utf8')));
  plans.set(city, plan);
  return plan;
};
const search = (city: string, text: string) => searchPlan(planOf(city), text, WORDS)!;
const names = (city: string, text: string) => search(city, text).lines.map(({ line }) => line.name);

describe('foldWords', () => {
  it('ignore accents, majuscules et ponctuation, dans tous les alphabets', () => {
    expect(foldWords('  Łódź–Główna ')).toBe('lodz glowna');
    expect(foldWords('Tromsø, Sjøgata')).toBe('tromso sjogata');
    expect(foldWords('Обеля')).toBe('обеля');
  });
});

describe('searchPlan', () => {
  it('ne répond rien tant que rien n’est écrit', () => {
    expect(searchPlan(planOf('bordeaux'), '  ', WORDS)).toBeNull();
    expect(searchPlan(planOf('bordeaux'), '…', WORDS)).toBeNull();
  });

  it('met la ligne exacte en premier, puis celles qui commencent pareil', () => {
    const found = names('kuala-lumpur', 't85');
    expect(found.length).toBeGreaterThan(1);
    expect(found.every((name) => name.startsWith('T85'))).toBe(true);
    expect(names('kuala-lumpur', 'T 852')[0]).toBe('T852');
    expect(names('kuala-lumpur', '852')).toContain('T852');
  });

  it('comprend le genre écrit devant le numéro', () => {
    const { lines } = search('bordeaux', 'tram b');
    expect(lines.map(({ line }) => [line.kind, line.name])).toEqual([['tram', 'B']]);
    expect(names('lyon', 'Ligne A')[0]).toBe('A');
    expect(search('paris', 'RER A').lines[0].line.title).toBe('RER A');
    expect(search('paris', 'métro 14').lines.map(({ line }) => line.name)).toEqual(['14']);
  });

  it('un genre seul donne toutes ses lignes, et dit quand la liste est coupée', () => {
    expect(new Set(search('bordeaux', 'bateau').lines.map(({ line }) => line.kind))).toEqual(new Set(['boat']));
    const bus = search('kuala-lumpur', 'bus');
    expect(bus.lines).toHaveLength(30);
    expect(bus.moreLines).toBe(true);
  });

  it('à égalité, met d’abord ce qui roule, jamais devant le bon numéro', () => {
    const plan = planOf('bordeaux');
    const buses = plan.lines.filter(({ kind }) => kind === 'bus');
    const last = buses[buses.length - 1];
    const on = new Map([[last, 2]]);
    expect(searchPlan(plan, 'bus', WORDS, on)!.lines[0].line).toBe(last);
    expect(searchPlan(plan, 'tram b', WORDS, on)!.lines[0].line.name).toBe('B');
  });

  it('trouve par destination, sans accent, et dit laquelle', () => {
    const { lines } = search('lyon', 'cuire');
    expect(lines.some(({ line, to }) => line.name === 'C' && to === 'Cuire')).toBe(true);
    expect(names('prague', 'cerny most')).toContain('B');
  });

  it('trouve un arrêt une seule fois, avec tout ce qui y passe', () => {
    const { stops, stopsFirst } = search('bordeaux', 'quinconces');
    expect(stopsFirst).toBe(true);
    expect(stops[0].stop.name).toMatch(/^Quinconces/);
    expect(stops[0].lines.filter(({ kind }) => kind === 'tram').length).toBeGreaterThan(1);
    expect(stops.filter(({ stop }) => stop.name === stops[0].stop.name)).toHaveLength(1);
    expect(search('bordeaux', 'tram quinconces').stops[0].stop.name).toMatch(/^Quinconces/);
  });

  it('une lettre seule ne ramène pas la moitié de la ville', () => {
    const { lines, stops } = search('bordeaux', 'a');
    expect(lines[0].line.name).toBe('A');
    expect(lines.every(({ line }) => line.name.toLowerCase().startsWith('a'))).toBe(true);
    expect(stops).toEqual([]);
  });

  it('ne trouve rien quand il n’y a rien', () => {
    expect(search('lyon', 'zzzz')).toMatchObject({ lines: [], stops: [], moreLines: false, moreStops: false });
  });

  it('chaque ligne de chaque ville se retrouve par son nom, dans les premières', () => {
    for (const city of ['bordeaux', 'kuala-lumpur', 'penang', 'prague', 'sofia', 'paris', 'valence-drome', 'stavanger']) {
      const plan = planOf(city);
      for (const line of plan.lines.filter(({ name }) => name)) {
        const { lines } = searchPlan(plan, line.name, WORDS)!;
        const twins = plan.lines.filter(({ name }) => name === line.name).length;
        const at = lines.findIndex((hit) => hit.line === line);
        if (at < 0 || at >= twins + 1) throw new Error(`${city} : « ${line.name} » est en ${at}`);
      }
    }
  });
});
