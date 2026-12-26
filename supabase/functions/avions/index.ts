/**
 * Fonction serveur « avions » (Supabase Edge Function, Deno) : le relais du radar des avions, pour le SITE seulement.
 *
 * adsb.lol donne les positions des avions à tout le monde, sauf aux pages web (pas d'en-tête CORS) : le site demande donc à ce
 * relais, qui demande à adsb.lol. L'app iPhone, elle, lit adsb.lol directement.
 *
 * Elle ne reçoit qu'une CASE du monde (2° sur 3°, environ 200 km de côté) : ni compte, ni prénom, ni position de la personne.
 * Elle n'écrit rien nulle part ; la dernière réponse d'une case reste une minute en mémoire, pour que plusieurs personnes qui
 * regardent le même ciel ne fassent qu'une demande.
 *
 * adsb.lol est gratuit et partagé (500 demandes par jour et par adresse, la nôtre servant à tout le site) : jamais plus de douze
 * demandes par minute, et s'il dit « trop de demandes », on attend. Quelqu'un qui voudrait nuire peut user cette réserve : le
 * radar des avions du site se tairait jusqu'au lendemain, rien d'autre.
 * À mettre en ligne SANS vérification de compte (`verify_jwt` désactivé) : le globe s'ouvre sans compte. Aucun secret ici.
 * Mêmes règles que `src/domain/planeRadar.ts` (qui revérifie tout) ; essais : `src/services/planeRelay.test.ts`.
 */

const SOURCE = 'https://api.adsb.lol/v2/point';
/** Milles marins autour du milieu de la case : le plus que le service accepte. */
const RADIUS = 250;
/** Seuls ces sites peuvent s'en servir. */
const SITES = ['https://heliospassenger12-art.github.io', 'https://bagagang.com', 'https://www.bagagang.com'];

/** Un peu moins que la minute que l'app laisse passer entre deux demandes : elle trouve toujours un relevé neuf. */
const FRESH_MS = 58_000;
const MOST_CELLS = 30;
const MOST_PER_MINUTE = 12;
/** Aucun relevé n'est aussi gros. */
const MOST_TEXT = 4_000_000;

/** Les avions de ligne : les mêmes que dans `public/radar/planes.json` (un essai le vérifie). */
const TYPES = new Set(
  `
  A140 A148 A158 A19N A20N A21N A306 A30B A310 A318 A319 A320 A321 A332 A333 A337 A338 A339 A342 A343 A345 A346 A359 A35K A388
  A3ST AJ27 AN24 AT43 AT44 AT45 AT46 AT72 AT73 AT75 AT76 B190 B37M B38M B39M B3XM B461 B462 B463 B712 B732 B733 B734 B735 B736
  B737 B738 B739 B742 B743 B744 B748 B74S B752 B753 B762 B763 B764 B772 B773 B778 B779 B77L B77W B788 B789 B78X BCS1 BCS3 C919
  CRJ1 CRJ2 CRJ7 CRJ9 CRJX D228 D328 DC10 DH8A DH8B DH8C DH8D DHC6 DHC7 E110 E120 E135 E145 E170 E190 E195 E290 E295 E45X E75L
  E75S F100 F50 F70 I114 IL96 J328 JS31 JS32 JS41 L410 MA60 MD11 MD81 MD82 MD83 MD87 MD88 MD90 RJ1H RJ70 RJ85 SB20 SF34 SU95
  T204 YK42
`
    .trim()
    .split(/\s+/),
);
/** Trois lettres de compagnie, puis un numéro : ni immatriculation, ni avion privé. */
const CALLSIGN = /^[A-Z]{3}\d[0-9A-Z]{0,4}$/;

type Plane = Record<string, string | number>;
interface Report {
  at: number;
  ac: Plane[];
}

