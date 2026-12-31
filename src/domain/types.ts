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

import type { Journey, JourneySource } from './journey';
import type { Place, PlaceKind } from './places';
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
  /**
   * Identifiant PayPal.Me (ex. `camille`), pour être remboursé en un toucher. Facultatif ; mêmes règles
   * que le numéro : vu des seuls participants de ses voyages, modifié par soi (ou pour un voyageur simulé).
   */
  paypalMe?: string | null;
  /** Nom de famille (facultatif). Mêmes règles que le numéro : vu des seuls compagnons de voyage. */
  lastName?: string | null;
  /**
   * Adresse e-mail (facultative, en minuscules). Mêmes règles que le numéro. Pas encore vérifiée :
   * elle servira à se connecter quand les comptes arriveront.
   */
  email?: string | null;
  /**
   * Avatar dessiné par la personne (facultatif) : sa « recette » (`src/domain/avatar/`), jamais une image. Mêmes règles que
   * le numéro. En ligne, il n'existe que chiffré, dans sa carte (`trip_cards`) : la table `users` n'a pas cette colonne.
   */
  avatar?: string | null;
}

/**
 * Fiche personnelle PRIVÉE (lue par la personne seule) : ce qu'elle règle une fois pour tous ses
 * voyages. Une ligne par personne au plus. Voir `src/domain/profile.ts`.
 */
export interface UserProfile extends BaseEntity {
  userId: ID;
  /** Devise habituelle, proposée pour chaque nouveau voyage. */
  homeCurrency: CurrencyCode | null;
  /** Goûts par défaut, repris dans chaque voyage tant qu'on ne les y change pas. */
  themes: InterestTheme[];
  /** Point de départ habituel (« Maison ») pour « Aller à l'aéroport ». Latitude et longitude vont ensemble. */
  homeLabel?: string | null;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  /** Voiture : consommation (litres aux 100 km) et dernier prix du litre saisi (centimes). */
  carConsumptionL100?: number | null;
  fuelPriceMinor?: number | null;
  /** « Je connais le trajet » : ne plus proposer « Aller à l'aéroport » sur les vols. */
  airportAccessOff?: boolean | null;
  /**
   * Mon budget de chaque voyage, pour moi seul : le montrer au gang en pose une copie dans `TripInterests.budget`.
   * Ne voyage que sous scellé (`SEALED_ONLY`) ; vide après un effacement, absent s'il n'y en a jamais eu.
   */
  tripBudgets?: Record<ID, TripBudget>;
}

export type TripType = 'beach' | 'boat' | 'ski' | 'trek' | 'city' | 'weekend' | 'other';

/** Clés des illustrations embarquées (assets/images/covers). */
export type CoverKey = 'beach' | 'city' | 'mountain' | 'party' | 'nature' | 'food';

export interface Trip extends BaseEntity {
  name: string;
  destination: string;
  startDate: ISODate;
  /** Dernier jour du voyage ; sans retour prévu (`oneWay`), fin de la période à organiser (voir src/domain/oneWay.ts). */
  endDate: ISODate;
  /** Aller simple : pas de retour prévu. Ne jamais montrer `endDate` ni une durée. */
  oneWay?: boolean;
  type: TripType;
  coverKey: CoverKey;
  baseCurrency: CurrencyCode;
  /** Fuseau de la destination, utilisé par défaut dans le planning. */
  timezone: TimeZone;
  memberIds: ID[];
  createdBy: ID;
  /**
   * « Comment vous déplacez-vous ? » (choisi par le créateur du voyage) :
   * - absent ou `ideas` : l'app propose des idées de transport sur place (Uber, métro, trottinettes…) ;
   * - `own` : le groupe a son propre véhicule, l'app ne propose RIEN (voir src/domain/transport.ts).
   */
  mobility?: TripMobility;
  /**
   * « Personnes prévues » : prénoms (ou surnoms) que le créateur donne pour ceux qui n'ont pas encore
   * rejoint le voyage. Ils comptent dans le nombre de personnes (budget estimé, matériel commun) ;
   * en rejoignant avec le lien, on peut dire « C'est moi » et la place disparaît. Seul le créateur
   * modifie la liste (`setPlannedGuests`). Absent : aucune.
   */
  plannedGuests?: PlannedGuest[];
}

export interface PlannedGuest {
  id: ID;
  name: string;
}

