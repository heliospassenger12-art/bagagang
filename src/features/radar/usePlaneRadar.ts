import { useCallback, useMemo, useState } from 'react';

import {
  CELL_MILES,
  flightLeg,
  followPlanes,
  nextCell,
  PLANE_PHASES,
  planeJourney,
  planePhase,
  planesInView,
  type FlightLeg,
  type FollowedPlane,
  type PlaneBook,
  type PlaneCell,
  type PlanePhase,
} from '@/domain/planeRadar';
import type { RadarView } from '@/domain/radarView';
import type { EarthTraveller } from '@/earth/protocol';
import { useNow, useTurns, useWatching } from '@/features/live/useLiveTransit';
import { formatCount, t, tn } from '@/i18n';
import { fetchFlightRoute, fetchPlanes } from '@/services/planeRadar';
import { loadWorldAirports } from '@/services/radarFiles';
import { brand, useTheme } from '@/ui';

import { planeFacts, planeTime } from './planeFacts';
import type { Radar, RadarTint } from './radar';

/** Le service est gratuit et partagé : une demande par minute, et jamais deux à la suite quand on fait glisser la carte. */
const EVERY_MS = 60_000;
const GAP_MS = 5_000;
/** On laisse la carte se poser : en volant ailleurs, elle traverse des cases que personne ne regarde. */
const SETTLE_MS = 600;
const TICK_MS = 20_000;
/** Plus vieux, un relevé ne montre plus aucun avion. */
const STALE_MS = 120_000;
const CELL_KM = CELL_MILES * 1.852;

const keyOf = ({ row, column }: PlaneCell) => `${row}.${column}`;

/** De quand date le dernier relevé de chaque case. */
type Heard = ReadonlyMap<string, number>;
const kept: { book: PlaneBook; heard: Heard; asked: number } = { book: new Map(), heard: new Map(), asked: 0 };

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** Relit une case du ciel, au bon moment. `false` : pas de réponse, ou plus personne ne regarde. */
async function listen(cell: PlaneCell, signal: AbortSignal): Promise<boolean> {
  const key = keyOf(cell);
  await pause(Math.max(SETTLE_MS, kept.asked + GAP_MS - Date.now(), (kept.heard.get(key) ?? 0) + EVERY_MS - Date.now()), signal);
  if (signal.aborted) return false;
  kept.asked = Date.now();
  const report = await fetchPlanes(cell, signal);
  if (!report || signal.aborted) return false;
  const now = Date.now();
  kept.book = followPlanes(kept.book, report.planes, now);
  // Sur le site, la réponse a déjà un âge : la suivante se demande quand le relais en a une neuve, ni avant, ni bien après.
  kept.heard = new Map([...kept.heard].filter(([, at]) => now - at < STALE_MS)).set(key, report.at);
  return true;
}

/** L'avion touché. `leg` : `undefined` tant qu'on cherche son trajet, `null` si personne ne le connaît. */
interface Held {
  one: FollowedPlane;
  leg: FlightLeg | null | undefined;
}

const NOTHING = { planes: [], count: 0, more: false } as const;
const NO_LEGEND: readonly RadarTint[] = [];
const INFO = [t('radar.planes.infoWho'), t('radar.planes.infoDelay'), t('radar.planes.infoWhich'), t('radar.planes.infoRoute'), t('radar.planes.infoPrivate'), t('radar.planes.infoCredit')];