const kept = new Map<string, Report>();
const asked = new Map<string, Promise<Report | null>>();
let quietUntil = 0;
const minute = { at: 0, asked: 0 };

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const rounded = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Un avion de ligne en vol, avec seulement ce que le site dessine ; sinon `null`. */
function planeOf(row: unknown): Plane | null {
  const { hex, flight, r, t, dbFlags, alt_baro, gs, track, baro_rate, geom_rate, lat, lon, seen_pos } = (row ?? {}) as Record<string, unknown>;
  const callsign = typeof flight === 'string' ? flight.trim() : '';
  if (typeof hex !== 'string' || !/^[0-9a-f]{6}$/.test(hex) || !CALLSIGN.test(callsign) || r === callsign || !TYPES.has(String(t))) return null;
  // Militaire, ou propriétaire qui demande à ne pas être suivi ; au sol, la hauteur s'écrit « ground ».
  if (dbFlags || !isNumber(alt_baro) || !isNumber(lat) || !isNumber(lon)) return null;
  const plane: Plane = { hex, flight: callsign, t: String(t), alt_baro, lat: rounded(lat, 4), lon: rounded(lon, 4) };
  if (isNumber(gs)) plane.gs = rounded(gs, 1);
  if (isNumber(track)) plane.track = rounded(track, 1);
  const climb = isNumber(baro_rate) ? baro_rate : geom_rate;
  if (isNumber(climb)) plane.baro_rate = climb;
  if (isNumber(seen_pos)) plane.seen_pos = rounded(seen_pos, 1);
  return plane;
}

async function ask(lat: number, lon: number): Promise<Report | null> {
  try {
    const response = await fetch(`${SOURCE}/${lat}/${lon}/${RADIUS}`, { headers: { 'User-Agent': 'BagaGang/1.0', Accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
    const at = Date.now();
    if (response.status === 429) {
      const wait = Number(response.headers.get('retry-after'));
      quietUntil = at + Math.min(3600, Number.isFinite(wait) && wait > 0 ? wait : 60) * 1000;
    }
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    const text = await response.text();
    const ac = text.length > MOST_TEXT ? null : (JSON.parse(text) as { ac?: unknown }).ac;
    return Array.isArray(ac) ? { at, ac: ac.map(planeOf).filter((plane) => plane !== null) } : null;
  } catch {
    return null;
  }
}

/** Le relevé d'une case : celui que l'on a déjà s'il est frais, sinon un neuf. Deux demandes en même temps n'en font qu'une. */
async function reportOf(key: string, lat: number, lon: number): Promise<Report | null> {
  const known = kept.get(key);
  if (known && Date.now() - known.at < FRESH_MS) return known;
  const pending = asked.get(key);
  if (pending) return pending;
  const now = Date.now();
  if (now - minute.at >= 60_000) Object.assign(minute, { at: now, asked: 0 });
  if (now < quietUntil || minute.asked >= MOST_PER_MINUTE) return null;
  minute.asked++;
  const asking = ask(lat, lon);
  asked.set(key, asking);
  const report = await asking;
  asked.delete(key);
  if (report) {
    kept.delete(key);
    kept.set(key, report);
    if (kept.size > MOST_CELLS) kept.delete(kept.keys().next().value as string);
  }
  return report;
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('Origin') ?? '';
  if (!SITES.includes(origin)) return new Response(null, { status: 403 });
  const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET' } });
  if (request.method !== 'GET') return reply(405, { error: 'method' });

  const [, row, column] = /^(-?\d{1,2})\.(-?\d{1,2})$/.exec(new URL(request.url).searchParams.get('cell') ?? '') ?? [];
  const [lat, lon] = [Number(row) * 2, Number(column) * 3];
  if (row === undefined || Math.abs(lat) > 84 || lon < -180 || lon > 177) return reply(400, { error: 'cell' });

  const report = await reportOf(`${lat}/${lon}`, lat, lon);
  // `age` : depuis combien de temps on l'a (ms) ; l'heure du téléphone peut être fausse, pas cette durée.
  return report ? reply(200, { age: Date.now() - report.at, ac: report.ac }) : reply(503, { error: 'silent' });
});
