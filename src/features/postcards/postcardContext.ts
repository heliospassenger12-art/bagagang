/**
 * Ce que l'on sait du voyage pour pré-remplir une carte (destination, dates, prénom), et les
 * adresses des écrans des cartes postales.
 */
import { fromPlace } from '@/data/destinations';
import { shortPlaceName } from '@/domain/placeNames';
import type { TemplateContext } from '@/domain/postcardTemplates';
import { isRoadTrip, routeSummary } from '@/domain/roadTrip';
import type { ID, Trip, User } from '@/domain/types';
import { t } from '@/i18n';

/** Ce qui tient sur UNE ligne au recto d'une carte (`fitTextLayerSize`). */
const TITLE_MAX = 28;

/** « mai 2027 » et « 12.05.2027 » à partir d'un jour `YYYY-MM-DD` (chaînes vides si la date est illisible). */
function dateLabels(iso: string): { dateLabel: string; dayLabel: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!match) return { dateLabel: '', dayLabel: '' };
  const months = t('postcards.context.months').split('|');
  const month = months[Number(match[2]) - 1];
  return {
    dateLabel: month ? `${month} ${match[1]}` : match[1],
    dayLabel: `${match[3]}.${match[2]}.${match[1]}`,
  };
}

/** Textes de pré-remplissage d'une carte pour ce voyage et cette personne. */
export function templateContextFor(trip: Trip, me: User): TemplateContext {
  // Road trip : toutes les étapes si elles tiennent, sinon la première et la dernière. Une ville : son nom entier, sans ce qui la précise.
  const destination = isRoadTrip(trip.destination) ? routeSummary(trip.destination, TITLE_MAX) : shortPlaceName(trip.destination || trip.name || '');
  const from = fromPlace(destination);
  const { dateLabel, dayLabel } = dateLabels(trip.startDate);
  return {
    destination,
    dateLabel,
    dayLabel,
    name: me.name.trim(),
    // « Bons baisers d’ » au-dessus de « Italie » ; « Bons baisers » au-dessus de « Le Havre ».
    lead: destination ? t('postcards.context.greeting', { from: from.endsWith(destination) ? from.slice(0, -destination.length).trim() : '' }).trim() : '',
    greeting: destination ? t('postcards.context.greeting', { from }) : t('postcards.context.greetingNoPlace'),
    closing: t('postcards.context.closing'),
    stampValue: t('postcards.context.stampValue'),
  };
}

/** Titre proposé pour une nouvelle carte. */
export function defaultPostcardTitle(trip: Trip): string {
  const from = fromPlace(trip.destination, TITLE_MAX);
  return from ? t('postcards.context.defaultTitle', { from }) : t('postcards.context.defaultTitleNoPlace');
}

export function postcardsPath(tripId: ID): string {
  return `/trip/${tripId}/postcards`;
}

/** Écran « Nouvelle carte ». `mediaId` : photo d'album à placer d'office sur la carte. */
export function newPostcardPath(tripId: ID, mediaId?: ID): string {
  return mediaId ? `/trip/${tripId}/postcards/new?mediaId=${encodeURIComponent(mediaId)}` : `/trip/${tripId}/postcards/new`;
}

/** Fiche d'une carte : la regarder, l'envoyer, l'imprimer. */
export function postcardPath(tripId: ID, postcardId: ID): string {
  return `/trip/${tripId}/postcards/${postcardId}`;
}

export function editPostcardPath(tripId: ID, postcardId: ID): string {
  return `/trip/${tripId}/postcards/${postcardId}/edit`;
}
