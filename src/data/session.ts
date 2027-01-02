/**
 * Session locale : qui utilise ce téléphone, quelle identité est affichée
 * et les préférences d'affichage. Ces données ne
 * seront jamais synchronisées : elles appartiennent à l'appareil.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CompanionCounts } from '@/domain/companions';
import type { TravelPaper } from '@/domain/papers';
import type { OwnWay } from '@/domain/ownWay';
import { firstPrepMemory, prepKey, type PrepMemory, type PrepProgress, type PrepStep } from '@/domain/prepThread';
import type { SavedStay } from '@/domain/savedStays';
import type { EventTaste } from '@/domain/themeGroups';
import type { ID } from '@/domain/types';

import { debouncedStorage } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';

export type OrganizeView = 'agenda' | 'list';

/** Code d'ouverture du site : empreinte du code, erreurs de suite, attente imposée (voir `services/webLock.ts`). */
export interface WebLock {
  salt: string;
  print: string;
  fails: number;
  until: number;
}

export interface SessionState {
  /** Le vrai propriétaire de ce téléphone (créé à l'accueil). */
  deviceUserId: ID | null;
  /**
   * Identité affichée. Toujours = `deviceUserId` dans l'app (forcé à l'ouverture, voir `merge`) :
   * personne ne voit l'app à la place d'un autre. Seuls les tests en changent.
   */
  currentUserId: ID | null;
  onboardingDone: boolean;
  themePreference: ThemePreference;
  /** « Plus de contraste » : textes et bords plus marqués. Le réglage du téléphone suffit aussi. */
  moreContrast: boolean;
  /** Par liste : masquer les éléments effectués. */
  hideDoneByChecklist: Record<ID, boolean>;
  /** Fichiers d'une suppression encore annulable (`services/undo.ts`) : effacés au lancement suivant si l'app s'est fermée avant. */
  leavingFiles?: string[];
  /** La saisie en cours quand l'app est passée derrière (`features/common/useDraft.ts`). */
  draft?: { key: string; at: number; value: object } | null;
  /** Atelier : les faux voyageurs répondent dans le chat. Ignoré hors développement (`services/chat.ts`). */
  simulateReplies: boolean;
  /** Sons de l'app (toucher, message, étape validée). Activés par défaut. */
  sounds: boolean;
  /** Petites vibrations de l'iPhone. Activées par défaut. */
  vibrations: boolean;
  /** Atelier : les messages restent « en attente » tant que c'est activé. Ignoré hors développement. */
  simulateOffline: boolean;
  /** « Découvrir » : rayon des suggestions autour d'un lieu, en km (3 par défaut). */
  discoverRadiusKm: number;
  /**
   * Par montage : dernière sélection choisie par son auteur pour l'export vers CapCut. Gardée ici,
   * sur le téléphone, et non dans le montage : la ligne d'un montage partagé est lue par tous ceux
   * qui le voient, et cette sélection peut contenir des médias privés de l'auteur.
   */
  capcutSelectionByMontage: Record<ID, ID[]>;
  /** Par voyage : suggestions « Prochaine étape » fermées (elles ne reviennent pas). */
  dismissedStepsByTrip: Record<ID, string[]>;
  /**
   * Par personne : ses papiers (carte d'identité, passeport, autorisation), rangés pour les montrer au
   * guichet. Gardés ICI, sur ce téléphone seulement : jamais synchronisés ni partagés. Écrits par
   * `src/services/papers.ts` uniquement.
   */
  papersByUser: Record<ID, TravelPaper[]>;
  /**
   * Par personne : les logements où elle retourne (sorte, nom, adresse ; jamais de dates). Sur cet appareil seulement,
   * jamais synchronisé. Écrit par `src/services/savedStays.ts`.
   */
  staysByUser: Record<ID, SavedStay[]>;
  /**
   * Par personne : les participants qu'elle a bloqués dans le chat (leurs messages sont masqués chez
   * elle). Gardé sur ce téléphone seulement ; écrit par `src/services/moderation.ts`.
   */
  blockedByUser: Record<ID, ID[]>;
  /**
   * « Ça vous tente ? » : par voyage et par personne (`swipeKey`), les lieux PASSÉS. Gardé sur ce
   * téléphone seulement, jamais synchronisé : personne ne voit ce qu'un autre a refusé.
   */
  skippedPlacesByKey: Record<string, string[]>;
  /**
   * « Quoi de neuf » : date de ma dernière lecture, par clé `voyage:personne`. Sur ce téléphone seulement.
   */
  newsSeenByKey: Record<string, string>;
  /**
   * « Où partir ? » : par personne, les destinations qui la tentent (« Mes idées de voyage »). Sur ce
   * téléphone seulement, jamais synchronisé. Écrit par `src/services/inspiration.ts`.
   */
  inspirationLikedByUser: Record<ID, string[]>;
  /**
   * « On voyage avec… » (nombre de bébés, d'enfants, de chiens, de chats) : par clé `voyage:personne`
   * (`companionsKey`). Sur ce téléphone seulement, jamais synchronisé. Écrit par `src/services/companions.ts` ;
   * toujours lu par `normalizeCompanions` (les anciennes versions y rangeaient une liste de cases cochées).
   */
  companionsByKey: Record<string, CompanionCounts>;
  /** Billets dont l'assistance (mobilité réduite) est demandée : par clé `voyage:personne`. Sur ce téléphone seulement. Écrit par `src/services/assistance.ts`. */
  assistanceAskedByKey: Record<string, string[]>;
  /** Mes étapes « logement » qui sont des locations : par clé `voyage:personne`. Sur ce téléphone seulement. Écrit par `src/services/rentalStays.ts`. */
  rentalStaysByKey: Record<string, string[]>;
  /**
   * Thèmes, catégorie « Événements » (match, concert, festival…) : par clé `voyage:personne`. Sur ce téléphone
   * seulement, jamais synchronisé. Écrit par `src/services/eventTastes.ts`.
   */
  eventTastesByKey: Record<string, EventTaste[]>;
  /**
   * « Préparer le voyage » (le fil) : étapes passées par « Pas besoin » et moments déjà fêtés, par clé
   * `voyage:personne` (`prepKey`). Sur ce téléphone seulement. La progression, elle, se calcule (`prepThread.ts`).
   */
  prepByKey: Record<string, PrepMemory>;
  /** « Proposition de séjour » : vue choisie sur ce téléphone (absente : l'agenda). */
  organizeView?: OrganizeView;
  /** « Programme » : jour par jour en liste (par défaut) ou en agenda. */
  planningView?: OrganizeView;
  /** Road trip : étape choisie à la main pour Activités, Transports et météo (par voyage, sur ce téléphone). */
  routeStopByTrip: Record<ID, string>;
  /**
   * Catalogue du séjour : `true` quand la personne a COUPÉ le téléchargement automatique des lieux
   * autour de ses voyages (Réglages). Il reste possible à la demande.
   */
  catalogAutoOff: boolean;
  /** « Mes voyages » : l'ordre choisi à la main (vide : par dates). Sur ce téléphone seulement, chacun le sien. */
  tripOrder: ID[];
  /** « Mes voyages » : les voyages épinglés, toujours tout en haut. Sur ce téléphone seulement. */
  pinnedTripIds: ID[];
  /** Verrou de l'app : Face ID ou code du téléphone demandé à chaque ouverture (réglé sur ce téléphone). */
  appLock: boolean;
  /** Rappels : montrer le lieu et l'heure, même téléphone verrouillé (réglé sur ce téléphone). Éteint d'office. */
  reminderDetails: boolean;
  /** Code d'ouverture sur le site (`null` : pas de code). */
  webLock: WebLock | null;
}

