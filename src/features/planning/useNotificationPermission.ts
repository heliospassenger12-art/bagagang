import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { getNotificationPermission, type NotificationPermission } from '@/services/notifications';

/**
 * État de l'autorisation des notifications, relu à chaque fois que l'écran
 * revient au premier plan (l'utilisateur a pu la changer dans les Réglages
 * de l'iPhone entre-temps). `null` tant qu'on ne sait pas encore.
 */
export function useNotificationPermission(): [NotificationPermission | null, (next: NotificationPermission) => void] {
  const [permission, setPermission] = useState<NotificationPermission | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const read = () => {
        getNotificationPermission()
          .then((next) => {
            if (active) setPermission(next);
          })
          .catch(() => {
            if (active) setPermission('unavailable');
          });
      };
      read();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') read();
      });
      return () => {
        active = false;
        subscription.remove();
      };
    }, []),
  );

  return [permission, setPermission];
}
