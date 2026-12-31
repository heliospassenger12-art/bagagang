/**
 * État de la synchronisation, gardé sur le téléphone (jamais envoyé au serveur) :
 * compte relié, voyages en ligne, changements en attente d'envoi et « curseurs »
 * (jusqu'où l'on a déjà lu les nouveautés de chaque table).
 *
 * Seul `src/services/sync/` et `src/services/account.ts` l'écrivent.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AccountDevice } from '@/domain/devices';
import type { InviteCard } from '@/domain/inviteCard';
import type { OldKey } from '@/domain/keyBoxes';
import type { OutboxEntry } from '@/domain/sync';
import type { ID, ISODateTime } from '@/domain/types';

import { debouncedStorage } from './storage';

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'error';

export interface SyncState {
  /** Identifiant du compte connecté (= identifiant de la personne dans l'app), sinon `null`. */
  accountUserId: ID | null;
  accountEmail: string | null;
  /**
   * Compte auquel ce téléphone a été relié une fois. Il reste après une déconnexion : les voyages en
   * ligne gardés sur le téléphone appartiennent à ce compte, on refuse donc d'en relier un autre.
   */
  linkedUserId: ID | null;
  /** Voyages partagés en ligne (les autres restent sur ce téléphone seulement). */
  onlineTripIds: ID[];
  /** Participants de chaque voyage tels que le serveur les connaissait au dernier passage. */
  knownMembers: Record<ID, ID[]>;
  /** Fichiers déjà déposés dans le stockage en ligne (chemins `<voyage>/<dossier>/<fichier>`). */
  uploadedFiles: string[];
  /** Parmi eux, ceux que le serveur a refusés (trop lourds…) : ils restent sur cet appareil, et l'album le dit. */
  refusedFiles: string[];
  /** Augmente à chaque fichier reçu d'un autre téléphone (les images se rechargent). */
  filesVersion: number;
  /**
   * Adresse pour laquelle CET appareil a demandé un e-mail de connexion, et quand. Un lien de
   * connexion pour une autre adresse (fabriqué par quelqu'un d'autre) demande une confirmation.
   */
  pendingLogin: { email: string; at: ISODateTime } | null;
  /** Code d'invitation reçu par lien, gardé pendant l'accueil et la connexion. */
  pendingInviteCode: string | null;
  /** Clé reçue avec ce code (fin du lien d'invitation, `#k=…`) : elle ouvre le voyage chiffré. */
  pendingInviteKey: string | null;
  /** Ce que ce lien annonçait (qui invite, quel voyage) : montré avant la connexion, jamais cru sur parole. */
  pendingInviteCard: InviteCard | null;
  /** Lien d'invitation en cours de mes voyages : on le retrouve en revenant sur « Inviter ». */
  invites: Record<ID, TripInvite>;
  /** La base sait garder des voyages chiffrés (vu au moins une fois) : on ne met plus rien de neuf en clair. */
  sealing: boolean;
  /** Clé de chaque voyage chiffré. Un voyage présent ici n'est JAMAIS relu ni envoyé en clair. */
  tripKeys: Record<ID, string>;
  /** Combien de fois la clé d'un voyage a changé (absent : jamais), d'après la clé gardée ici. */
  tripEpochs: Record<ID, number>;
  /** Les clés d'avant, de la plus récente à la plus ancienne : elles servent seulement à LIRE. */
  tripOldKeys: Record<ID, OldKey[]>;
  /** Voyages dont la clé a changé sans que cet appareil puisse suivre : il faut un nouveau lien. */
  strandedTripIds: ID[];
  /** Clé changée ici, voyage pas encore relu en entier avec elle (repris jusqu'à réussite). */
  rereadTripIds: ID[];
  /** Nouvelle clé en attente : participants qui doivent d'abord ouvrir BagaGang (vu du créateur). */
  keyWaitsFor: Record<ID, ID[]>;
  /** Personnes qui viennent de rejoindre un de mes voyages, à montrer jusqu'à ce qu'on ait dit « Vu ». */
  arrivals: { tripId: ID; userId: ID }[];
  /** « C'est moi » : la place de personne prévue que j'ai prise dans chaque voyage (ses dépenses me reviennent). */
  guestPlaces: Record<ID, ID>;
  /** Appareils déjà vus connectés à mon compte (`null` : première lecture pas encore faite). */
  knownDeviceIds: string[] | null;
  /** Appareils connectés depuis, à montrer. */
  newDevices: AccountDevice[];
  /** Mes partages de position en cours DEPUIS CET APPAREIL : voyage → personne → heure de fin. */
  positionShares: Record<ID, Record<ID, ISODateTime>>;
  /** Partages arrêtés sans réseau : à effacer du serveur dès que possible (`null` : partout, ou avec tous). */
  positionStops: { tripId: ID | null; viewerId: ID | null }[];
  /** Voyages vus chiffrés un jour. Sans leur clé, on attend : rien n'en part et rien n'y est lu en clair. */
  sealedTripIds: ID[];
  /** Voyages chiffrés déjà relus en entier avec leur clé sur cet appareil (ou créés ici). */
  openedTripIds: ID[];
  /** Voyages en clair d'avant le chiffrement (ou rejoints par un code) : eux seuls reçoivent mes coordonnées en clair. */
  clearTripIds: ID[];
  /** Tout ce qui est en ligne a été lu au moins une fois ici : on connaît tous ses voyages. */
  pulledOnce: boolean;
  /** Clé de la personne (fiche privée, ses coordonnées). */
  selfKey: string | null;
  /** Clé personnelle toute neuve ici : relire ses coordonnées en ligne avant d'envoyer les siennes. */
  selfPending: boolean;
  /** Ce téléphone vient de créer le trousseau : une fiche d'avant le chiffrement est encore acceptée. */
  selfFirst: boolean;
  /** Code de secours : ouvre le trousseau en ligne depuis un autre appareil. */
  recoveryCode: string | null;
  /** Nouveau code en cours d'envoi : gardé ici AVANT de partir, pour ne jamais être seul à l'ignorer. */
  pendingRecoveryCode: string | null;
  /** « Je l'ai noté ». */
  recoveryNoted: boolean;
  /** Mes coordonnées quand le trousseau s'est fermé ici : on sait ainsi lesquelles ont été changées depuis. */
  contactsWhenLocked: Partial<Record<string, string | null>> | null;
  /** Le trousseau en ligne existe mais ce téléphone n'a pas (ou plus) le bon code de secours. */
  keyringLocked: boolean;
  /** Voyages dont la clé est bien dans le trousseau en ligne. */
  savedKeyTrips: ID[];
  /** Voyages chiffrés dont on fait partie sans en avoir la clé. */
  lockedTripIds: ID[];
  /** Coordonnées déjà envoyées à chaque voyage chiffré (pour ne les renvoyer que si elles changent). */
  sentCards: Record<ID, string>;
  /** Ce que ma carte en ligne de chaque voyage dit déjà des étapes (« J'y vais », heure changée : `markPrints`). */
  saidSteps: Record<ID, string[]>;
  /** Avis écrits sans réseau, envoyés dès que possible. */
  pendingFeedback: FeedbackDraft[];
  /** Signalements de messages faits sans réseau, envoyés dès que possible. */
  pendingReports: ReportDraft[];
  /** Changements locaux pas encore envoyés (gardés si l'app se ferme sans réseau). */
  outbox: OutboxEntry[];
  /** Par table de la base : heure serveur de la dernière ligne lue. */
  cursors: Record<string, ISODateTime>;
  /** Heure serveur de la dernière suppression lue. */
  deletionsCursor: ISODateTime | null;
  /** Suppressions récentes déjà appliquées (elles sont relues à chaque passage, jamais rejouées). */
  appliedDeletions: string[];
  /** Dernier ménage des fichiers en ligne que plus rien ne cite (au plus un par jour). */
  lastFileSweepAt: ISODateTime | null;
  status: SyncStatus;
  lastSyncAt: ISODateTime | null;
  /** Dernière erreur (texte technique, pour l'aide) ; `null` si tout va bien. */
  lastError: string | null;
  /** Nombre de changements refusés par le serveur (ils ne seront jamais envoyés). */
  rejectedCount: number;
}

