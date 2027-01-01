import {
  advisedDays, isRest,
  alongStage, decodeLine, effortOf, gpxOf, hidesLine, usualSleep, isTrailKind, isTrailZone, matchesTrail, mixCountries, nearTrails, planStages, readNordicAreas, readTrail, readTrailIndex, readTrailTops, readTrekDetail, roundedMinutes, trailCell, trailCells, trekDays, walkMinutes, type Trek, type TrekStop,
} from './trails';

const ROW = ['r12', 'w', 'Lac Blanc', 'Chamonix', 8.2, 620, 610, 2352, 45.98, 6.89, 1, 40, 0, 0, 1, '0,0 50,50 100,100', 0, ''];
const stop = (name: string, km: number, beds: TrekStop['beds'], extra: Partial<TrekStop> = {}): TrekStop => ({
  name, kind: 'v', point: { latitude: 45, longitude: 6 }, km, up: km * 50, down: km * 50, altitude: 1000, beds, food: false, water: false, site: '', ...extra,
});

describe('lecture des sentiers', () => {
  it('décode une ligne, et s’arrête proprement sur une ligne abîmée', () => {
    expect(decodeLine('_p~iF~ps|U_ulLnnqC')).toEqual([[-120.2, 38.5], [-120.95, 40.7]]);
    expect(decodeLine('_p~iF~ps|U_ul')).toHaveLength(1);
  });

  it('lit une ligne, refuse une ligne sans nom ou sans position', () => {
    expect(readTrail(ROW)).toMatchObject({ id: 'r12', kind: 'walk', name: 'Lac Blanc', km: 8.2, up: 620, loop: true, warning: 1, photo: null });
    expect(readTrail(null)).toBeNull();
    expect(readTrail(['r12', 'w', ''])).toBeNull();
    expect(readTrail([...ROW.slice(0, 8), 'x', 200, ...ROW.slice(10)])).toBeNull();
  });

  it('un index abîmé ne casse rien', () => {
    const index = readTrailIndex({ at: '2027-01-01', cases: ['45.5_6.5'], pays: { IT: [12, 3, 1, 'x'], europe: [1, 1, 1, 1] }, zones: { europe: ['IT', 3], asie: 'x' }, grands: 'x' })!;
    expect(index.treks).toEqual([]);
    expect([...index.countries]).toEqual([['IT', { walk: 12, skitour: 3, trek: 1, nordic: 0 }]]);
    expect([index.zones.get('europe'), index.zones.get('asie')]).toEqual([['IT'], []]);
    expect(readTrailTops({ balades: [ROW, 3], ski: null })).toMatchObject({ walks: [{ id: 'r12' }], skitours: [] });
    expect(readTrailTops('x')).toBeNull();
    expect(readNordicAreas(null)).toEqual([]);
  });

  it('sans pays écrit, un itinéraire est en France', () => {
    expect(readTrail(ROW)?.country).toBe('FR');
    expect(readTrail([...ROW, 'IT'])?.country).toBe('IT');
    // Un départ que l'app ne connaît pas comme ville : le voyage se crée dans la commune la plus proche.
    expect(readTrail([...ROW, 'IT', 'Cortina d’Ampezzo'])?.base).toBe('Cortina d’Ampezzo');
    expect(readTrail([...ROW, 'IT'])?.base).toBe(readTrail(ROW)?.town);
    expect(readTrail([...ROW, '../x'])?.country).toBe('FR');
    expect(['europe', 'oceanie', 'IT', 'italie', '../x', undefined].map(isTrailZone)).toEqual([true, true, true, false, false, false]);
  });

  it('ne lit pas le tracé d’un itinéraire de la fédération', () => {
    const row = ['gr20', 'GR® 20', 'Corse', 180, 12800, 2600, 0, 'Calenzana', 'Conca', 0, '', 1, 42.5, 8.85];
    const haltes = [['Calenzana', 'v', 42.5, 8.85, 0, 0, 0, 275, 'g', 1, 1, ''], ['Conca', 'v', 41.7, 9.3, 180, 12800, 12000, 250, 'g', 1, 1, '']];
    const detail = readTrekDetail({ row, down: 12000, profil: [1, 2, 3], cols: [], vus: [], haltes });
    expect(detail).toMatchObject({ line: null, trek: { rights: 1, countries: ['FR'], from: 'Calenzana' } });
    expect(readTrekDetail({ row, down: 12000, profil: [], cols: [], vus: [], haltes, trace: '_p~iF~ps|U_ulLnnqC' })?.line).toBeNull();
  });

  it('montre le tracé ouvert d’un GR® d’Espagne, jamais celui du Benelux', () => {
    const row = (rights: number) => ['gr11', 'GR 11', 'Pyrénées', 770, 40000, 2700, 0, 'Elizondo', 'Cadaqués', 0, '', rights, 43.1, -1.5, '', ['ES', 'AD']];
    const haltes = [['Elizondo', 'v', 43.1, -1.5, 0, 0, 0, 200, 'g', 1, 1, ''], ['Cadaqués', 'v', 42.3, 3.3, 770, 1, 1, 0, 'g', 1, 1, '']];
    const read = (rights: number) => readTrekDetail({ row: row(rights), down: 1, profil: [], cols: [], vus: [], haltes, trace: '_p~iF~ps|U_ulLnnqC' })!;
    expect(read(3)).toMatchObject({ line: [[-120.2, 38.5], [-120.95, 40.7]], trek: { countries: ['ES', 'AD'] } });
    expect(read(2).line).toBeNull();
    expect([0, 1, 2, 3].map((rights) => hidesLine({ rights: rights as 0 }))).toEqual([false, true, true, false]);
  });
});

