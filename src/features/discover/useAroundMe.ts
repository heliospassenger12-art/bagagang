import { useState } from 'react';
import { Platform } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { getCurrentPosition } from '@/services/places';

import { setMyPosition } from './phoneMemory';

/**
 * « Ma position » dans « Autour de… » : demandée au toucher seulement, à chaque fois (on a pu marcher), gardée en mémoire le temps que
 * l'app est ouverte. Elle n'est ni enregistrée ni envoyée : les distances se calculent sur le téléphone, avec les lieux qu'il a déjà.
 */
export function useAroundMe(userId: ID, onFound?: () => void) {
  const [state, setState] = useState<'idle' | 'busy' | 'denied' | 'disabled' | 'unavailable'>('idle');
  const locate = async () => {
    if (state === 'busy') return;
    setState('busy');
    const found = await getCurrentPosition();
    if (found.status !== 'ok') {
      haptics.warning();
      setState(found.status);
      return;
    }
    haptics.selection();
    setState('idle');
    setMyPosition(userId, found.point);
    onFound?.();
  };
  const refused = state === 'denied';
  return {
    locate,
    busy: state === 'busy',
    /** Pourquoi elle manque, en clair. */
    trouble: state === 'idle' || state === 'busy' ? null : `${t(`position.trouble.${state}`)}${refused && Platform.OS === 'web' ? ` ${t('position.trouble.web')}` : ''}`,
    /** Le téléphone ne posera plus la question : seuls ses Réglages y changent quelque chose. */
    toSettings: refused && Platform.OS !== 'web',
  };
}
