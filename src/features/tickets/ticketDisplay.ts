/** Icônes et libellés des billets (petites aides partagées par leurs écrans). */
import type { TicketFileKind, TicketType } from '@/domain/types';
import { t, type TKey } from '@/i18n';
import type { IconName } from '@/ui';

export const TICKET_TYPE_ICONS: Record<TicketType, IconName> = {
  flight: 'airplane-outline',
  train: 'train-outline',
  bus: 'bus-outline',
  boat: 'boat-outline',
  concert: 'musical-notes-outline',
  hotel: 'bed-outline',
  other: 'ticket-outline',
};

const TYPE_LABELS: Record<TicketType, TKey> = {
  flight: 'tickets.types.flight',
  train: 'tickets.types.train',
  bus: 'tickets.types.bus',
  boat: 'tickets.types.boat',
  concert: 'tickets.types.concert',
  hotel: 'tickets.types.hotel',
  other: 'tickets.types.other',
};

export function ticketTypeLabel(type: TicketType): string {
  return t(TYPE_LABELS[type]);
}

export const FILE_KIND_ICONS: Record<TicketFileKind, IconName> = {
  pdf: 'document-text-outline',
  image: 'image-outline',
  pkpass: 'wallet-outline',
};

const FILE_KIND_LABELS: Record<TicketFileKind, TKey> = {
  pdf: 'tickets.fileKinds.pdf',
  image: 'tickets.fileKinds.image',
  pkpass: 'tickets.fileKinds.pkpass',
};

export function fileKindLabel(kind: TicketFileKind): string {
  return t(FILE_KIND_LABELS[kind]);
}