/** Le lien d'invitation d'un voyage : son code, et jusqu'à quand il marche (`null` : on ne le sait pas). */
export interface TripInvite {
  code: string;
  until: ISODateTime | null;
}

/** Un avis de testeur, anonyme (`src/services/feedback.ts`). */
export interface FeedbackDraft {
  id: ID;
  mood: 'good' | 'ok' | 'bad' | null;
  message: string;
  appVersion: string;
  platform: string;
}

/** Un message du chat signalé à l'équipe BagaGang (`src/services/moderation.ts`). */
export interface ReportDraft {
  messageId: ID;
  reason: 'abuse' | 'illegal' | 'spam' | 'other';
  /** Voyage chiffré : la base ne peut pas lire le message, la personne qui signale joint le texte… */
  text?: string;
  /** … et la clé de la seule photo ou vidéo de ce message. */
  mediaKey?: string | null;
}

const initialState: SyncState = {
  accountUserId: null,
  accountEmail: null,
  linkedUserId: null,
  onlineTripIds: [],
  knownMembers: {},
  uploadedFiles: [],
  refusedFiles: [],
  filesVersion: 0,
  pendingLogin: null,
  pendingInviteCode: null,
  pendingInviteKey: null,
  pendingInviteCard: null,
  invites: {},
  sealing: false,
  tripKeys: {},
  tripEpochs: {},
  tripOldKeys: {},
  strandedTripIds: [],
  rereadTripIds: [],
  keyWaitsFor: {},
  arrivals: [],
  guestPlaces: {},
  knownDeviceIds: null,
  newDevices: [],
  positionShares: {},
  positionStops: [],
  selfKey: null,
  selfPending: false,
  selfFirst: false,
  sealedTripIds: [],
  openedTripIds: [],
  clearTripIds: [],
  pulledOnce: false,
  recoveryCode: null,
  pendingRecoveryCode: null,
  recoveryNoted: false,
  contactsWhenLocked: null,
  keyringLocked: false,
  savedKeyTrips: [],
  lockedTripIds: [],
  sentCards: {},
  saidSteps: {},
  pendingFeedback: [],
  pendingReports: [],
  outbox: [],
  cursors: {},
  deletionsCursor: null,
  appliedDeletions: [],
  lastFileSweepAt: null,
  status: 'off',
  lastSyncAt: null,
  lastError: null,
  rejectedCount: 0,
};

