/**
 * Session locale : qui utilise ce téléphone, quelle identité est affichée
 * (sélecteur « Je suis… »), et les préférences d'affichage. Ces données ne
 * seront jamais synchronisées : elles appartiennent à l'appareil.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ID } from '@/domain/types';

import { debouncedStorage } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface SessionState {
  /** Le vrai propriétaire de ce téléphone (créé à l'accueil). */
  deviceUserId: ID | null;
  /**
   * Identité affichée. En temps normal = `deviceUserId`. Le sélecteur
   * « Je suis… » permet de se mettre à la place d'un autre participant pour
   * tester les vues privées et partagées.
   */
  currentUserId: ID | null;
  onboardingDone: boolean;
  themePreference: ThemePreference;
  /** Par liste : masquer les éléments effectués. */
  hideDoneByChecklist: Record<ID, boolean>;
  /** Les faux voyageurs répondent dans le chat (démonstration). */
  simulateReplies: boolean;
  /** Démonstration de l'envoi différé : les messages restent « en attente » tant que c'est activé. */
  simulateOffline: boolean;
}

const initialState: SessionState = {
  deviceUserId: null,
  currentUserId: null,
  onboardingDone: false,
  themePreference: 'system',
  hideDoneByChecklist: {},
  simulateReplies: true,
  simulateOffline: false,
};

export const useSessionStore = create<SessionState>()(
  persist(() => initialState, {
    name: 'escale.session.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
  }),
);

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