/** Façon de se déplacer pendant le voyage. */
export type TripMobility = 'ideas' | 'own';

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
  /**
   * Amis sans l'app cités par la dépense (`paidBy` ou `shares`, voir `domain/expensePeople.ts`) : leur prénom
   * reste lisible s'ils quittent la liste des personnes prévues. Absent : aucun.
   * Ce champ et les deux suivants ne voyagent que sous scellé (`SEALED_ONLY`) : la base ne les connaît pas.
   */
  guests?: PlannedGuest[];
  /** Dernière personne qui a modifié la dépense commune, et quand. Absents : jamais modifiée. */
  editedBy?: ID;
  editedAt?: ISODateTime;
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

/** Élément de l'app partagé dans le chat : une RÉFÉRENCE, relue à chaque affichage. */
export interface ItemAttachment {
  type: 'expense' | 'ticket' | 'checklist' | 'album' | 'planEvent';
  refId: ID;
}

/** Trajet montré au gang (« Qui est en route ? », voir `journey.ts`). */
export interface JourneyAttachment {
  type: 'journey';
  /** L'événement ou le billet d'où il vient ; un identifiant neuf pour un trajet en voiture. */
  refId: ID;
  journey: Journey;
  source?: JourneySource;
}

/** Lieu d'Explorer envoyé au gang, avec sa fiche (voir `sharedPlace.ts`). */
export interface PlaceAttachment {
  type: 'place';
  /** Identifiant du lieu (`Place.id`). */
  refId: string;
  place: Place;
}

export type ChatAttachment = ItemAttachment | JourneyAttachment | PlaceAttachment;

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
  /**
   * « Qui y va ? » (distinct de la visibilité, qui dit qui VOIT l'événement) :
   * - absent : tous ceux qui voient l'événement (événements créés avant cette option) ;
   * - `all` : tout le groupe ; `subgroup` : les membres de `attendeeSubgroupId` (avec une copie de
   *   ses membres dans `attendeeIds`, pour ceux qui voient l'événement mais pas le sous-groupe) ;
   * - `people` : les personnes de `attendeeIds`.
   * Quelqu'un qui ne voit pas l'événement n'y « va » jamais (voir `attendeesOf`, src/domain/subgroups.ts).
   */
  attendeeMode?: AttendeeMode;
  attendeeSubgroupId?: ID | null;
  attendeeIds?: ID[];
  /** Dernier changement de jour ou d'heure : par qui, quand, et le début montré juste avant (`null` : personne ne l'avait vu). */
  movedBy?: ID | null;
  movedAt?: ISODateTime | null;
  movedFrom?: ISODateTime | null;
  /** Ce que chacun dit LUI-MÊME de l'étape (`stepVoices.ts`). Sur ce téléphone ; en ligne, dans la carte scellée de chacun. */
  voices?: Record<ID, StepVoice>;
  /** L'horaire écrit par l'auteur, quand celui qu'on montre vient d'un autre. Sur ce téléphone seulement. */
  authored?: StepTimes;
  /**
   * Quand ce téléphone a appris le dernier changement d'heure (fait sans réseau, il arrive parfois bien plus tard).
   * `null` : l'étape est arrivée avec lui, personne ici ne l'avait vue à l'ancienne heure.
   */
  heardAt?: ISODateTime | null;
}

/** L'horaire d'une étape, et d'où il vient. */
export interface StepTimes {
  startsAt: ISODateTime;
  endsAt: ISODateTime | null;
  movedBy: ID | null;
  movedAt: ISODateTime | null;
  movedFrom: ISODateTime | null;
}

export interface StepVoice {
  /** « J'y vais » ou « Je n'y vais pas », et quand la personne l'a dit. */
  answer?: { going: boolean; at: ISODateTime };
  move?: StepMove;
}

/** Un autre jour ou une autre heure pour l'étape de quelqu'un d'autre. La durée reste celle de l'auteur. */
export interface StepMove {
  startsAt: ISODateTime;
  /** Le début écrit par l'auteur à ce moment-là : s'il en change ensuite, le sien compte. */
  base: ISODateTime;
  /** Le début montré juste avant (« 20:00 → 21:00 »). */
  from: ISODateTime;
  at: ISODateTime;
}

export type AttendeeMode = 'all' | 'subgroup' | 'people';

