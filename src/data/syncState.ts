/**
 * État de la synchronisation, gardé sur le téléphone (jamais envoyé au serveur) :
 * compte relié, voyages en ligne, changements en attente d'envoi et « curseurs »
 * (jusqu'où l'on a déjà lu les nouveautés de chaque table).
 *
 * Seul `src/services/sync/` et `src/services/account.ts` l'écrivent.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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
  /** Augmente à chaque fichier reçu d'un autre téléphone (les images se rechargent). */
  filesVersion: number;
  /**
   * Adresse pour laquelle CET appareil a demandé un e-mail de connexion, et quand. Un lien de
   * connexion pour une autre adresse (fabriqué par quelqu'un d'autre) demande une confirmation.
   */
  pendingLogin: { email: string; at: ISODateTime } | null;
  /** Code d'invitation reçu par lien, gardé pendant l'accueil et la connexion. */
  pendingInviteCode: string | null;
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
}

const initialState: SyncState = {
  accountUserId: null,
  accountEmail: null,
  linkedUserId: null,
  onlineTripIds: [],
  knownMembers: {},
  uploadedFiles: [],
  filesVersion: 0,
  pendingLogin: null,
  pendingInviteCode: null,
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
      return { onlineTripIds: state.onlineTripIds.filter((id) => id !== tripId), knownMembers };
    });
  },
  reset(): void {
    useSyncStore.setState(initialState, true);
  },
};

export function useSyncState<T>(selector: (state: SyncState) => T): T {
  return useSyncStore(selector);
}

/** Vrai si ce voyage est partagé en ligne. */
export function useIsTripOnline(tripId: ID | null | undefined): boolean {
  return useSyncStore((state) => !!tripId && state.onlineTripIds.includes(tripId));
}
