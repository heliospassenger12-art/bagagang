import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import type { CityNetwork, LiveNetwork } from '@/data/transport/liveNetworks';
import { advanceFleet, type LiveFleet, type LivePlan, type LiveVehicle } from '@/domain/liveTransit';
import { mergeBoards, type StopBoard, type StopCall } from '@/domain/stopTimes';
import { fetchLiveVehicles, fetchStopBoards, fetchTripEnds, knownTripEnds, loadLivePlan } from '@/services/liveTransit';
import { useIsOffline } from '@/services/network';

/** Le réseau renouvelle ses positions deux à quatre fois par minute. */
const EVERY_MS = 15_000;
/** Il ne répond pas : on espace les demandes. */
const PATIENCE_MS = [15_000, 30_000, 60_000];
/** Après une si longue absence, les véhicules se posent à leur place au lieu d'y courir. */
const RESTART_MS = 90_000;
/** À l'ouverture, on n'attend pas plus longtemps les courses du réseau. */
const ENDS_WAIT_MS = 6_000;
/** Passages d'un arrêt ; le fichier de tout un réseau, plus lourd, est relu moins souvent. */
const BOARD_MS = 30_000;
const TIMES_MS = 60_000;

/** Vrai quand la personne regarde cet écran, l'app ouverte et du réseau : sinon, on ne demande rien. */
export function useWatching(): { watching: boolean; offline: boolean } {
  const focused = useIsFocused();
  const offline = useIsOffline();
  const [awake, setAwake] = useState(() => AppState.currentState !== 'background');
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => setAwake(state !== 'background'));
    return () => listener.remove();
  }, []);
  return { watching: focused && awake && !offline, offline };
}

/** L'heure du téléphone, rafraîchie de temps en temps. */
export function useNow(everyMs: number, active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const tick = () => setNow(Date.now());
    const soon = setTimeout(tick, 0);
    const timer = setInterval(tick, everyMs);
    return () => {
      clearTimeout(soon);
      clearInterval(timer);
    };
  }, [everyMs, active]);
  return now;
}

/** Recommence `turn` tant que l'écran est regardé ; `turn` dit s'il a eu sa réponse. */
function useTurns(active: boolean, everyMs: number, turn: (signal: AbortSignal) => Promise<boolean>) {
  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    const go = async () => {
      const answered = await turn(controller.signal);
      if (controller.signal.aborted) return;
      failures = answered ? 0 : failures + 1;
      timer = setTimeout(() => void go(), answered ? everyMs : PATIENCE_MS[Math.min(failures, PATIENCE_MS.length) - 1]);
    };
    void go();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [active, everyMs, turn]);
}

export interface LiveTransit {
  plan: LivePlan | null;
  fleet: LiveFleet;
  /** Ceux dont le réseau ne parle plus, tels qu'on les a vus la dernière fois : la fiche ouverte peut le dire. */
  gone: LiveFleet;
  /** Heure du dernier relevé, à l'horloge du réseau (secondes). */
  feedAt: number | null;
  /** Quand on l'a reçu, à l'horloge du téléphone. */
  receivedAt: number | null;
  /** La dernière demande est restée sans réponse. */
  failing: boolean;
}

const NOTHING: LiveTransit = { plan: null, fleet: new Map(), gone: new Map(), feedAt: null, receivedAt: null, failing: false };

/** Attend une réponse, mais pas au-delà de `ms`. */
async function atMost(answer: Promise<unknown>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([answer, new Promise((resolve) => (timer = setTimeout(resolve, ms)))]);
  clearTimeout(timer);
}

function missing(before: LiveTransit, fleet: LiveFleet): LiveFleet {
  const out = new Map<string, LiveVehicle>();
  for (const [id, vehicle] of [...before.gone, ...before.fleet]) if (!fleet.has(id)) out.set(id, vehicle);
  return out;
}

