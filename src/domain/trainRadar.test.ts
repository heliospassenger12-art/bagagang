import { readFileSync } from 'fs';
import { join } from 'path';

import { TRAINS } from './__fixtures__/trains';
import { readTripFeed, type ReportedTrip } from './gtfsRealtime';
import { kmBetween } from './journey';
import type { JourneyPoint } from './journeyPath';
import { decodeRails } from './rails';
import { legsBetween, lightTrack, nextTracks, readTrains, roughSpot, trainGroup, trainMoment, trainNews, trainsInView, trainTrack, wholeTrack, type RadarTrain } from './trainRadar';

const rails = decodeRails(JSON.parse(readFileSync(join(__dirname, '../../public/radar/rails.json'), 'utf8')))!;
const feed = readTripFeed(Uint8Array.from(atob(TRAINS), (c) => c.charCodeAt(0)));
const real = readTrains(feed, rails);
const [tgv, intercites] = real;

const at = (clock: string) => Date.parse(`2026-12-26T${clock}:00.000Z`);
const place = ([lon, lat]: JourneyPoint) => ({ latitude: lat, longitude: lon });
const speeds = (track: readonly JourneyPoint[]) => track.slice(1).flatMap((point, i) => (point[3] > track[i][3] ? [kmBetween(place(track[i]), place(point)) / ((point[3] - track[i][3]) / 3_600_000)] : []));

/** Un train fabriqué ici : gares par leur code, minutes d'arrivée et de départ. */
const NICE = '87756056';
const LYON = '87723197';
const PARIS = '87686006';
const MARSEILLE = '87751008';
function trip(id: string, calls: readonly (readonly [code: string, arrives: number | null, departs: number | null, late?: number])[], family = 'Train TER'): ReportedTrip {
  const time = (minutes: number | null, late = 0) => (minutes === null ? null : { at: at('10:00') / 1000 + minutes * 60, delay: late * 60 });
  return { id, day: '20261226', stops: calls.map(([code, arrives, departs, late]) => ({ stopId: `StopPoint:OCE${family}-${code}`, arrival: time(arrives, late), departure: time(departs, late) })) };
}
const readOne = (one: ReportedTrip): RadarTrain | undefined => readTrains({ at: null, trips: [one] }, rails)[0];

describe('les trains du relevé de la SNCF', () => {
  it('garde les trains, avec leur genre et leur numéro ; ni les cars, ni ce qui est supprimé', () => {
    expect(real.map(({ family, number, calls }) => [family, number, calls[0].name, calls[calls.length - 1].name])).toEqual([
      ['inoui', '6964', 'Annecy', 'Paris Gare de Lyon Hall 1 - 2'],
      ['intercites', '3634', 'Cahors', 'Paris Austerlitz'],
      ['other', '136843', 'Paris Saint-Lazare', 'Mantes-la-Jolie'],
    ]);
    expect(tgv.calls.map(({ late }) => late)).toEqual([0, 0, 0, 10, 10]);
    expect(real.map(trainGroup)).toEqual(['fast', 'classic', 'regional']);
  });

  it('écarte un train dont une gare du bout est inconnue, ou dont les heures se contredisent ; saute une gare inconnue au milieu', () => {
    expect(readOne(trip('OCESN1F', [[PARIS, null, 0], [LYON, 120, null]]))?.calls).toHaveLength(2);
    expect(readOne(trip('OCESN1F', [['00000000', null, 0], [LYON, 120, null]]))).toBeUndefined();
    expect(readOne(trip('OCESN1F', [[PARIS, null, 0], [LYON, 120, 125], ['00000000', 150, null]]))).toBeUndefined();
    expect(readOne(trip('OCESN1F', [[PARIS, null, 0], ['00000000', 60, 62], [LYON, 120, null]]))?.calls).toHaveLength(2);
    expect(readOne(trip('OCESN1F', [[PARIS, null, 60], [LYON, 20, null]]))).toBeUndefined();
    expect(readOne(trip('OCESN1R', [[PARIS, null, 0], [LYON, 120, null]]))).toBeUndefined();
  });

  it('le même train deux soirs de suite reste deux trains', () => {
    const night = trip('OCESN5774F', [[PARIS, null, 0], [NICE, 600, null]], 'INTERCITES de nuit');
    const both = readTrains({ at: null, trips: [night, { ...night, day: '20261227' }, night] }, rails);
    expect(both.map(({ id, family }) => [id, family])).toEqual([['5774-20261226', 'night'], ['5774-20261227', 'night']]);
  });
});

