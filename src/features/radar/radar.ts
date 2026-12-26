import type { JourneyPoint } from '@/domain/journeyPath';
import type { EarthTraveller } from '@/earth/protocol';
import type { TripEnd } from '@/features/journey/TripLine';
import type { IconName, TextTone } from '@/ui';

/** Ce que le radar sait suivre sur le globe. Rien ne s'affiche tant qu'on ne l'a pas choisi. */
export type RadarKind = 'trains';

export const RADAR_KINDS: readonly RadarKind[] = ['trains'];

export function isRadarKind(value: string): value is RadarKind {
  return (RADAR_KINDS as readonly string[]).includes(value);
}

/** La fiche du véhicule touché. */
export interface RadarFacts {
  title: string;
  /** Où il en est, en une phrase. */
  status: string;
  from: TripEnd;
  to: TripEnd;
  /** Chemin déjà fait, de 0 à 1. */
  share: number;
  late: string | null;
  facts: readonly { icon: IconName; label: string; tone?: TextTone }[];
  /** D'où vient sa position. */
  note: string;
}

export interface RadarChoice {
  id: string;
  kind: EarthTraveller['kind'];
  /** Son chemin entier, daté ; `null` : on ne sait pas le placer. */
  track: readonly JourneyPoint[] | null;
  /** Couleur de sa carrosserie, la même qu'en petit. */
  paint?: string;
  facts: RadarFacts;
}

/** Une couleur de la carte, expliquée dans la fiche. */
export interface RadarTint {
  label: string;
  color: string;
  /** Pas encore montré : il faut s'approcher. */
  closer?: boolean;
}

/** Ce que montre le radar : les véhicules en petit sur la carte, et sa fiche. */
export interface Radar {
  travellers: readonly EarthTraveller[];
  /** Au repos : combien il y en a à l'écran ; dessous, leurs couleurs, ou une ligne qui dit ce qui manque. */
  headline: string;
  caption: string | null;
  legend: readonly RadarTint[];
  infoTitle: string;
  info: readonly string[];
  chosen: RadarChoice | null;
  choose: (id: string | null) => void;
  now: number;
}
