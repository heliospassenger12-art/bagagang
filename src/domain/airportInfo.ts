/**
 * Infos OFFICIELLES d'un aéroport (accès, navettes, taxis, VTC, loueurs, parkings, téléphone), recopiées
 * depuis son site et vérifiées (chaque prix, durée ou numéro figure mot pour mot sur la page source).
 * Elles datent du jour de lecture (`checkedAt`) : les prix changent, l'écran le rappelle toujours.
 */
import type { ISODate } from './types';

export type AirportTransferKind = 'train' | 'bus' | 'shuttle' | 'tram' | 'metro';

export interface AirportTransfer {
  kind: AirportTransferKind;
  name: string;
  operator: string | null;
  /** Où ça va (« Marseille, gare Saint-Charles »). */
  to: string;
  /** Tel qu'écrit sur le site officiel (« 10,90 € »), ou `null`. */
  price: string | null;
  duration: string | null;
  /** Une phrase utile : où le prendre, fréquence. */
  summary: string;
  url: string;
}

export interface AirportInfo {
  code: string;
  website: string;
  /** Numéro tel qu'écrit sur le site, et forme à composer (`null` si on ne peut pas l'appeler sûrement). */
  phoneLabel: string | null;
  phoneDial: string | null;
  parkingUrl: string | null;
  parkingNote: string | null;
  transfers: AirportTransfer[];
  taxi: { summary: string; price: string | null; phoneLabel: string | null; phoneDial: string | null } | null;
  rideHailing: string | null;
  carRental: string | null;
  checkedAt: ISODate;
  /** Pages officielles lues. */
  sources: string[];
}

export function airportInfoOf(code: string | null | undefined, infos: readonly AirportInfo[]): AirportInfo | null {
  if (!code) return null;
  return infos.find((info) => info.code === code) ?? null;
}

/** Vrai s'il y a quelque chose d'utile à montrer pour rejoindre la ville (ou l'aéroport). */
export function hasAccessInfo(info: AirportInfo | null): boolean {
  return !!info && (info.transfers.length > 0 || !!info.taxi || !!info.rideHailing || !!info.carRental);
}
