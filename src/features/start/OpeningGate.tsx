import { Redirect } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';

import { useRows } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { useUrgentNews } from '@/features/account/useUrgentNews';

import { endOpening, isOpening } from './opening';

/**
 * À l'ouverture seulement (demande du propriétaire, 28/12) : dès un voyage enregistré, « Mes futurs voyages » (l'accueil) ;
 * sans aucun voyage, le carrousel, sur « Mon voyage de A à Z », sauf si l'accueil a une chose urgente à montrer (code attendu, alerte).
 */
export function OpeningGate({ screen, children }: { screen: 'home' | 'start'; children: ReactNode }) {
  const urgent = useUrgentNews();
  const myId = useCurrentUser()?.id ?? null;
  const hasTrips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]).length > 0;
  const [target] = useState(() => (isOpening() ? (urgent || hasTrips ? 'home' : 'start') : screen));
  useEffect(() => {
    if (target === screen) endOpening();
  }, [target, screen]);
  if (target === screen) return children;
  return <Redirect href={target === 'home' ? '/' : '/start'} />;
}
