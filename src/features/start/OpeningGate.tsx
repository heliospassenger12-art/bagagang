import { Redirect } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';

import { useUrgentNews } from '@/features/account/useUrgentNews';
import { useMyTrips } from '@/features/home/useMyTrips';

import { endOpening, isOpening } from './opening';

/**
 * À l'ouverture seulement (demande du propriétaire, 28/12) : dès un voyage en cours ou à venir, « Mes futurs voyages »
 * (l'accueil) ; sans voyage, ou s'ils sont tous terminés, le carrousel (sa pochette de devant : `startWays`), sauf si l'accueil a une chose urgente à montrer (code attendu, alerte).
 */
export function OpeningGate({ screen, children }: { screen: 'home' | 'start'; children: ReactNode }) {
  const urgent = useUrgentNews();
  const hasTrips = useMyTrips().current.length > 0;
  const [target] = useState(() => (isOpening() ? (urgent || hasTrips ? 'home' : 'start') : screen));
  useEffect(() => {
    if (target === screen) endOpening();
  }, [target, screen]);
  if (target === screen) return children;
  return <Redirect href={target === 'home' ? '/' : '/start'} />;
}
