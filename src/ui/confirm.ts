import { Alert, Platform } from 'react-native';

import { t } from '@/i18n';

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Texte du bouton de confirmation (par défaut « OK »). */
  confirmLabel?: string;
  /** Texte du bouton d'annulation (par défaut « Annuler »). */
  cancelLabel?: string;
  /** Action dangereuse (suppression) : bouton de confirmation rouge sur iPhone. */
  destructive?: boolean;
}

/**
 * Demande une confirmation avec l'alerte native du téléphone.
 * `if (await confirm({ title: 'Supprimer ?', destructive: true })) { … }`
 * Renvoie `false` si l'utilisateur annule ou ferme l'alerte.
 */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  const { title, message, confirmLabel, cancelLabel, destructive = false } = options;

  if (Platform.OS === 'web') {
    // Le navigateur n'a pas d'alerte à deux boutons personnalisables : on utilise la sienne.
    const text = message ? `${title}\n\n${message}` : title;
    const canAsk = typeof window !== 'undefined' && typeof window.confirm === 'function';
    return Promise.resolve(canAsk ? window.confirm(text) : false);
  }

  return new Promise<boolean>((resolve) => {
    try {
      Alert.alert(
        title,
        message,
        [
          { text: cancelLabel ?? t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
          {
            text: confirmLabel ?? t('common.ok'),
            style: destructive ? 'destructive' : 'default',
            onPress: () => resolve(true),
          },
        ],
        // Android : toucher à côté de l'alerte équivaut à annuler.
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    } catch {
      resolve(false);
    }
  });
}