export const useSyncStore = create<SyncState>()(
  persist(() => initialState, {
    name: 'escale.sync.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
    // L'état « en cours » ne survit pas à un redémarrage.
    partialize: (state) => ({ ...state, status: state.accountUserId ? 'idle' : 'off' }) as SyncState,
  }),
);

export const syncState = {
  get(): SyncState {
    return useSyncStore.getState();
  },
  set(patch: Partial<SyncState>): void {
    useSyncStore.setState(patch);
  },
  isTripOnline(tripId: ID | null | undefined): boolean {
    return !!tripId && useSyncStore.getState().onlineTripIds.includes(tripId);
  },
  addOnlineTrip(tripId: ID): void {
    useSyncStore.setState((state) =>
      state.onlineTripIds.includes(tripId) ? state : { onlineTripIds: [...state.onlineTripIds, tripId] },
    );
  },
  removeOnlineTrip(tripId: ID): void {
    useSyncStore.setState((state) => {
      const knownMembers = { ...state.knownMembers };
      delete knownMembers[tripId];
      const sentCards = { ...state.sentCards };
      delete sentCards[tripId];
      const saidSteps = { ...state.saidSteps };
      delete saidSteps[tripId];
      const positionShares = { ...state.positionShares };
      delete positionShares[tripId];
      const guestPlaces = { ...state.guestPlaces };
      delete guestPlaces[tripId];
      const invites = { ...state.invites };
      delete invites[tripId];
      return {
        onlineTripIds: state.onlineTripIds.filter((id) => id !== tripId),
        lockedTripIds: state.lockedTripIds.filter((id) => id !== tripId),
        strandedTripIds: state.strandedTripIds.filter((id) => id !== tripId),
        rereadTripIds: state.rereadTripIds.filter((id) => id !== tripId),
        arrivals: state.arrivals.filter((one) => one.tripId !== tripId),
        openedTripIds: state.openedTripIds.filter((id) => id !== tripId),
        clearTripIds: state.clearTripIds.filter((id) => id !== tripId),
        knownMembers,
        sentCards,
        saidSteps,
        positionShares,
        guestPlaces,
        invites,
      };
    });
  },
  reset(): void {
    useSyncStore.setState(initialState, true);
  },
};

export function useSyncState<T>(selector: (state: SyncState) => T): T {
  return useSyncStore(selector);
}

/** Ce qui touche aux clés, remis à zéro quand le compte est oublié. */
export const NO_KEYS = {
  tripKeys: {},
  tripEpochs: {},
  tripOldKeys: {},
  strandedTripIds: [],
  rereadTripIds: [],
  keyWaitsFor: {},
  arrivals: [],
  guestPlaces: {},
  invites: {},
  knownDeviceIds: null,
  newDevices: [],
  positionShares: {},
  positionStops: [],
  selfKey: null,
  selfPending: false,
  selfFirst: false,
  sealedTripIds: [],
  openedTripIds: [],
  clearTripIds: [],
  pulledOnce: false,
  recoveryCode: null,
  pendingRecoveryCode: null,
  recoveryNoted: false,
  contactsWhenLocked: null,
  keyringLocked: false,
  savedKeyTrips: [],
  lockedTripIds: [],
  sentCards: {},
  saidSteps: {},
} satisfies Partial<SyncState>;

/** Vrai si ce voyage est partagé en ligne. */
export function useIsTripOnline(tripId: ID | null | undefined): boolean {
  return useSyncStore((state) => !!tripId && state.onlineTripIds.includes(tripId));
}