describe('autour d’un point', () => {
  it('nomme les cases comme le script', () => {
    expect(trailCell({ latitude: 45.98, longitude: 6.89 })).toBe('45.5_6.5');
    expect(trailCell({ latitude: 48.1, longitude: -4.2 })).toBe('48_-4.5');
    expect(trailCells({ latitude: 45.98, longitude: 6.89 }, 25, new Set(['46_6.5', '43_1']))).toEqual(['46_6.5']);
  });

  it('garde le rayon demandé', () => {
    const trail = readTrail(ROW)!;
    expect(nearTrails([trail], { latitude: 45.92, longitude: 6.87 }, 25)).toHaveLength(1);
    expect(nearTrails([trail], { latitude: 44, longitude: 6.87 }, 25)).toHaveLength(0);
  });

  it('un continent montre tour à tour chaque pays', () => {
    const treks = ['US1', 'US2', 'CA1', 'PE1', 'CA2'].map((id) => ({ id, countries: [id.slice(0, 2)] })) as Trek[];
    expect(mixCountries(treks).map(({ id }) => id)).toEqual(['US1', 'CA1', 'PE1', 'US2', 'CA2']);
  });

  it('cherche sans accents', () => {
    expect(matchesTrail('ecrins', 'Tour de l’Oisans et des Écrins')).toBe(true);
    expect(matchesTrail('vanoise', 'Tour de l’Oisans')).toBe(false);
  });
});

describe('temps et étapes', () => {
  it('le temps grandit avec la montée, au quart d’heure', () => {
    expect(walkMinutes(10, 800, 800)).toBeGreaterThan(walkMinutes(10, 0, 0));
    expect(roundedMinutes(4)).toBe(15);
    expect(roundedMinutes(128)).toBe(135);
    expect(effortOf({ km: 4, up: 50 })).toBe(1);
  });

  it('aller-retour : on finit au départ, par le même chemin', () => {
    const row = (loop: number) => ['everest', 'Camp de base', 'Népal', 107, 5000, 5293, loop, 'Lukla', 'Lukla', 0, '', 0, 27.7, 86.7, '', ['NP']];
    const haltes = [['Lukla', 'v', 27.7, 86.7, 0, 0, 0, 2800, 'g', 1, 1, ''], ['Km 12', 'l', 27.8, 86.7, 12, 900, 100, 3000, 'x', 0, 0, '']];
    const read = (loop: number) => readTrekDetail({ row: row(loop), down: 1, profil: [], cols: [], vus: [], haltes })!;
    expect([0, 1, 2].map((loop) => [read(loop).trek.loop, read(loop).trek.back])).toEqual([[false, false], [true, false], [true, true]]);
    expect(read(2).stops[1]!.beds).toEqual(['x']);
  });

  it('loin de tout, la tente est proposée d’abord', () => {
    expect(usualSleep([stop('A', 0, []), stop('B', 12, ['r']), stop('C', 24, [])])).toBe('inside');
    expect(usualSleep([stop('A', 0, []), stop('B', 12, ['x']), stop('C', 45, [])])).toBe('tent');
  });

  it('dort où l’on peut dormir', () => {
    const stops = [stop('Départ', 0, []), stop('A', 12, ['r']), stop('Fontaine', 18, [], { water: true }), stop('B', 25, ['c']), stop('C', 37, ['g']), stop('Arrivée', 50, [])];
    const { least, advised, most } = trekDays(stops, 'inside');
    expect(least).toBeLessThanOrEqual(advised);
    expect(advised).toBeLessThanOrEqual(most);
    const stages = planStages(stops, 3, 'inside')!;
    expect(stages.map(({ to }) => to.name)).toEqual(['A', 'C', 'Arrivée']);
    expect(stages.reduce((sum, { km }) => sum + km, 0)).toBeCloseTo(50);
    expect(alongStage(stops, stages[1]!).water).toEqual(['Fontaine']);
    expect(planStages(stops, 9, 'inside')).toBeNull();
  });

  it('en haute altitude : jamais plus de 500 m de plus par nuit en moyenne, des repos sinon', () => {
    const climb = [2800, 3400, 3900, 4400, 4900, 5100, 2800].map((altitude, index) => stop(`H${index}`, index * 9, ['g'], { altitude }));
    for (const days of [3, advisedDays(climb, 'inside')]) {
      const stages = planStages(climb, days, 'inside')!;
      expect(stages.filter((one) => !isRest(one))).toHaveLength(days);
      let high = 3000;
      let nights = 1;
      for (const { to } of stages.slice(0, -1)) {
        if (to.altitude > high) {
          expect(to.altitude - high).toBeLessThanOrEqual(500 * nights);
          high = to.altitude;
          nights = 1;
        } else nights += 1;
      }
    }
    expect(planStages(climb.map((one) => ({ ...one, altitude: 2000 })), 3, 'inside')!.some(isRest)).toBe(false);
  });
});

it('le fichier GPX échappe le nom', () => {
  expect(gpxOf('Lacs & <crêtes>', [[6, 45]])).toContain('<name>Lacs &amp; &lt;crêtes&gt;</name><trkseg><trkpt lat="45" lon="6"/>');
  expect(isTrailKind('velo')).toBe(false);
});
