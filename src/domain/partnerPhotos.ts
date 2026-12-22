/**
 * Photos de photographes partenaires. Un photographe autorise PAR ÉCRIT BagaGang à montrer
 * certaines de ses photos, pour une durée définie (modèle : docs/legal/CONTRAT-PHOTOGRAPHE.md).
 * Sa photo remplace alors la photo libre de Wikimedia Commons pour la destination visée, avec
 * son nom à côté. Hors des dates de la licence elle n'est plus montrée : l'app revient toute
 * seule à la photo libre. Une photo partenaire ne change JAMAIS le classement ni les étoiles.
 *
 * Logique pure (aucun import React/Expo), testée dans partnerPhotos.test.ts.
 */
import type { InspirationTheme } from './inspiration';
import { PARTNER_PHOTO_LICENSE, type PlacePhoto } from './placePhotos';
import type { ISODate } from './types';

export interface PartnerPhoto {
  /** Ce que la photo illustre : `id` d'une destination de « Où partir ? », ou `theme:<clé>` pour la couverture d'une envie. */
  targetId: string;
  /** Image en https, hébergée HORS du dépôt public du code (voir docs/legal/MONETISATION-ET-REGLES.md). */
  url: string;
  width: number;
  height: number;
  /** Nom à créditer, écrit comme le photographe le demande. */
  author: string;
  /** Page choisie par le photographe (son site, son Instagram…), en https. */
  link: string;
  /** Licence signée : premier et dernier jour, inclus. */
  from: ISODate;
  until: ISODate;
}

const MAX_NAME = 60;

function isUsable(photo: PartnerPhoto): boolean {
  const name = photo.author.trim();
  return (
    photo.url.startsWith('https://') &&
    photo.link.startsWith('https://') &&
    name.length > 0 &&
    name.length <= MAX_NAME &&
    photo.width > 0 &&
    photo.height > 0
  );
}

/** La licence court aujourd'hui (et la fiche est complète : image et lien en https, nom présent). */
export function isPartnerPhotoActive(photo: PartnerPhoto, today: ISODate): boolean {
  return isUsable(photo) && photo.from <= today && today <= photo.until;
}

/** La photo, sous la forme que les écrans savent déjà montrer et créditer. */
export function partnerPlacePhoto(photo: PartnerPhoto): PlacePhoto {
  return {
    url: photo.url,
    width: photo.width,
    height: photo.height,
    author: photo.author.trim(),
    license: PARTNER_PHOTO_LICENSE,
    pageUrl: photo.link,
    partner: true,
  };
}

/**
 * Les envies de « Où partir ? », avec la photo du photographe partenaire là où une licence court.
 * Sans photo partenaire en cours, la liste revient telle quelle.
 */
export function withPartnerPhotos(
  themes: readonly InspirationTheme[],
  photos: readonly PartnerPhoto[],
  today: ISODate,
): readonly InspirationTheme[] {
  const active = new Map<string, PlacePhoto>();
  for (const photo of photos) {
    if (isPartnerPhotoActive(photo, today) && !active.has(photo.targetId)) active.set(photo.targetId, partnerPlacePhoto(photo));
  }
  if (active.size === 0) return themes;
  return themes.map((theme) => ({
    ...theme,
    cover: active.get(`theme:${theme.key}`) ?? theme.cover,
    destinations: theme.destinations.map((destination) => {
      const photo = active.get(destination.id);
      return photo ? { ...destination, photo } : destination;
    }),
  }));
}

/** Photographes dont une licence court aujourd'hui (une ligne par nom), pour la page de transparence. */
export function partnerPhotographers(photos: readonly PartnerPhoto[], today: ISODate): { name: string; link: string }[] {
  const seen = new Map<string, { name: string; link: string }>();
  for (const photo of photos) {
    const name = photo.author.trim();
    if (isPartnerPhotoActive(photo, today) && !seen.has(name)) seen.set(name, { name, link: photo.link });
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
