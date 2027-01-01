/**
 * Tâches de fond de l'app, branchées une seule fois dans la mise en page
 * racine (`src/app/_layout.tsx`) :
 * - prépare les notifications locales ;
 * - garde les rappels du téléphone alignés sur le planning de l'identité
 *   affichée (au démarrage, au retour dans l'app) ;
 * - garde les trajets montrés au gang à l'heure de leur billet ;
 * - renvoie les messages du chat restés en attente ;
 * - ouvre le bon événement quand on touche une notification de rappel ;
 * - lance la synchronisation entre téléphones (si un compte est connecté) ;
 * - envoie les avis (« Donner mon avis ») écrits sans réseau ;
 * - version web : termine la connexion quand on arrive par le lien de l'e-mail ;
 * - chiffre les papiers d'identité encore rangés en clair ;
 * - relie à leur document les réservations importées par une ancienne version ;
 * - version web : demande au navigateur de garder les voyages, dès qu'il y en a un.
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useDbStore } from '@/data/db';
import { useStoresHydrated } from '@/data/hydration';
import { useCurrentUserId, useSession } from '@/data/session';
import { syncState, useSyncStore } from '@/data/syncState';
import { t } from '@/i18n';
import { checkAccountSession, completeLinkSignIn } from '@/services/account';
import { cancelSimulatedReplies, flushPendingMessages } from '@/services/chat';
import { takeBackOldBudgets } from '@/services/discover';
import { flushFeedback } from '@/services/feedback';
import { syncJourneysForCurrentUser } from '@/services/journeys';
import { flushReports } from '@/services/moderation';
import { addNotificationResponseListener, configureNotifications } from '@/services/notifications';
import { sealStoredPapers } from '@/services/paperVault';
import { syncRemindersForCurrentUser } from '@/services/reminderSync';
import { startSync, stopSync } from '@/services/sync/engine';
import { relinkMyTickets } from '@/services/tickets';
import { dropHeldFiles } from '@/services/undo';
import { keepSiteData } from '@/services/webApp';
import { orientation } from '@/services/orientation';

/**
 * Lien de connexion que ce navigateur n'a pas demandé : on montre l'adresse du compte et on demande
 * l'accord (quelqu'un pourrait envoyer un lien vers SON compte pour y recevoir nos voyages).
 */
function confirmUnexpectedLink(email: string): boolean {
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') return false;
  return window.confirm(t('account.linkConfirm', { email }));
}

export function useBackgroundTasks(): void {
  const hydrated = useStoresHydrated();
  const currentUserId = useCurrentUserId();
  const deviceUserId = useSession((state) => state.deviceUserId);

  // L'app se lit en portrait ; seuls quelques écrans libèrent le paysage (agenda de la proposition).
  useEffect(() => orientation.lockPortrait(), []);

  // Préparation des notifications + ouverture de l'événement au toucher d'un rappel.
  useEffect(() => {
    if (!hydrated) return undefined;
    // Fichiers d'une suppression que l'app, fermée trop tôt, n'a pas eu le temps d'effacer.
    void dropHeldFiles();
    void configureNotifications({ channelName: t('common.remindersChannel') });
    return addNotificationResponseListener((data) => {
      const tripId = typeof data.tripId === 'string' ? data.tripId : '';
      const eventId = typeof data.eventId === 'string' ? data.eventId : '';
      if (tripId && eventId) router.push(`/trip/${tripId}/planning/${eventId}`);
    });
  }, [hydrated]);

  // Un vrai ou faux : la racine de l'app ne se redessine pas à chaque voyage modifié.
  const hasTrip = useDbStore((state) => Object.keys(state.trips).length > 0);
  useEffect(() => {
    if (hydrated && hasTrip) void keepSiteData();
  }, [hydrated, hasTrip]);

  // « Mes papiers » rangés en clair par une ancienne version : chiffrés une fois pour toutes.
  useEffect(() => {
    if (hydrated) void sealStoredPapers().catch(() => 0);
  }, [hydrated]);

  // Réservations d'avant, sans lien avec leur document, et budgets d'avant, montrés sans que ce soit choisi : une fois par
  // ouverture. Avec un compte, après la première synchro seulement : un téléphone resté longtemps fermé n'écrit pas par-dessus
  // ce qui a changé sur un autre.
  useEffect(() => {
    if (!hydrated) return undefined;
    const tidy = () => {
      relinkMyTickets();
      takeBackOldBudgets();
    };
    if (!syncState.get().accountUserId) {
      tidy();
      return undefined;
    }
    const stop = useSyncStore.subscribe((state, before) => {
      if (state.lastSyncAt === before.lastSyncAt) return;
      stop();
      tidy();
    });
    return stop;
  }, [hydrated, currentUserId]);

  // Rappels et messages en attente : au démarrage et à chaque changement d'identité.
  useEffect(() => {
    if (!hydrated) return undefined;
    void syncRemindersForCurrentUser();
    syncJourneysForCurrentUser();
    void flushPendingMessages();
    // Les réponses simulées prévues pour l'identité précédente n'ont plus lieu d'être.
    return () => cancelSimulatedReplies();
  }, [hydrated, currentUserId]);

  // Un vol déplacé sur un autre téléphone (le mien, ou celui de la personne qui l'a mis au programme) : le trajet suit.
  useEffect(() => {
    if (!hydrated) return undefined;
    return useSyncStore.subscribe((state, before) => {
      if (state.lastSyncAt !== before.lastSyncAt) syncJourneysForCurrentUser();
    });
  }, [hydrated]);

  // Au retour dans l'app : iOS ne garde que 64 notifications, on complète la file.
  useEffect(() => {
    if (!hydrated) return undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncRemindersForCurrentUser();
        syncJourneysForCurrentUser();
        void flushPendingMessages();
        void flushFeedback();
        void flushReports();
      }
    });
    return () => subscription.remove();
  }, [hydrated]);

  // Synchronisation entre téléphones : vérifie la session du compte puis démarre.
  useEffect(() => {
    if (!hydrated) return undefined;
    let stopped = false;
    void checkAccountSession().then(() => {
      if (!stopped) startSync();
    });
    void flushFeedback();
    void flushReports();
    return () => {
      stopped = true;
      stopSync();
    };
  }, [hydrated]);

  // Arrivée par le lien de connexion (version web) : relie ce téléphone au compte, une fois l'accueil fait.
  useEffect(() => {
    if (!hydrated || !deviceUserId) return;
    void completeLinkSignIn(confirmUnexpectedLink).then((result) => {
      // Un ami attend : on va droit à son voyage.
      const { pendingInviteCode: code } = syncState.get();
      if (result === 'linked') router.push(code ? { pathname: '/join', params: { code } } : '/account');
      else if (result !== 'none' && result !== 'waiting') router.push({ pathname: '/account', params: { link: result } });
    });
  }, [hydrated, deviceUserId]);
}
