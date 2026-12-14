import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { ID } from '@/domain/types';
import { getOfflineReport, type OfflineCheck } from '@/services/offline';

export interface OfflineCheckState {
  /** Dernier contrôle réussi, `null` tant qu'aucun n'a abouti. */
  check: OfflineCheck | null;
  busy: boolean;
  /** Le dernier contrôle a échoué (voyage supprimé, identité retirée…). */
  failed: boolean;
  /**
   * Relance le contrôle. `minMs` : durée minimale, pour que l'animation ait le temps d'être vue.
   * Renvoie le rapport, ou `null` en cas d'échec (ou si un contrôle plus récent a pris la suite).
   */
  run: (minMs?: number) => Promise<OfflineCheck | null>;
}

function wait(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

/**
 * Contrôle hors ligne d'un voyage pour l'identité affichée. Lancé à chaque arrivée sur l'écran
 * (on peut avoir ajouté des photos entre-temps), puis à la demande.
 */
export function useOfflineCheck(tripId: ID, viewerId: ID): OfflineCheckState {
  const [check, setCheck] = useState<OfflineCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Seul le contrôle le plus récent a le droit d'écrire son résultat.
  const latest = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = useCallback(
    async (minMs = 0): Promise<OfflineCheck | null> => {
      const id = ++latest.current;
      const current = () => alive.current && id === latest.current;
      setBusy(true);
      setFailed(false);
      try {
        const [report] = await Promise.all([getOfflineReport(tripId, viewerId), wait(minMs)]);
        if (!current()) return null;
        setCheck(report);
        return report;
      } catch {
        if (current()) setFailed(true);
        return null;
      } finally {
        if (current()) setBusy(false);
      }
    },
    [tripId, viewerId],
  );

  useFocusEffect(
    useCallback(() => {
      void run();
    }, [run]),
  );

  return { check, busy, failed, run };
}