describe('où est un train', () => {
  it('sait s’il roule, s’il est à quai, s’il n’est pas parti ou s’il est arrivé', () => {
    expect(trainMoment(tgv, at('07:28'))).toBeNull();
    expect(trainMoment(tgv, at('07:29'))).toEqual({ at: 0, stopped: false });
    expect(trainMoment(tgv, at('08:15'))).toEqual({ at: 2, stopped: true });
    expect(trainMoment(tgv, at('10:30'))).toEqual({ at: 3, stopped: false });
    expect(trainMoment(tgv, at('11:25'))).toBeNull();
    expect(roughSpot(tgv, at('12:00'))).toBeNull();
    // Trois minutes après être reparti : encore près de la gare.
    const spot = roughSpot(tgv, at('09:52'))!;
    expect(kmBetween({ latitude: spot.lat, longitude: spot.lon }, { latitude: tgv.calls[3].lat, longitude: tgv.calls[3].lon })).toBeLessThan(20);
  });

  it('avance sur les rails, d’une gare à l’autre, à des vitesses de train', () => {
    const track = trainTrack(rails, tgv, [0, 1, 2, 3])!;
    expect(track[0][3]).toBe(at('07:29'));
    expect(track[track.length - 1][3]).toBe(at('11:25'));
    for (let i = 1; i < track.length; i++) expect(track[i][3]).toBeGreaterThanOrEqual(track[i - 1][3]);
    expect(Math.max(...speeds(track))).toBeLessThan(380);
    // Il attend quatorze minutes à sa troisième gare.
    const arrived = track.findIndex((point) => point[3] === at('08:09'));
    expect(track[arrived + 1][3]).toBe(at('08:23'));
    expect(kmBetween(place(track[arrived]), place(track[arrived + 1]))).toBeLessThan(0.1);
  });

  it('un train qui irait trop vite, ou loin de tous les rails connus, n’est pas placé', () => {
    const fast = readOne(trip('OCESN1F', [[PARIS, null, 0], [LYON, 40, null]], 'TGV INOUI'))!;
    expect(trainTrack(rails, fast, [0])).toBeNull();
    // La Corse n'a pas de rails dans le fichier : aucune ligne droite au-dessus de la mer.
    const lost: RadarTrain = { ...fast, calls: [fast.calls[0], { ...fast.calls[1], code: '00000000', arrives: at('13:00') }] };
    expect(trainTrack(rails, lost, [0])).toBeNull();
    const close = { ...fast.calls[0], code: '00000000', lat: fast.calls[0].lat - 0.1, arrives: at('10:15'), departs: at('10:15') };
    expect(trainTrack(rails, { ...fast, calls: [fast.calls[0], close] }, [0])).toHaveLength(2);
  });

  it('ne prépare que les trajets utiles', () => {
    expect(legsBetween(tgv, at('08:15'), at('08:21'))).toEqual([1]);
    expect(legsBetween(tgv, at('08:21'), at('08:27'))).toEqual([1, 2]);
    expect(legsBetween(tgv, at('10:30'), at('10:36'))).toEqual([3]);
  });

  it('tout son voyage ; un bout inconnu n’empêche pas de montrer le reste', () => {
    expect(wholeTrack(rails, tgv, 3)).toEqual(trainTrack(rails, tgv, [0, 1, 2, 3]));
    const [first, ...rest] = tgv.calls;
    const odd: RadarTrain = { ...tgv, calls: [{ ...first, code: '00000000', lat: 41.9, lon: 8.7 }, ...rest] };
    expect(wholeTrack(rails, odd, 3)).toEqual(trainTrack(rails, tgv, [1, 2, 3]));
    expect(wholeTrack(rails, odd, 0)).toBeNull();
  });

  it('allège un chemin sans déplacer le train de plus que ce que l’on dit', () => {
    const track = trainTrack(rails, intercites, [0, 1, 2, 3, 4, 5, 6, 7])!;
    const light = lightTrack(track, 800);
    expect(light.length).toBeLessThan(track.length / 4);
    expect([light[0], light[light.length - 1]]).toEqual([track[0], track[track.length - 1]]);
    for (const [lon, lat, , when] of track) {
      const next = Math.max(1, light.findIndex((point) => point[3] >= when));
      const [a, b] = [light[next - 1], light[next]];
      const share = b[3] > a[3] ? (when - a[3]) / (b[3] - a[3]) : 1;
      const spot = { latitude: a[1] + (b[1] - a[1]) * share, longitude: a[0] + (b[0] - a[0]) * share };
      expect(kmBetween({ latitude: lat, longitude: lon }, spot)).toBeLessThan(0.81);
    }
    expect(lightTrack(track.slice(0, 2), 800)).toHaveLength(2);
  });
});

