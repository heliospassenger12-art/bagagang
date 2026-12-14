/**
 * Modèle de données d'Escale.
 *
 * Ces types décrivent les « tables » de l'app. Ils sont volontairement proches
 * d'un schéma SQL (voir supabase/schema.sql) pour que le passage au backend
 * réel ne demande pas de réécriture : une interface = une table,
 * `ownerId` = colonne owner_id, etc.
 *
 * Règles :
 * - Les montants sont des ENTIERS en unité mineure (centimes). Jamais de float.
 * - Les instants sont des chaînes ISO 8601 en UTC (`ISODateTime`).
 * - Les jours de calendrier sont des chaînes `YYYY-MM-DD` (`ISODate`).
 * - Les fichiers (photos, vidéos, billets) sont des chemins RELATIFS au dossier
 *   de l'app : le chemin absolu change à chaque réinstallation sur iOS.
 */

import type { PostcardDesign } from './postcards';

export type ID = string;
/** Instant UTC, ex. `2027-05-12T08:30:00.000Z` */
export type ISODateTime = string;
/** Jour de calendrier, ex. `2027-05-12` */
export type ISODate = string;
/** Code ISO 4217, ex. `EUR` */
export type CurrencyCode = string;
/** Fuseau IANA, ex. `Europe/Paris` */
export type TimeZone = string;

// ---------------------------------------------------------------------------
// Privé / partagé (principe transversal)
// ---------------------------------------------------------------------------

/**
 * - `private` : seul le propriétaire voit l'élément (valeur par défaut)
 * - `group`   : tous les participants du voyage le voient
 * - `custom`  : le propriétaire + les participants listés dans `sharedWith`
 */
export type Visibility = 'private' | 'group' | 'custom';

/** Colonnes portées par tout élément créé par un utilisateur. */
export interface Shareable {
  ownerId: ID;
  visibility: Visibility;
  /** Utilisé quand `visibility === 'custom'`. Le propriétaire est implicite. */
  sharedWith: ID[];
}

