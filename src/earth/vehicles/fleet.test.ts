import { toMercator } from '../projector';
import type { EarthVehicle } from '../protocol';
import { Fleet, latOf, lonOf, poseOf } from './fleet';
import { buildModels, COACHES, lengthOf } from './models';

const M = 1 / 111320;
const LAT = 44.84;
const K = Math.cos((LAT * Math.PI) / 180);
/** Point à tant de mètres à l'est et au nord d'un point de Bordeaux. */
const at = (east: number, north: number): [number, number] => [-0.57 + (east * M) / K, LAT + north * M];

const bus = (point: [number, number], more: Partial<EarthVehicle> = {}): EarthVehicle => ({
  id: 'a', lon: point[0], lat: point[1], kind: 'bus', line: '5', color: '#00B1EB', textColor: '#FFFFFF', heading: 90, ms: 10000, ...more,
});

/** Où est dessiné le véhicule, en mètres à l'est et au nord. */
function place(fleet: Fleet, id = 'a') {
  const { x, y } = fleet.find(id)!;
  return { east: ((lonOf(x) + 0.57) / M) * K, north: (latOf(y) - LAT) / M };
}

test('un nouveau véhicule apparaît à sa position, sans arriver de nulle part', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0);
  fleet.frame(100);
  expect(place(fleet).east).toBeCloseTo(0, 0);
  expect(fleet.find('a')!.alpha).toBeCloseTo(0.2);
  fleet.frame(600);
  expect(fleet.find('a')!.alpha).toBe(1);
  expect(fleet.moving).toBe(false);
});

test('il roule le long de son chemin et s’arrête à la dernière position connue', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0);
  fleet.frame(1000);
  // Le chemin tourne : 100 m vers l'est, puis 100 m vers le nord.
  fleet.update([bus(at(100, 100), { path: [at(0, 0), at(100, 0), at(100, 100)] })], 1000);
  fleet.frame(6000);
  expect(place(fleet).east).toBeCloseTo(100, 0);
  expect(place(fleet).north).toBeCloseTo(0, 0);
  expect(fleet.topSpeed(6000)).toBeCloseTo(20, 0);
  fleet.frame(60000);
  expect(place(fleet).north).toBeCloseTo(100, 0);
  expect(fleet.moving).toBe(false);
  expect(fleet.topSpeed(60000)).toBe(0);
});

test('une nouvelle position en route repart de l’endroit dessiné, sans saut', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0);
  fleet.frame(1000);
  fleet.update([bus(at(100, 0), { path: [at(0, 0), at(100, 0)] })], 1000);
  fleet.frame(6000);
  const before = place(fleet);
  // Le relevé suivant arrive avant la fin, sur un tracé décalé de 8 m.
  fleet.update([bus(at(200, 8), { path: [at(0, 8), at(200, 8)] })], 6000);
  fleet.frame(6001);
  expect(place(fleet).east).toBeCloseTo(before.east, 0);
  expect(place(fleet).north).toBeCloseTo(before.north, 0);
  fleet.frame(10000);
  expect(place(fleet).north).toBeCloseTo(8, 0);
});

test('dessiné un peu trop loin, il attend au lieu de reculer', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0);
  fleet.frame(1000);
  fleet.update([bus(at(-20, 0), { path: [at(-60, 0), at(-20, 0)] })], 1000);
  fleet.frame(9000);
  expect(place(fleet).east).toBeCloseTo(0, 0);
});

test('trop loin de son nouveau chemin, il y réapparaît', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0);
  fleet.frame(1000);
  fleet.update([bus(at(3000, 0), { path: [at(2900, 0), at(3000, 0)] })], 1000);
  fleet.frame(1001);
  expect(place(fleet).east).toBeCloseTo(3000, 0);
  expect(fleet.find('a')!.alpha).toBeLessThan(0.1);
});

test('sans animation, il va tout de suite à sa place', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0, true);
  fleet.update([bus(at(80, 0), { path: [at(0, 0), at(80, 0)] })], 1000, true);
  fleet.frame(1001, true);
  expect(place(fleet).east).toBeCloseTo(80, 0);
  expect(fleet.moving).toBe(false);
});

test('un véhicule qui n’émet plus s’efface puis disparaît', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(0, 0))], 0);
  fleet.frame(1000);
  fleet.update([], 1000);
  expect(fleet.find('a')).toBeUndefined();
  fleet.frame(1250);
  expect(fleet.size).toBe(1);
  fleet.frame(1600);
  expect(fleet.size).toBe(0);
});

test('les caisses d’un tram suivent la courbe, derrière la tête', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(100, 100), { kind: 'tram', path: [at(0, 0), at(100, 0), at(100, 100)], ms: 1 })], 0);
  fleet.frame(1000);
  const mover = fleet.find('a')!;
  const head = poseOf(mover, mover.here, 8);
  expect(head.cos).toBeCloseTo(1);
  const back = poseOf(mover, mover.here - 120, 8);
  expect(back.sin).toBeCloseTo(1);
});

test('le sol en pente donne sa hauteur au véhicule', () => {
  const fleet = new Fleet();
  fleet.update([bus(at(100, 0), { path: [at(0, 0), at(100, 0)], ms: 1 })], 0);
  fleet.setGround((lon) => ((lon + 0.57) / M) * K * 0.1);
  fleet.frame(1000);
  const mover = fleet.find('a')!;
  expect(mover.z).toBeCloseTo(10, 1);
  expect(poseOf(mover, mover.here, 12).slope).toBeCloseTo(0.1, 2);
});

test('les coordonnées de carte reviennent aux degrés', () => {
  const [x, y] = toMercator(-0.57, 44.84);
  expect(lonOf(x)).toBeCloseTo(-0.57, 9);
  expect(latOf(y)).toBeCloseTo(44.84, 9);
});

test('chaque sorte de véhicule a tous ses modèles, faits de triangles entiers', () => {
  const models = buildModels();
  for (const [kind, coaches] of Object.entries(COACHES)) {
    for (const { model } of coaches) expect(models.has(model)).toBe(true);
    expect(lengthOf(kind as EarthVehicle['kind'])).toBeGreaterThan(8);
  }
  for (const mesh of models.values()) {
    expect(mesh.length % 21).toBe(0);
    expect(mesh.every(Number.isFinite)).toBe(true);
  }
});