const initialState: SessionState = {
  deviceUserId: null,
  currentUserId: null,
  onboardingDone: false,
  themePreference: 'system',
  moreContrast: false,
  hideDoneByChecklist: {},
  simulateReplies: false,
  sounds: true,
  vibrations: true,
  simulateOffline: false,
  discoverRadiusKm: 3,
  capcutSelectionByMontage: {},
  dismissedStepsByTrip: {},
  papersByUser: {},
  staysByUser: {},
  blockedByUser: {},
  skippedPlacesByKey: {},
  newsSeenByKey: {},
  routeStopByTrip: {},
  companionsByKey: {},
  assistanceAskedByKey: {},
  rentalStaysByKey: {},
  eventTastesByKey: {},
  prepByKey: {},
  inspirationLikedByUser: {},
  catalogAutoOff: false,
  tripOrder: [],
  pinnedTripIds: [],
  appLock: false,
  reminderDetails: false,
  webLock: null,
};

export const useSessionStore = create<SessionState>()(
  persist(() => initialState, {
    name: 'escale.session.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
    // « Je suis… » a été retiré (tout est privé) : un appareil resté sur l'identité d'un autre redevient le sien.
    merge: (saved, initial) => {
      const state = { ...initial, ...(saved as Partial<SessionState> | undefined) };
      return { ...state, currentUserId: state.deviceUserId ?? state.currentUserId };
    },
  }),
);