/** Couleur d'un sous-groupe (traduite en couleur du thème par l'écran, en clair comme en sombre). */
export type SubgroupColor = 'coral' | 'violet' | 'green' | 'amber' | 'blue';

/**
 * Sous-groupe nommé d'un voyage (« Les garçons », « Équipe marché ») : chacun peut avoir son
 * propre programme. Visible SEULEMENT de son créateur et de ses membres (`canSeeSubgroup`,
 * src/domain/subgroups.ts) ; seul son créateur le renomme, change ses membres ou le supprime.
 * Si le créateur quitte le voyage, le sous-groupe passe à un membre restant.
 */
export interface Subgroup extends BaseEntity {
  tripId: ID;
  name: string;
  /** Participants du voyage membres du sous-groupe. */
  memberIds: ID[];
  color: SubgroupColor;
  createdBy: ID;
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
   * Nom de l'album créé dans l'app Photos lors du dernier envoi (« BagaGang – Souvenirs de Rome »).
   * Absent ou `null` : pas encore envoyé, ou médias enregistrés dans Photos SANS album dédié.
   */
  exportAlbumName?: string | null;
  /** Vidéo terminée, rapportée depuis la photothèque (chemins relatifs). */
  resultFile: string | null;
  resultThumbnailFile: string | null;
  resultDurationMs: number | null;
  /**
   * Réglages du montage JOUÉ DANS ESCALE (style, musique, transitions, effets, textes).
   * Absent sur un ancien montage : toujours lu avec `normalizeMontageEdit` (src/domain/montageEdit.ts).
   */
  edit?: MontageEdit;
}

/** Passage d'un média au suivant dans le montage joué dans Escale (`mix` : variées, en alternance). */
export type MontageTransitionId =
  | 'none'
  | 'mix'
  | 'fade'
  | 'fadeBlack'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'zoom'
  | 'rotate'
  | 'blur'
  | 'wipe'
  | 'curtain'
  | 'cube';
/** Filtre de couleur du montage (mêmes matrices que les cartes postales). */
export type MontageFilterId = 'none' | 'mono' | 'sepia' | 'vintage' | 'warm' | 'cool' | 'vivid';
/** Styles prêts à l'emploi ; `null` dans `MontageEdit.styleId` = réglages personnalisés. */
export type MontageStyleId = 'soft' | 'energetic' | 'cinema' | 'retro';

/** Réglages propres à un média du montage (tout est facultatif : sinon, le réglage général). */
export interface MontageClipEdit {
  /** Transition pour ARRIVER sur ce média ; `null` = transition générale. */
  transition: MontageTransitionId | null;
  /** Légende écrite en bas du média ('' = aucune). */
  caption: string;
  /** Temps de passage d'une photo, en millisecondes ; `null` = durée générale. */
  durationMs: number | null;
}

export interface MontageEdit {
  styleId: MontageStyleId | null;
  /** Temps de passage d'une photo, en millisecondes. */
  photoDurationMs: number;
  transition: MontageTransitionId;
  /** Durée d'une transition, en millisecondes. */
  transitionMs: number;
  filter: MontageFilterId;
  /** Zoom et glissement lents sur les photos (effet « Ken Burns »). */
  kenBurns: boolean;
  vignette: boolean;
  grain: boolean;
  /** Bandes noires en haut et en bas, façon cinéma. */
  letterbox: boolean;
  /** Carton de titre au début (texte : `Montage.intro`, sinon le titre). */
  titleCard: boolean;
  /** Légendes des médias affichées. */
  captions: boolean;
  /** Générique de fin (titre, participants, dates du voyage). */
  endCredits: boolean;
  /** Phrase libre ajoutée au générique ('' = aucune). */
  endCreditsText: string;
  /** Morceau du catalogue (`src/domain/montageMusic.ts`) ; `null` = aucune musique. */
  musicId: string | null;
  /** Volume de la musique, de 0 à 1. */
  musicVolume: number;
  musicFadeIn: boolean;
  musicFadeOut: boolean;
  /** Son des vidéos joué (la musique baisse alors pendant les vidéos). */
  videoSound: boolean;
  /**
   * Réglages par média, rangés par identifiant de média. ATTENTION : comme tout `edit`, ce champ est
   * LISIBLE PAR TOUS CEUX QUI VOIENT LE MONTAGE (une seule ligne partagée). On n'y garde donc que les
   * médias du montage (`normalizeMontageEdit`), et l'affichage ne lit que ceux que la personne voit
   * (`buildPlayback`) : jamais la légende d'un média qu'elle n'a pas le droit de voir.
   * La dernière sélection pour CapCut, elle, n'est PAS ici : elle reste sur le téléphone de
   * l'auteur (`capcutSelectionByMontage`, src/data/session.ts).
   */
  clips: Record<ID, MontageClipEdit>;
}

