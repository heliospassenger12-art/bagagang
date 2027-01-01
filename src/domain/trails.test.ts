import {
  alongStage, decodeLine, effortOf, gpxOf, isTrailKind, matchesTrail, nearTrails, planStages, readTrail, readTrailIndex, readTrekDetail, roundedMinutes, trailCell, trailCells, trekDays, walkMinutes, type TrekStop,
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
    expect(readTrailIndex({ at: '2027-01-01', cases: ['45.5_6.5'], balades: [ROW, 3], grands: 'x' })).toMatchObject({ walks: [{ id: 'r12' }], treks: [] });
  });

  it('ne lit pas le tracé d’un itinéraire de la fédération', () => {
    const row = ['gr20', 'GR® 20', 'Corse', 180, 12800, 2600, 0, 'Calenzana', 'Conca', 0, '', 1, 42.5, 8.85];
    const haltes = [['Calenzana', 'v', 42.5, 8.85, 0, 0, 0, 275, 'g', 1, 1, ''], ['Conca', 'v', 41.7, 9.3, 180, 12800, 12000, 250, 'g', 1, 1, '']];
    const detail = readTrekDetail({ row, down: 12000, profil: [1, 2, 3], cols: [], vus: [], haltes });
    expect(detail).toMatchObject({ line: null, trek: { federation: true, from: 'Calenzana' } });
    expect(readTrekDetail({ row, down: 12000, profil: [], cols: [], vus: [], haltes, trace: '_p~iF~ps|U_ulLnnqC' })?.line).toBeNull();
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
});

it('le fichier GPX échappe le nom', () => {
  expect(gpxOf('Lacs & <crêtes>', [[6, 45]])).toContain('<name>Lacs &amp; &lt;crêtes&gt;</name><trkseg><trkpt lat="45" lon="6"/>');
  expect(isTrailKind('velo')).toBe(false);
});
