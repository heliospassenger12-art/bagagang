/**
 * Tâches de fond de l'app, branchées une seule fois dans la mise en page
 * racine (`src/app/_layout.tsx`) :
 * - prépare les notifications locales ;
 * - garde les rappels du téléphone alignés sur le planning de l'identité
 *   affichée (au démarrage, au retour dans l'app, au changement « Je suis… ») ;
 * - renvoie les messages du chat restés en attente ;
 * - ouvre le bon événement quand on touche une notification de rappel ;
 * - lance la synchronisation entre téléphones (si un compte est connecté) ;
 * - envoie les avis (« Donner mon avis ») écrits sans réseau.
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useStoresHydrated } from '@/data/hydration';
import { useCurrentUserId } from '@/data/session';
import { t } from '@/i18n';
import { checkAccountSession } from '@/services/account';
import { cancelSimulatedReplies, flushPendingMessages } from '@/services/chat';
import { flushFeedback } from '@/services/feedback';
import { addNotificationResponseListener, configureNotifications } from '@/services/notifications';
import { syncRemindersForCurrentUser } from '@/services/reminderSync';
import { startSync, stopSync } from '@/services/sync/engine';

export function useBackgroundTasks(): void {
  const hydrated = useStoresHydrated();
  const currentUserId = useCurrentUserId();

  // Préparation des notifications + ouverture de l'événement au toucher d'un rappel.
  useEffect(() => {
    if (!hydrated) return undefined;
    void configureNotifications({ channelName: t('common.remindersChannel') });
    return addNotificationResponseListener((data) => {
      const tripId = typeof data.tripId === 'string' ? data.tripId : '';
      const eventId = typeof data.eventId === 'string' ? data.eventId : '';
      if (tripId && eventId) router.push(`/trip/${tripId}/planning/${eventId}`);
    });
  }, [hydrated]);

  // Rappels et messages en attente : au démarrage et à chaque changement d'identité.
  useEffect(() => {
    if (!hydrated) return undefined;
    void syncRemindersForCurrentUser();
    void flushPendingMessages();
    // Les réponses simulées prévues pour l'identité précédente n'ont plus lieu d'être.
    return () => cancelSimulatedReplies();
  }, [hydrated, currentUserId]);

  // Au retour dans l'app : iOS ne garde que 64 notifications, on complète la file.
  useEffect(() => {
    if (!hydrated) return undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncRemindersForCurrentUser();
        void flushPendingMessages();
        void flushFeedback();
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
    return () => {
      stopped = true;
      stopSync();
    };
  }, [hydrated]);
}
