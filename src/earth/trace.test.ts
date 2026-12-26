import type { EarthLine } from './protocol';
import { traceMesh, TRACE_REACH, TRACE_STRIDE } from './trace';

/** Au bord de l'équateur : un degré vaut 111,32 km, dans les deux sens. */
const KM = 1 / 111.32;
const center = { lon: 0, lat: 0 };
const line = (points: [number, number][], over: Partial<EarthLine> = {}): EarthLine => ({ id: 'a', color: '#FF0000', points: points.map(([x, y]) => [x * KM, y * KM]), ...over });
/** Les nombres de chaque point, rangés par nom. */
function read(lines: EarthLine[], ground: ((lon: number, lat: number) => number) | null = null) {
  const { vertices, indices } = traceMesh(lines, center, ground);
  const points = Array.from({ length: vertices.length / TRACE_STRIDE }, (_, i) => {
    const [x, y, z, ex, ey, side, half, along, kind, ...color] = vertices.slice(i * TRACE_STRIDE, (i + 1) * TRACE_STRIDE);
    return { x, y, z, ex, ey, side, half, along, kind, color };
  });
  return { points, triangles: indices.length / 3, indices };
}

describe('traits vus à travers la ville', () => {
  it('fait un ruban : deux bords par endroit, un point au moins tous les 80 m', () => {
    const { points, triangles } = read([line([[0, 0], [1, 0]], { width: 6 })]);
    // 1 km = 13 bouts de 80 m au plus, donc 14 endroits.
    expect(points).toHaveLength(28);
    expect(triangles).toBe(26);
    expect(points.map(({ side }) => side)).toEqual(Array.from({ length: 14 }, () => [-1, 1]).flat());
    expect(points[27].x).toBeCloseTo(1000, -1);
    expect(points[27].along).toBeCloseTo(points[27].x, 3);
    for (const { half, ex, ey, color } of points) expect([half, Math.hypot(ex, ey), color]).toEqual([3, 1, [1, 0, 0]]);
  });

  it('pose le trait sur le relief', () => {
    const { points } = read([line([[0, 0], [0.4, 0]])], (lon) => lon / KM * 100);
    for (const { x, z } of points) expect(z).toBeCloseTo(x / 10, 0);
    expect(points[0].z).toBe(0);
  });

  it('ne garde que le voisinage de l’écran, et ne relie pas ce qui en sort', () => {
    const far = TRACE_REACH / 1000;
    // Traverse le quartier, sort à l'est, y revient plus haut.
    const { points, indices } = read([line([[-20, 0], [20, 0], [20, 3], [0, 3]])]);
    expect(Math.max(...points.map(({ x }) => Math.abs(x)))).toBeCloseTo(TRACE_REACH, -1);
    for (let i = 0; i < indices.length; i += 3) {
      const rows = [0, 1, 2].map((k) => points[indices[i + k]].y);
      expect(Math.max(...rows) - Math.min(...rows)).toBeLessThan(100);
    }
    expect(read([line([[far + 1, -2], [far + 1, 2]])]).points).toEqual([]);
  });

  it('dit lesquels brillent ou sont en pointillé, sans les arcs du ciel, et sans joindre deux lignes', () => {
    const { points, triangles } = read([
      line([[0, 0], [0.05, 0]], { glow: true }),
      line([[0, 1], [0.05, 1]], { glow: true, dashed: true }),
      line([[0, 2], [0.05, 2]], { arc: true }),
      line([[0, 3], [0.05, 3]]),
    ]);
    // La dernière de la carte passe au-dessus : ici, elle est dessinée d'abord.
    expect(points.filter((_, i) => i % 4 === 0).map(({ kind }) => kind)).toEqual([0, 3, 1]);
    expect(triangles).toBe(6);
  });

  it('survit à un demi-tour et à deux points au même endroit', () => {
    for (const { ex, ey } of read([line([[0, 0], [0.1, 0], [0.1, 0], [0, 0]])]).points) {
      expect(Number.isFinite(ex) && Number.isFinite(ey)).toBe(true);
      expect(Math.hypot(ex, ey)).toBeLessThan(2);
    }
  });
});
