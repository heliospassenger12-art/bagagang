import { AIRPORTS } from '@/data/airports';
import { deviceTimeZone, formatTime } from '@/domain/dates';
import { formatDistance } from '@/domain/itinerary';
import { spotAt } from '@/domain/journeyPath';
import { isQuiet, legProgress, planePhase, type FlightLeg, type FollowedPlane } from '@/domain/planeRadar';
import type { WorldAirport } from '@/domain/worldAirports';
import { formatCount, t } from '@/i18n';

import type { RadarFacts } from './radar';

/** Plus bas, un avion qui vole à plat n'est pas encore (ou n'est plus) en croisière. */
const CRUISE = 6000;
/** Dernière position à moins de 30 km de son arrivée. */
const NEAR_KM = 30;

/** Le nom écrit partout dans l'app (« Genève ») ; sinon, celui du fichier des aéroports du monde. */
const NAMES = new Map(AIRPORTS.map(({ code, name }) => [code, name]));
const nameOf = ({ code, name }: WorldAirport) => NAMES.get(code) ?? name;

export const planeTime = (ms: number): string => formatTime(new Date(ms).toISOString(), deviceTimeZone());
const tens = (value: number) => formatCount(Math.round(value / 10) * 10);

/** « En montée à 7 770 m, 510 km/h » : ce qu'il a dit en dernier. */
function statusOf(one: FollowedPlane, leg: FlightLeg | null, now: number): string {
  const { plane, track } = one;
  if (isQuiet(one, now)) {
    const [lon, lat] = track[track.length - 1];
    const time = planeTime(plane.at);
    return leg && legProgress(leg, { lon, lat }).left < NEAR_KM ? t('radar.planes.lastNear', { time, name: nameOf(leg.to) }) : t('radar.planes.last', { time });
  }
  const phase = planePhase(plane);
  const words = phase === 'level' && plane.metres > CRUISE ? 'cruise' : phase;
  return t(`radar.planes.doing.${words}`, { metres: tens(plane.metres), speed: tens(plane.speed * 3.6) });
}

/** La fiche d'un avion : tout vient de lui, sauf son trajet, celui que ce numéro de vol fait d'habitude. */
export function planeFacts(one: FollowedPlane, leg: FlightLeg | null, now: number): RadarFacts {
  const { airline, callsign, model } = one.plane;
  const [title, status] = [`${airline} · ${callsign}`, statusOf(one, leg, now)];
  const aircraft = { icon: 'airplane-outline', label: model } as const;
  if (!leg) return { title, status, line: null, spoken: t('radar.planes.a11yAlone', { title, status }), facts: [aircraft], note: t('radar.planes.note') };
  const { share, left } = legProgress(leg, spotAt(one.track, now));
  const [from, to] = [nameOf(leg.from), nameOf(leg.to)];
  return {
    title,
    status,
    line: { from: { name: from, time: leg.from.code }, to: { name: to, time: leg.to.code }, share },
    spoken: t('radar.planes.a11y', { title, status, from, to }),
    facts: [aircraft, { icon: 'navigate-outline', label: t('radar.planes.left', { distance: formatDistance(left * 1000) }) }],
    note: `${t('radar.planes.note')} ${t('radar.planes.noteRoute')}`,
  };
}
