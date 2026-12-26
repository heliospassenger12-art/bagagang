/**
 * Un trajet en train posé sur les rails : de quelle gare à quelle gare, et par quelle ligne ? La personne n'a souvent dit
 * que deux villes. On prend les gares de chacune, et le chemin dont la durée ressemble à celle du billet.
 *
 * C'est le tracé PROBABLE : la SNCF ne publie pas la voie suivie par chaque train.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { kmBetween, type Journey, type JourneyPlace } from './journey';
import { railRoute, type RailRoute, type Rails, type RailStation } from './rails';
import { stationName, stationRank } from './stationNames';

/** Une gare d'une ville est à quelques kilomètres de son centre ; Paris en a dix. */
const TOWN_KM = 7;
const SAME_KM = 3;
const MOST = 6;
/** Les arrêts et les voies lentes rallongent le temps calculé sur la seule vitesse des lignes. */
const REAL_PACE = 1.2;
/** En dessous, un train de tous les jours : il ne prend pas les lignes à grande vitesse. */
const SHORT_KM = 70;

const away = (station: RailStation, place: JourneyPlace) => kmBetween(place, { latitude: station.lat, longitude: station.lon });

/** La gare nommée, ou celles de la ville, les grandes d'abord. */
export function stationsOf(rails: Rails, place: JourneyPlace): RailStation[] {
  const near = [...rails.stations.values()].filter((station) => away(station, place) <= TOWN_KM);
  const named = near.filter((station) => stationName(station.name) === place.name && away(station, place) <= SAME_KM);
  if (named.length > 0) return named.slice(0, 1);
  const order = (station: RailStation) => stationRank(stationName(station.name), place.name) * 100 + away(station, place);
  return near.sort((a, b) => order(a) - order(b)).slice(0, MOST);
}

/** Écart entre la durée d'un chemin et celle du billet : deux fois trop long ou deux fois trop court se valent. */
const gap = (route: RailRoute, wanted: number) => Math.abs(Math.log((route.seconds[route.seconds.length - 1] * REAL_PACE) / wanted));

/** `null` : une des deux villes est loin des rails connus (France et gares voisines), ou aucun chemin. */
export function railTrip(rails: Rails, journey: Pick<Journey, 'from' | 'to' | 'departsAt' | 'arrivesAt' | 'estimated'>): RailRoute | null {
  const [starts, goals] = [stationsOf(rails, journey.from), stationsOf(rails, journey.to)];
  const fastest = (highSpeed: boolean): RailRoute | null => {
    let best: RailRoute | null = null;
    for (const start of starts) {
      for (const goal of goals) {
        const route = railRoute(rails, start.code, goal.code, { highSpeed });
        if (route && (!best || route.seconds[route.seconds.length - 1] < best.seconds[best.seconds.length - 1])) best = route;
      }
    }
    return best;
  };
  const ordinary = fastest(false);
  if (kmBetween(journey.from, journey.to) < SHORT_KM && ordinary) return ordinary;
  const quick = fastest(true);
  if (!quick || !ordinary || journey.estimated) return quick ?? ordinary;
  const wanted = (Date.parse(journey.arrivesAt) - Date.parse(journey.departsAt)) / 1000;
  return gap(ordinary, wanted) < gap(quick, wanted) ? ordinary : quick;
}
