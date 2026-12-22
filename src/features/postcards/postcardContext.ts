/**
 * Ce que l'on sait du voyage pour pré-remplir une carte (destination, dates, prénom), et les
 * adresses des écrans des cartes postales.
 */
import type { TemplateContext } from '@/domain/postcardTemplates';
import type { ID, Trip, User } from '@/domain/types';
import { t } from '@/i18n';
import { routeLabel } from '@/domain/roadTrip';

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
  const destination = (routeLabel(trip.destination) || trip.name || '').trim();
  const { dateLabel, dayLabel } = dateLabels(trip.startDate);
  return {
    destination,
    dateLabel,
    dayLabel,
    name: me.name.trim(),
    lead: destination ? t('postcards.context.lead') : '',
    greeting: destination ? t('postcards.context.greeting', { destination }) : t('postcards.context.greetingNoPlace'),
    closing: t('postcards.context.closing'),
    stampValue: t('postcards.context.stampValue'),
  };
}

/** Titre proposé pour une nouvelle carte. */
export function defaultPostcardTitle(trip: Trip): string {
  const destination = routeLabel(trip.destination || '').trim();
  return destination ? t('postcards.context.defaultTitle', { destination }) : t('postcards.context.defaultTitleNoPlace');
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
