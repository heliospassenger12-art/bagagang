import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { EarthCamera, EarthFrame, EarthOptions, EarthSpot } from '@/earth/protocol';

/** Les ordres qu'un écran donne à la carte. */
export interface EarthMapHandle {
  /** `voyage` : on remonte dans l'espace, on traverse les nuages, et `name` s'affiche en grand à l'arrivée. */
  fly: (camera: EarthCamera, how?: { ms?: number; voyage?: boolean; name?: string }) => void;
  fit: (frame: EarthFrame, ms?: number) => void;
  zoomBy: (factor: number) => void;
  tilt: (pitch?: number) => void;
  /** Suit un véhicule (`null` : ne suit plus). `view` : s'en approcher d'abord. */
  follow: (vehicleId: string | null, view?: { zoom?: number; pitch?: number }) => void;
  /** Accompagne un voyageur comme au cinéma, jusqu'à ce qu'on touche la carte. */
  ride: (travellerId: string) => void;
  /** Où l'on regarde (`null` tant que la carte n'a rien dit). */
  camera: () => Required<EarthCamera> | null;
}

/** Ce que la carte montre. Le reste (textes, animations réduites) est réglé par le composant. */
export type EarthMapSettings = Partial<Omit<EarthOptions, 'words' | 'calm'>>;

export interface EarthMapNews {
  spanKm: number;
  settled: boolean;
  byUser: boolean;
}

/** Une image finie de la carte, avec la mention à écrire dessus. */
export interface EarthPicture {
  uri: string;
  /** Où tombent les points demandés (`spots`), en pixels de la carte. */
  spots: readonly (EarthSpot | null)[];
  credit: string;
}

export interface EarthMapProps extends EarthMapSettings {
  /** Où la carte s'ouvre. */
  initial: EarthCamera;
  /** Points à cadrer à l'ouverture (`initial` sert s'il n'y en a pas). */
  frame?: EarthFrame;
  onPin?: (id: string) => void;
  onVehicle?: (id: string) => void;
  /** Un arrêt de bus, de tram ou de bateau. */
  onStop?: (id: string) => void;
  /** Un voyageur en route (son véhicule ou son prénom). */
  onTraveller?: (id: string) => void;
  onPress?: (point: { lon: number; lat: number; zoom: number }) => void;
  /** Appui long. */
  onHold?: (point: { lon: number; lat: number }) => void;
  onCamera?: (camera: Required<EarthCamera>, news: EarthMapNews) => void;
  /** Fin d'un voyage. */
  onArrived?: () => void;
  /** La carte est à l'écran (redit si elle a été fermée puis rouverte). */
  onReady?: () => void;
  /** Demande une image finie dès que tout est chargé (`null` : le navigateur l'a refusée). */
  onPicture?: (picture: EarthPicture | null) => void;
  /** Les points à situer sur cette image. */
  spots?: readonly (readonly [number, number])[];
  /** Vrai : la Terre en 3D ne peut pas s'afficher ici, `fallback` la remplace. */
  onFallback?: (shown: boolean) => void;
  /** Ce qu'on montre à la place (vieux téléphone, pas de réseau). */
  fallback: ReactNode;
  /** Une autre vue la cache : elle garde sa dernière image et rend sa mémoire. */
  resting?: boolean;
  /** Pendant le chargement : la Terre immobile, ou un fond uni. */
  poster?: 'globe' | 'plain';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
