/**
 * « On se débrouille » (étape Billets, sans billet) : comment on y va, si on veut le dire, et les frais de route à
 * partager qui vont avec. Fonctions PURES. Ne pas répondre ne bloque rien : l'étape est déjà faite.
 */
export const OWN_WAYS = ['carpool', 'car', 'apart'] as const;
export type OwnWay = (typeof OWN_WAYS)[number];

export const ROAD_COSTS = ['carpool', 'fuel', 'tolls', 'parking'] as const;
export type RoadCost = (typeof ROAD_COSTS)[number];

const COSTS: Readonly<Record<OwnWay, readonly RoadCost[]>> = {
  carpool: ['carpool', 'tolls', 'parking'],
  car: ['fuel', 'tolls', 'parking'],
  // Chacun paie sa route : rien à partager.
  apart: [],
};

export function roadCosts(way: OwnWay | undefined): readonly RoadCost[] {
  return way ? COSTS[way] : [];
}

/** Un paramètre d'adresse (`?road=tolls`) : seulement une valeur connue. */
export function parseRoadCost(value: string | undefined): RoadCost | null {
  return ROAD_COSTS.find((cost) => cost === value) ?? null;
}