export interface BaseEntity {
  id: ID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// ---------------------------------------------------------------------------
// Utilisateurs et voyages
// ---------------------------------------------------------------------------

export interface User extends BaseEntity {
  name: string;
  /** Couleur d'avatar (hex). */
  color: string;
  /** `true` pour les faux voyageurs de démonstration. */
  isSimulated: boolean;
  /**
   * Numéro de téléphone (format international conseillé, ex. `+33612345678`), pour s'appeler entre
   * voyageurs (téléphone, FaceTime, WhatsApp). Facultatif ; vu des seuls participants de ses voyages.
   */
  phone?: string | null;
}

export type TripType = 'beach' | 'ski' | 'city' | 'weekend' | 'other';

/** Clés des illustrations embarquées (assets/images/covers). */
export type CoverKey = 'beach' | 'city' | 'mountain' | 'party' | 'nature' | 'food';

export interface Trip extends BaseEntity {
  name: string;
  destination: string;
  startDate: ISODate;
  endDate: ISODate;
  type: TripType;
  coverKey: CoverKey;
  baseCurrency: CurrencyCode;
  /** Fuseau de la destination, utilisé par défaut dans le planning. */
  timezone: TimeZone;
  memberIds: ID[];
  createdBy: ID;
}

// ---------------------------------------------------------------------------
// Listes (valise, to-do)
// ---------------------------------------------------------------------------

export type ChecklistKind = 'packing' | 'todo';

export type ChecklistCategory =
  | 'clothes'
  | 'toiletries'
  | 'documents'
  | 'electronics'
  | 'health'
  | 'gear'
  | 'tasks'
  | 'misc';

export interface Checklist extends BaseEntity, Shareable {
  tripId: ID;
  title: string;
  kind: ChecklistKind;
  /** Modèle d'origine (ex. `packing-beach`), pour information. */
  templateKey: string | null;
}

export interface ChecklistItem extends BaseEntity {
  checklistId: ID;
  tripId: ID;
  label: string;
  category: ChecklistCategory;
  quantity: number;
  done: boolean;
  /** Qui a coché (affiché sur les listes partagées). */
  doneBy: ID | null;
  doneAt: ISODateTime | null;
  addedBy: ID;
  sortIndex: number;
}

// ---------------------------------------------------------------------------
// Dépenses
// ---------------------------------------------------------------------------

export type SplitMode = 'equal' | 'shares' | 'amounts';

export type ExpenseCategory =
  | 'lodging'
  | 'transport'
  | 'food'
  | 'groceries'
  | 'activities'
  | 'shopping'
  | 'other';

export interface ExpenseShare {
  userId: ID;
  /** Part de ce participant, en unité mineure de la devise de la dépense. */
  amountMinor: number;
  /** Poids utilisé quand `splitMode === 'shares'` (ex. 2 parts). */
  weight: number;
}

/**
 * - `expense`    : une dépense (commune si visibility = 'group', perso si 'private')
 * - `settlement` : un remboursement entre deux participants (toujours 'group')
 */
export type ExpenseKind = 'expense' | 'settlement';

export interface Expense extends BaseEntity, Shareable {
  tripId: ID;
  kind: ExpenseKind;
  title: string;
  /** Montant total en unité mineure de `currency` (ex. centimes). */
  amountMinor: number;
  currency: CurrencyCode;
  /**
   * Taux figé à la création : 1 unité de `currency` = `rateToBase` unités de
   * la devise de base du voyage. Vaut 1 si les devises sont identiques.
   */
  rateToBase: number;
  paidBy: ID;
  splitMode: SplitMode;
  /** La somme des parts est toujours égale à `amountMinor`. */
  shares: ExpenseShare[];
  category: ExpenseCategory;
  date: ISODate;
  note: string;
}

// ---------------------------------------------------------------------------
// Albums et médias
// ---------------------------------------------------------------------------

export interface Album extends BaseEntity, Shareable {
  tripId: ID;
  name: string;
  description: string;
  /** Média choisi comme couverture, sinon on utilise `coverKey`. */
  coverMediaId: ID | null;
  coverKey: CoverKey;
}

export type MediaKind = 'photo' | 'video';

/**
 * Un média hérite de la visibilité de son album : il n'a pas de visibilité
 * propre. Dans un album partagé, chaque participant peut ajouter ses médias.
 */
export interface MediaItem extends BaseEntity {
  tripId: ID;
  albumId: ID;
  kind: MediaKind;
  /** Chemin relatif au dossier médias de l'app (voir services/files). */
  file: string;
  /** Miniature (vidéos), chemin relatif. */
  thumbnailFile: string | null;
  width: number;
  height: number;
  durationMs: number | null;
  sizeBytes: number | null;
  authorId: ID;
  takenAt: ISODateTime;
  /** Utilisateurs qui ont mis ce média en favori. */
  favoriteBy: ID[];
}

// ---------------------------------------------------------------------------
// Chat de groupe (partagé d'office avec tous les participants)
// ---------------------------------------------------------------------------

export type MessageKind = 'text' | 'photo' | 'video' | 'attachment' | 'system';
export type MessageStatus = 'pending' | 'sent' | 'failed';

/** Élément de l'app partagé dans le chat. */
export interface ChatAttachment {
  type: 'expense' | 'ticket' | 'checklist' | 'album' | 'planEvent';
  refId: ID;
}

export interface ChatMessage extends BaseEntity {
  tripId: ID;
  senderId: ID;
  kind: MessageKind;
  text: string;
  /** Photo ou vidéo jointe, chemin relatif. */
  mediaFile: string | null;
  mediaThumbnailFile: string | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
  durationMs: number | null;
  replyToId: ID | null;
  /** emoji -> utilisateurs ayant réagi */
  reactions: Record<string, ID[]>;
  readBy: ID[];
  status: MessageStatus;
  attachment: ChatAttachment | null;
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

export type PlanEventType =
  | 'flight'
  | 'train'
  | 'bus'
  | 'car'
  | 'boat'
  | 'lodging'
  | 'activity'
  | 'other';

export interface Reminder {
  id: ID;
  /** Minutes avant le début de l'événement. */
  offsetMinutes: number;
  label: string;
}

export interface PlanEvent extends BaseEntity, Shareable {
  tripId: ID;
  type: PlanEventType;
  title: string;
  startsAt: ISODateTime;
  startTimezone: TimeZone;
  endsAt: ISODateTime | null;
  endTimezone: TimeZone | null;
  location: string;
  endLocation: string;
  /** N° de vol, de train ou de réservation. */
  reference: string;
  notes: string;
  /** Billet d'origine si l'événement vient d'un billet. */
  ticketId: ID | null;
  reminders: Reminder[];
  /**
   * Point GPS du lieu (du DÉPART pour un transport), en degrés décimaux. Absent ou `null` tant que
   * l'étape n'a pas été placée sur la carte de l'itinéraire. Les deux valeurs vont toujours ensemble.
   */
  latitude?: number | null;
  longitude?: number | null;
  /** Point GPS de l'arrivée (transports uniquement). */
  endLatitude?: number | null;
  endLongitude?: number | null;
}

// ---------------------------------------------------------------------------
// Billets
// ---------------------------------------------------------------------------

export type TicketType = 'flight' | 'train' | 'bus' | 'boat' | 'concert' | 'hotel' | 'other';
export type TicketFileKind = 'pdf' | 'image' | 'pkpass';

export interface TicketBarcode {
  /** Ex. `qr`, `aztec`, `pdf417`. */
  format: string;
  value: string;
}

export interface Ticket extends BaseEntity, Shareable {
  tripId: ID;
  type: TicketType;
  title: string;
  /** Fichier importé (PDF, image, .pkpass), chemin relatif. */
  file: string | null;
  fileKind: TicketFileKind | null;
  fileName: string;
  barcode: TicketBarcode | null;
  startsAt: ISODateTime | null;
  timezone: TimeZone | null;
  location: string;
  reference: string;
  seat: string;
  passengerName: string;
  notes: string;
  /** Événement du planning créé à partir de ce billet. */
  planEventId: ID | null;
}

// ---------------------------------------------------------------------------
// Cartes postales
// ---------------------------------------------------------------------------

/** Par où la carte est sortie de l'app. */
export type PostcardSendChannel = 'message' | 'share' | 'print' | 'photos';

/**
 * Trace d'un envoi. On ne garde PAS le numéro de téléphone du destinataire :
 * seulement le prénom affiché, le moyen et la date.
 */
export interface PostcardSend {
  id: ID;
  recipientName: string;
  channel: PostcardSendChannel;
  sentAt: ISODateTime;
}

/** Une carte postale numérique : privée par défaut, comme tout ce que l'on crée. */
export interface Postcard extends BaseEntity, Shareable {
  tripId: ID;
  title: string;
  /** Description complète et modifiable de la carte (recto et verso), voir `domain/postcards.ts`. */
  design: PostcardDesign;
  /** Images finales (recto, verso), chemins relatifs. `null` tant que la carte n'a pas été finalisée. */
  frontFile: string | null;
  backFile: string | null;
  sends: PostcardSend[];
}

// ---------------------------------------------------------------------------
// Mini-montages vidéo (préparés dans Escale, montés dans CapCut)
// ---------------------------------------------------------------------------

/** `draft` : sélection en cours · `exported` : médias envoyés vers Photos pour CapCut · `done` : vidéo finale rapportée. */
export type MontageStatus = 'draft' | 'exported' | 'done';
export type MontageFormat = '9:16' | '1:1' | '16:9';

export interface Montage extends BaseEntity, Shareable {
  tripId: ID;
  title: string;
  /** Médias choisis dans les albums, dans l'ordre du montage. */
  mediaIds: ID[];
  format: MontageFormat;
  /** Texte du carton de titre (ex. « Rome · janvier 2027 »). */
  intro: string;
  status: MontageStatus;
  exportedAt: ISODateTime | null;
  /**
   * Nom de l'album créé dans l'app Photos lors du dernier envoi (« Escale – Souvenirs de Rome »).
   * Absent ou `null` : pas encore envoyé, ou médias enregistrés dans Photos SANS album dédié.
   */
  exportAlbumName?: string | null;
  /** Vidéo terminée, rapportée depuis la photothèque (chemins relatifs). */
  resultFile: string | null;
  resultThumbnailFile: string | null;
  resultDurationMs: number | null;
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

/** Toutes les tables synchronisables de l'app. */
export interface Tables {
  users: User;
  trips: Trip;
  checklists: Checklist;
  checklistItems: ChecklistItem;
  expenses: Expense;
  albums: Album;
  media: MediaItem;
  messages: ChatMessage;
  planEvents: PlanEvent;
  tickets: Ticket;
  postcards: Postcard;
  montages: Montage;
}

export type TableName = keyof Tables;