/** Les avions de ligne en vol, là où l'on regarde. Rien n'est demandé tant que `active` est faux. */
export function usePlaneRadar(active: boolean, view: RadarView | null): Radar {
  const { accent, onMedia } = useTheme().colors;
  const tints = useMemo<Record<PlanePhase, string>>(() => ({ climb: brand.colors.soleil, level: onMedia, descent: accent }), [accent, onMedia]);
  const { watching, looking, offline } = useWatching();
  const now = useNow(TICK_MS, active && looking);
  const [cell, setCell] = useState<PlaneCell | null>(null);
  const [{ book, heard, failing }, setAnswer] = useState(() => ({ book: kept.book, heard: kept.heard, failing: false }));
  const [held, setHeld] = useState<Held | null>(null);

  const next = active && view ? nextCell(cell, view) : cell;
  if (next !== cell) setCell(next);
  const turn = useMemo(
    () => async (signal: AbortSignal) => {
      const answered = cell !== null && (await listen(cell, signal));
      if (signal.aborted) return false;
      setAnswer({ book: kept.book, heard: kept.heard, failing: !answered });
      // Sorti du relevé, l'avion touché garde sa dernière position connue.
      setHeld((before) => before && { ...before, one: kept.book.get(before.one.plane.id) ?? before.one });
      return answered;
    },
    [cell],
  );
  // `listen` attend elle-même le bon moment.
  useTurns(active && watching && cell !== null, GAP_MS, turn);

  const { planes, count, more } = useMemo(() => (active && view ? planesInView(book, view, now) : NOTHING), [active, book, view, now]);
  // Les mêmes avions, sans rien de neuf : la même liste, pour ne pas tout renvoyer à la carte.
  const ids = planes.map(({ plane }) => plane.id).join(' ');
  const travellers = useMemo(
    () =>
      ids.split(' ').flatMap((id): EarthTraveller[] => {
        const one = book.get(id);
        if (!one) return [];
        const phase = planePhase(one.plane);
        // À plat, il garde la couleur de son modèle : blanc.
        return [{ id, kind: 'plane', track: one.near, color: tints[phase], paint: phase === 'level' ? undefined : tints[phase], small: true }];
      }),
    [ids, book, tints],
  );

  // --- L'avion touché -----------------------------------------------------------
  const choose = useCallback(
    (id: string | null) => {
      const one = id === null ? undefined : book.get(id);
      setHeld(one ? { one, leg: undefined } : null);
    },
    [book],
  );
  // D'où il vient, où il va : seul son numéro de vol part, et seulement si on le touche. Sans réponse, on redemande.
  const wanted = held && held.leg === undefined ? held.one.plane.callsign : null;
  const askRoute = useMemo(
    () => async (signal: AbortSignal) => {
      if (wanted === null) return true;
      const [airports, codes] = await Promise.all([loadWorldAirports(), fetchFlightRoute(wanted, signal)]);
      if (signal.aborted || !airports || !codes) return false;
      setHeld((before) => (before?.one.plane.callsign === wanted ? { ...before, leg: flightLeg(codes, airports, before.one.plane) } : before));
      return true;
    },
    [wanted],
  );
  useTurns(active && watching && wanted !== null, EVERY_MS, askRoute);
  const chosen = useMemo(() => {
    if (!held) return null;
    const { one, leg = null } = held;
    const { plane } = one;
    const phase = planePhase(plane);
    return {
      id: plane.id,
      kind: 'plane' as const,
      track: planeJourney(one, leg),
      // Sans trajet connu, on ne sait que le ciel d'ici : on le redemande en changeant de case.
      sky: { key: leg ? `${plane.id} ${leg.to.code}` : `${plane.id} ${keyOf(nextCell(null, plane))}`, track: planeJourney(one, leg, true) },
      paint: phase === 'level' ? undefined : tints[phase],
    };
  }, [held, tints]);

  const legend = useMemo(() => PLANE_PHASES.map((phase): RadarTint => ({ label: t(`radar.planes.phase.${phase}`), color: tints[phase] })), [tints]);
  const at = (cell && heard.get(keyOf(cell))) ?? null;
  const known = at !== null && now - at < STALE_MS;
  // On n'entend qu'autour du milieu de l'écran : vu de plus haut, le reste n'est pas vide pour autant.
  const wide = !!view && (view.spanKm * Math.max(1, view.tall)) / 2 > CELL_KM * 1.15;
  let headline = t('radar.planes.loading');
  let caption: string | null = null;
  if (count > 0) [headline, caption] = [more ? t('radar.planes.many', { count: formatCount(count) }) : tn('radar.planes.onScreen', count, { count: formatCount(count) }), wide ? t('radar.planes.around') : null];
  else if (known) [headline, caption] = [t('radar.planes.none'), t('radar.planes.noneHint')];
  else if (offline) [headline, caption] = [t('radar.offline'), t('radar.offlineHint')];
  else if (failing) [headline, caption] = [t('radar.planes.silent'), t('radar.retry')];

  const info = useMemo(() => (at === null ? INFO : [t('radar.planes.infoTime', { time: planeTime(at) }), ...INFO]), [at]);

  return {
    travellers,
    headline,
    caption,
    legend: count > 0 ? legend : NO_LEGEND,
    infoTitle: t('radar.planes.infoTitle'),
    info,
    chosen: active && held && chosen ? { ...chosen, facts: planeFacts(held.one, held.leg ?? null, now) } : null,
    choose,
    now,
  };
}
