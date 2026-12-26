import { mainWays, tracksOf, type LivePlan, type LonLat } from '@/domain/liveTransit';

const DEGREE = 111_320;
/** On regarde la ville de biais, d'assez haut pour que les lignes filent vers l'horizon. */
const VIEW = { metres: 7_500, away: 7_000, tilt: (56 * Math.PI) / 180, center: 0.56 };
/** Plus près de l'œil que ça, un trait sortirait de l'image par le bas. */
const NEAREST = 0.3;
/** Une ville qui n'a que des bus se reconnaît aux plus fréquents, et à leurs chemins les plus empruntés : le plan les met devant. */
const BUSES = { lines: 12, ways: 2 };
/** Un réseau aux centaines de variantes (Prague) : passé ce nombre de chemins, les deux premiers de chaque ligne suffisent à un si petit dessin. */
const CROWDED = 150;

export interface ArtLine {
  id: string;
  color: string;
  /** Points « x,y » d'un morceau de la ligne. */
  points: string;
}

/** Le vrai réseau d'une ville en quelques traits, vu de biais comme sur la carte. Sans les bus, trop nombreux, quand elle a mieux. */
export function networkArt(plan: LivePlan, [lon, lat]: LonLat, width: number, height: number): ArtLine[] {
  if (width <= 0) return [];
  const east = Math.cos((lat * Math.PI) / 180) * DEGREE;
  const perMetre = width / VIEW.metres;
  const see = (point: LonLat): [number, number] | null => {
    const x = (point[0] - lon) * east;
    const y = (point[1] - lat) * DEGREE;
    const depth = 1 + (y * Math.sin(VIEW.tilt)) / VIEW.away;
    return depth < NEAREST ? null : [width / 2 + (x * perMetre) / depth, height * VIEW.center - (y * Math.cos(VIEW.tilt) * perMetre) / depth];
  };
  const out: ArtLine[] = [];
  const rails = plan.lines.filter(({ kind }) => kind !== 'bus');
  // Quelques bateaux ne disent pas une ville : à Kristiansand, ils partent même d'ailleurs. Ses bus les accompagnent alors.
  const onlyBuses = !rails.some(({ kind }) => kind !== 'boat') && rails.length < plan.lines.length;
  const crowded = rails.reduce((sum, line) => sum + mainWays(line).length, 0) > CROWDED;
  // La plus fréquente en dernier : elle passe par-dessus les autres.
  for (const line of onlyBuses ? plan.lines.slice(0, BUSES.lines).reverse() : rails) {
    for (const way of mainWays(line).slice(0, onlyBuses || crowded ? BUSES.ways : undefined)) {
      for (const track of tracksOf(way)) {
        let run: [number, number][] = [];
        const close = () => {
          const across = run.map(([x]) => x);
          const down = run.map(([, y]) => y);
          const inside = Math.min(...across) < width && Math.max(...across) > 0 && Math.min(...down) < height && Math.max(...down) > 0;
          if (run.length > 1 && inside) out.push({ id: `${way.id}/${out.length}`, color: line.color, points: run.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ') });
          run = [];
        };
        for (const [i, point] of track.points.entries()) {
          const spot = see(point);
          if (!spot) {
            close();
            continue;
          }
          const last = run[run.length - 1];
          // Deux points presque au même endroit de l'écran : un seul suffit.
          if (!last || i === track.points.length - 1 || Math.hypot(spot[0] - last[0], spot[1] - last[1]) > 1.5) run.push(spot);
        }
        close();
      }
    }
  }
  return out;
}
