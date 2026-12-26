import { formatTime } from '@/domain/dates';
import { stationName } from '@/domain/stationNames';
import { trainNews, type RadarTrain, type TrainCall } from '@/domain/trainRadar';
import { durationLabel } from '@/features/airport/airportModel';
import { t } from '@/i18n';

import type { RadarFacts } from './radar';

/** Toutes les gares du relevé roulent à l'heure de Paris. */
const ZONE = 'Europe/Paris';

export const trainTime = (ms: number): string => formatTime(new Date(ms).toISOString(), ZONE);

/** « Prochain arrêt : Dijon Ville, 12:04 ». */
function statusOf(train: RadarTrain, now: number, to: TrainCall): string {
  const news = trainNews(train, now);
  if (!news) return t('radar.trains.arrived', { name: stationName(to.name) });
  const { standing, next } = news;
  if (standing) return t('radar.trains.standing', { name: stationName(standing.name), time: trainTime(standing.departs) });
  return t('radar.trains.next', { name: stationName(next.name), time: trainTime(next.arrives) });
}

/** La fiche d'un train : tout vient de la SNCF, seule sa position est calculée. */
export function trainFacts(train: RadarTrain, now: number): RadarFacts {
  const { calls, family, number } = train;
  const [from, to] = [calls[0], calls[calls.length - 1]];
  const news = trainNews(train, now);
  const onTime = news !== null && news.late <= 0 && to.late <= 0;
  const [title, status] = [`${t(`radar.trains.family.${family}`)} ${number}`, statusOf(train, now, to)];
  const line = {
    from: { name: stationName(from.name), time: trainTime(from.departs) },
    to: { name: stationName(to.name), time: trainTime(to.arrives) },
    share: news?.share ?? 1,
    late: to.late > 0 ? t('radar.late', { time: durationLabel(to.late) }) : null,
  };
  return {
    title,
    status,
    line,
    spoken: t('radar.trains.a11y', { title, status, from: line.from.name, departure: line.from.time, to: line.to.name, arrival: line.to.time }),
    facts: onTime ? [{ icon: 'checkmark-circle-outline', label: t('radar.onTime'), tone: 'success' }] : [],
    note: t('radar.trains.note'),
  };
}