function patchPrep(tripId: ID, userId: ID, change: (memory: PrepMemory) => PrepMemory): void {
  useSessionStore.setState((state) => {
    const key = prepKey(tripId, userId);
    const memory = state.prepByKey?.[key] ?? { skipped: [], celebrated: [], readySeen: false };
    return { prepByKey: { ...state.prepByKey, [key]: change(memory) } };
  });
}

export const session = {
  get(): SessionState {
    return useSessionStore.getState();
  },
  set(patch: Partial<SessionState>): void {
    useSessionStore.setState(patch);
  },
  /** Identité affichée ; lève une erreur si l'accueil n'a pas été fait. */
  requireUserId(): ID {
    const id = useSessionStore.getState().currentUserId;
    if (!id) throw new Error('Aucun utilisateur courant : terminer l’accueil d’abord.');
    return id;
  },
  setHideDone(checklistId: ID, hide: boolean): void {
    useSessionStore.setState((state) => ({
      hideDoneByChecklist: { ...state.hideDoneByChecklist, [checklistId]: hide },
    }));
  },
  /** Retient (ou oublie, avec `null`) la dernière sélection CapCut d'un montage. */
  setCapcutSelection(montageId: ID, mediaIds: readonly ID[] | null): void {
    useSessionStore.setState((state) => {
      const next = { ...state.capcutSelectionByMontage };
      if (mediaIds) next[montageId] = [...mediaIds];
      else delete next[montageId];
      return { capcutSelectionByMontage: next };
    });
  },
  /** Ferme une suggestion « Prochaine étape » pour ce voyage. */
  dismissStep(tripId: ID, key: string): void {
    useSessionStore.setState((state) => {
      const done = state.dismissedStepsByTrip?.[tripId] ?? [];
      if (done.includes(key)) return state;
      return { dismissedStepsByTrip: { ...state.dismissedStepsByTrip, [tripId]: [...done, key] } };
    });
  },
  /** « Quoi de neuf » lu : on ne remontrera que ce qui arrive après. */
  markNewsSeen(tripId: ID, userId: ID, at: string): void {
    useSessionStore.setState((state) => ({ newsSeenByKey: { ...state.newsSeenByKey, [`${tripId}:${userId}`]: at } }));
  },
  /** Le fil, première ouverture : ce qui est déjà fait est retenu sans être fêté. Ne change rien ensuite. */
  startPrep(tripId: ID, userId: ID, progress: PrepProgress): void {
    useSessionStore.setState((state) => {
      const key = prepKey(tripId, userId);
      if (state.prepByKey?.[key]) return state;
      return { prepByKey: { ...state.prepByKey, [key]: firstPrepMemory(progress) } };
    });
  },
  /** « Pas besoin » (`skip`) ou « Reprendre » une étape du fil. */
  setPrepSkipped(tripId: ID, userId: ID, step: PrepStep, skip: boolean): void {
    patchPrep(tripId, userId, (memory) => ({
      ...memory,
      skipped: skip ? [...memory.skipped.filter((one) => one !== step), step] : memory.skipped.filter((one) => one !== step),
    }));
  },
  /** « On se débrouille » : l'étape Billets est faite sans billet (`false` : on revient dessus). */
  setPrepByCar(tripId: ID, userId: ID, byCar: boolean): void {
    patchPrep(tripId, userId, (memory) => ({ ...memory, byCar }));
  },
  /** « On se débrouille » : par quel moyen (`undefined` : pas de réponse). */
  setPrepOwnWay(tripId: ID, userId: ID, ownWay: OwnWay | undefined): void {
    patchPrep(tripId, userId, (memory) => ({ ...memory, ownWay }));
  },
  /** Le moment « étape finie » vient d'être montré : il ne reviendra pas. */
  markPrepCelebrated(tripId: ID, userId: ID, steps: readonly PrepStep[], ready: boolean): void {
    patchPrep(tripId, userId, (memory) => ({
      ...memory,
      celebrated: Array.from(new Set([...memory.celebrated, ...steps])),
      readySeen: memory.readySeen || ready,
    }));
  },
  /** Road trip : l'étape à regarder (`null` : laisser l'app choisir celle du jour). */
  setRouteStop(tripId: ID, name: string | null): void {
    useSessionStore.setState((state) => {
      const next = { ...state.routeStopByTrip };
      if (name === null) delete next[tripId];
      else next[tripId] = name;
      return { routeStopByTrip: next };
    });
  },
  reset(): void {
    useSessionStore.setState(initialState, true);
  },
};

/** Identité affichée (`null` tant que l'accueil n'est pas terminé). */
export function useCurrentUserId(): ID | null {
  return useSessionStore((state) => state.currentUserId);
}

export function useSession<T>(selector: (state: SessionState) => T): T {
  return useSessionStore(selector);
}