/** Le plan du réseau et la position de ses véhicules, relue sans arrêt tant que `active`. */
export function useLiveTransit(network: LiveNetwork, active: boolean): LiveTransit {
  const [state, setState] = useState(NOTHING);
  const turn = useMemo(
    () => async (signal: AbortSignal) => {
      const plan = await loadLivePlan(network, signal);
      if (signal.aborted) return false;
      if (plan) setState((before) => (before.plan === plan ? before : { ...before, plan }));
      const feed = plan && (await fetchLiveVehicles(network, signal));
      // Où vont-ils ? Un véhicule nouveau se montre tout de suite, sa destination arrive après. Sauf la première fois : sans
      // les courses du jour, on prendrait des véhicules rentrés au dépôt pour des véhicules en route.
      const asked = plan && feed ? fetchTripEnds(network, plan, feed, signal) : null;
      if (asked && !knownTripEnds(network)) await atMost(asked, ENDS_WAIT_MS);
      if (signal.aborted) return false;
      const now = Date.now();
      const used = knownTripEnds(network);
      setState((before) => {
        if (!plan || !feed) return { ...before, failing: true };
        const known = before.receivedAt !== null && now - before.receivedAt < RESTART_MS ? before.fleet : NOTHING.fleet;
        const fleet = advanceFleet(plan, known, feed, used);
        return { plan, fleet, gone: missing(before, fleet), feedAt: feed.at, receivedAt: now, failing: false };
      });
      const ends = await asked;
      if (plan && feed && ends && ends !== used && !signal.aborted) setState((before) => ({ ...before, fleet: advanceFleet(plan, before.fleet, feed, ends) }));
      return !!feed;
    },
    [network],
  );
  useTurns(active, EVERY_MS, turn);
  return state;
}

/** Le plan seul, pour une ville sans direct ; redemandé tant qu'il n'est pas arrivé. */
export function useCityPlan(network: CityNetwork, active: boolean): { plan: LivePlan | null; failing: boolean } {
  const [state, setState] = useState<{ plan: LivePlan | null; failing: boolean }>({ plan: null, failing: false });
  const turn = useMemo(
    () => async (signal: AbortSignal) => {
      const plan = await loadLivePlan(network, signal);
      if (!signal.aborted) setState({ plan, failing: !plan });
      return !!plan;
    },
    [network],
  );
  useTurns(active && state.plan === null, EVERY_MS, turn);
  return state;
}

export interface LiveBoard {
  boards: readonly StopBoard[];
  /** Horloge du réseau moins celle du téléphone : l'heure du téléphone peut être fausse. */
  shift: number;
}

/** Derniers passages connus de chaque arrêt : on les montre tout de suite en y revenant. */
const kept = new Map<string, LiveBoard & { at: number }>();
const KEEP_MS = 120_000;

/** Les prochains passages à ces quais (liste à mémoriser). `calls` : `null` tant que le réseau n'a rien dit. */
export function useStopBoard(network: LiveNetwork, plan: LivePlan | null, quays: readonly string[] | null, active: boolean, now: number): { calls: readonly StopCall[] | null; now: number; failing: boolean } {
  const key = plan && quays && (network.board || network.times) ? `${network.id}/${quays.join()}` : null;
  const [answer, setAnswer] = useState<{ key: string; board: LiveBoard | null } | null>(null);
  const turn = useMemo(
    () => async (signal: AbortSignal) => {
      if (!key || !plan || !quays) return true;
      const boards = await fetchStopBoards(network, plan, quays, signal);
      if (signal.aborted) return false;
      const at = Date.now();
      const board = boards && { boards, shift: (boards.find((one) => one.at !== null)?.at ?? at) - at };
      if (board) kept.set(key, { ...board, at });
      setAnswer((before) => (board || before?.key !== key ? { key, board } : before));
      return !!board;
    },
    [key, network, plan, quays],
  );
  useTurns(active && key !== null, network.times ? TIMES_MS : BOARD_MS, turn);

  const mine = answer?.key === key ? answer : null;
  const old = key ? kept.get(key) : undefined;
  const board = mine?.board ?? (old && now - old.at < KEEP_MS ? old : null);
  const clock = now + (board?.shift ?? 0);
  const calls = useMemo(() => board && mergeBoards(board.boards, clock, 24), [board, clock]);
  return { calls, now: clock, failing: mine !== null && mine.board === null };
}
