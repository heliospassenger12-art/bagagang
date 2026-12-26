import { useCallback, useMemo, useState } from 'react';

import { onScreen, type RadarView } from '@/domain/radarView';
import {
  ALL_TRAINS_ZOOM,
  nextTracks,
  roughSpot,
  TRAIN_GROUPS,
  trainGroup,
  trainMoment,
  trainsInView,
  wholeTrack,
  type RadarTrain,
  type TrackBook,
  type TrainGroup,
} from '@/domain/trainRadar';
import type { EarthTraveller } from '@/earth/protocol';
import { useNow, useTurns, useWatching } from '@/features/live/useLiveTransit';
import { formatCount, t, tn } from '@/i18n';
import { fetchTrains, TRAINS_STALE_MS, type TrainReport } from '@/services/trainRadar';
import { brand, useTheme } from '@/ui';

import type { Radar, RadarTint } from './radar';
import { trainFacts, trainTime } from './trainFacts';

/** La SNCF réécrit ses heures toutes les deux minutes. */
const EVERY_MS = 120_000;
const TICK_MS = 60_000;
/** Écart permis avec le vrai tracé, en pixels : personne ne le voit, et le téléphone en dessine des centaines. */
const LOOSE_PX = 0.6;

/** Le dernier relevé : en revenant au radar, on le montre tout de suite. */
const kept: { report: TrainReport | null; tracks: TrackBook } = { report: null, tracks: new Map() };

/** Le chemin de chaque train montré. Celui qui n'a pas changé reste le même objet : la carte n'y touche pas. */
function tracksOf({ rails }: TrainReport, trains: readonly RadarTrain[], now: number, metres: number): TrackBook {
  kept.tracks = nextTracks(kept.tracks, rails, trains, now, metres);
  return kept.tracks;
}

const NO_TRAINS: readonly RadarTrain[] = [];
const NO_TRAVELLERS: readonly EarthTraveller[] = [];
const NO_LEGEND: readonly RadarTint[] = [];

const INFO = [t('radar.trains.infoPlace'), t('radar.trains.infoRails'), t('radar.trains.infoWhich'), t('radar.trains.infoPrivate'), t('radar.trains.infoCredit')];

/** Les trains de la SNCF en route, là où l'on regarde. Rien n'est demandé tant que `active` est faux. */
export function useTrainRadar(active: boolean, view: RadarView | null, width: number): Radar {
  const { accent, primary } = useTheme().colors;
  const tints = useMemo<Record<TrainGroup, string>>(() => ({ fast: accent, classic: brand.colors.soleil, regional: primary }), [accent, primary]);
  const { watching, looking, offline } = useWatching();
  const now = useNow(TICK_MS, active && looking);
  const [answer, setAnswer] = useState<{ report: TrainReport | null; failing: boolean }>(() => ({ report: kept.report, failing: false }));
  const [held, setHeld] = useState<RadarTrain | null>(null);
  const turn = useMemo(
    () => async (signal: AbortSignal) => {
      const report = await fetchTrains(signal);
      if (signal.aborted) return false;
      if (report) kept.report = report;
      setAnswer((before) => ({ report: report ?? before.report, failing: !report }));
      return !!report;
    },
    [],
  );
  useTurns(active && watching, EVERY_MS, turn);

  const known = answer.report;
  const report = active && known && now - known.at < TRAINS_STALE_MS ? known : null;
  const trains = useMemo(() => (report && view ? trainsInView(report.trains, view, now) : NO_TRAINS), [report, view, now]);
  const travellers = useMemo(() => {
    if (!report || !view) return NO_TRAVELLERS;
    // Au plus proche double : un petit zoom ne refait pas tous les chemins.
    const metres = 2 ** Math.round(Math.log2((LOOSE_PX * view.spanKm * 1000) / Math.max(1, width)));
    const tracks = tracksOf(report, trains, now, metres);
    return trains.flatMap((train): EarthTraveller[] => {
      const track = tracks.get(train.id)?.track;
      const color = tints[trainGroup(train)];
      return track ? [{ id: train.id, kind: 'train', track, color, paint: color, small: true }] : [];
    });
  }, [report, view, width, trains, now, tints]);
  const count = useMemo(
    () =>
      trains.filter((train) => {
        const spot = view && roughSpot(train, now);
        return spot && onScreen(spot, view);
      }).length,
    [trains, view, now],
  );

  // --- Le train touché ----------------------------------------------------------
  // Arrivé, il disparaît du relevé : on garde ce qu'on en savait.
  const train = useMemo(() => held && (known?.trains.find(({ id }) => id === held.id) ?? held), [held, known]);
  const here = train ? (trainMoment(train, now)?.at ?? train.calls.length - 2) : 0;
  const rails = known?.rails ?? null;
  const track = useMemo(() => (train && rails ? wholeTrack(rails, train, here) : null), [train, rails, here]);
  const choose = useCallback((id: string | null) => setHeld(id === null ? null : (known?.trains.find((one) => one.id === id) ?? null)), [known]);

  const far = !!view && view.zoom < ALL_TRAINS_ZOOM;
  const legend = useMemo(
    () => TRAIN_GROUPS.map((group): RadarTint => ({ label: t(`radar.trains.group.${group}`), color: tints[group], closer: far && group === 'regional' })),
    [tints, far],
  );
  let headline = t('radar.trains.loading');
  let caption: string | null = null;
  if (report && count > 0) headline = tn('radar.trains.onScreen', count, { count: formatCount(count) });
  else if (report) [headline, caption] = [t('radar.trains.none'), t('radar.trains.noneHint')];
  else if (offline) [headline, caption] = [t('radar.offline'), t('radar.offlineHint')];
  else if (answer.failing) [headline, caption] = [t('radar.trains.silent'), t('radar.retry')];

  const at = report?.at ?? null;
  const info = useMemo(() => (at === null ? INFO : [t('radar.trains.infoTime', { time: trainTime(at) }), ...INFO]), [at]);

  return {
    travellers,
    headline,
    caption,
    legend: report && (count > 0 || far) ? legend : NO_LEGEND,
    infoTitle: t('radar.trains.infoTitle'),
    info,
    chosen: active && train ? { id: train.id, kind: 'train', track, sky: track && { key: train.id, track }, paint: tints[trainGroup(train)], facts: trainFacts(train, now) } : null,
    choose,
    now,
  };
}