// ---------------------------------------------------------------------------
// Centres d'intérêt et envies (« Découvrir » : activités proches de la vôtre)
// ---------------------------------------------------------------------------

/** Thème qu'un voyageur aime (musées, plats typiques…). Libellés et icônes : src/domain/interests.ts. */
export type InterestTheme =
  | 'museums'
  | 'monuments'
  | 'history'
  | 'art'
  | 'localFood'
  | 'streetFood'
  | 'cafes'
  | 'nightlife'
  | 'shopping'
  | 'markets'
  | 'nature'
  | 'beaches'
  | 'water'
  | 'viewpoints'
  | 'sport'
  | 'family'
  | 'funParks'
  | 'games'
  | 'thrills'
  | 'fitness'
  | 'snow'
  | 'wellness'
  | 'photo'
  | 'localCulture';

/** Lieu incontournable d'une personne (« Je veux absolument voir le Colisée »). */
export interface WishPlace {
  /** Lieu du catalogue Escale (`rome-colosseum`) ou d'OpenStreetMap (`osm:node/123`). */
  placeId: string;
  name: string;
  latitude: number;
  longitude: number;
  addedAt: ISODateTime;
  /** « Incontournable » : la personne y tient absolument. Limité à un par jour de voyage (`mustQuota`). */
  must?: boolean;
  /** Genre du lieu : la fiche s'ouvre ainsi chez qui ne l'a jamais chargé. Absent : envie d'une ancienne version. */
  kind?: PlaceKind;
}

/**
 * Envie écrite en vrac, sans lieu précis (« Manger des fruits de mer », « Voir un concert »).
 * Deux personnes qui écrivent la même envie (même `key`) comptent pour une envie à deux voix.
 */
export interface WishIdea {
  /** Texte en minuscules, sans accents ni ponctuation (`ideaKey`, src/domain/wishes.ts). */
  key: string;
  title: string;
  /** `true` : se fait dehors (mieux par beau temps) ; `false` : à l'abri ; `null` : on ne sait pas. */
  outdoor: boolean | null;
  addedAt: ISODateTime;
}

/**
 * Centres d'intérêt et envies d'UN participant pour UN voyage (une ligne par personne et par voyage,
 * `ownerId` = la personne). Privé par défaut : le groupe ne les voit (et ne les compte dans l'accord
 * du groupe) que si la personne les partage.
 */
export interface TripInterests extends BaseEntity, Shareable {
  tripId: ID;
  themes: InterestTheme[];
  wishes: WishPlace[];
  /** Envies écrites en vrac (absent sur les lignes d'avant cette fonction : lire avec `?? []`). */
  ideas?: WishIdea[];
  /**
   * « Pourquoi pas » : lieux que la personne n'aurait pas choisis mais qu'elle veut bien faire pour le groupe.
   * Ce ne sont PAS des envies (absent sur les anciennes lignes : lire avec `?? []`). Même partage que les goûts.
   */
  maybes?: WishPlace[];
  /**
   * Budget que la personne MONTRE au gang (`shareMyBudget`) ; `null` ou absent : elle n'en montre pas. Partager ses envies
   * ne le remplit jamais. Son budget privé est dans sa fiche (`UserProfile.tripBudgets`).
   */
  budget?: TripBudget | null;
}

/**
 * Budget d'UNE personne pour tout le séjour sur place (logement, repas, activités, sorties ; pas le trajet
 * aller-retour), dans la devise du voyage, en centimes. Chaque borne est facultative.
 */
export interface TripBudget {
  minMinor: number | null;
  maxMinor: number | null;
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

/** Toutes les tables synchronisables de l'app. */
export interface Tables {
  users: User;
  profiles: UserProfile;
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
  subgroups: Subgroup;
  tripInterests: TripInterests;
}

export type TableName = keyof Tables;