describe('ce que l’on montre', () => {
  const ter = readOne(trip('OCESN17000F', [[LYON, null, 0], [MARSEILLE, 220, null]]))!;
  const fast = readOne(trip('OCESN6601F', [[PARIS, null, 0], [LYON, 120, null]], 'TGV INOUI'))!;
  const trains = [ter, fast];
  const france = { lon: 3.5, lat: 47, zoom: 4.6, spanKm: 850, tall: 2 };

  it('de loin, les grandes lignes seulement ; de près, tous les trains', () => {
    expect(trainsInView(trains, france, at('10:30'))).toEqual([fast]);
    expect(trainsInView(trains, { ...france, zoom: 6, spanKm: 330 }, at('10:30'))).toEqual([fast, ter]);
  });

  it('rien en dehors de l’écran, rien qui ne roule pas', () => {
    expect(trainsInView(trains, { lon: 5.4, lat: 43.3, zoom: 9, spanKm: 40, tall: 2 }, at('10:30'))).toEqual([]);
    expect(trainsInView(trains, { ...france, zoom: 6 }, at('09:00'))).toEqual([]);
  });

  it('un chemin qui ne change pas reste le même objet ; une heure ou un détail de plus, et il est refait', () => {
    const now = at('10:30');
    const book = nextTracks(new Map(), rails, trains, now, 800);
    expect([...book.keys()]).toEqual([ter.id, fast.id]);
    const later = nextTracks(book, rails, trains, now + 60_000, 800);
    expect(later.get(fast.id)).toBe(book.get(fast.id));
    expect(nextTracks(book, rails, trains, now, 100).get(fast.id)!.track.length).toBeGreaterThan(book.get(fast.id)!.track.length);
    const delayed = { ...fast, calls: fast.calls.map((call) => ({ ...call, arrives: call.arrives + 60_000 })) };
    expect(nextTracks(book, rails, [delayed], now, 800).get(fast.id)).not.toBe(book.get(fast.id));
    // Un train que l'on ne sait pas placer n'y est pas.
    const lost = { ...fast, calls: [fast.calls[0], { ...fast.calls[1], code: '00000000' }] };
    expect(nextTracks(new Map(), rails, [lost], now, 800).size).toBe(0);
  });

  it('dit où il en est : prochain arrêt, quai, retard', () => {
    expect(trainNews(tgv, at('08:15'))).toMatchObject({ standing: tgv.calls[2], next: tgv.calls[3], late: 10 });
    const news = trainNews(tgv, at('10:30'))!;
    expect(news).toMatchObject({ from: tgv.calls[0], to: tgv.calls[4], standing: null, next: tgv.calls[4], late: 10 });
    expect(news.share).toBeCloseTo(181 / 236, 5);
    expect(trainNews(tgv, at('11:30'))).toBeNull();
  });

  it('trop de trains : les grandes lignes d’abord', () => {
    expect(trainsInView(trains, { ...france, zoom: 6 }, at('10:30'), 1)).toEqual([fast]);
  });
});
