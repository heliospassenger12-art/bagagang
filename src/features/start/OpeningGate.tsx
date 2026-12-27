import { Redirect } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';

import { useUrgentNews } from '@/features/account/useUrgentNews';

import { endOpening, isOpening } from './opening';

/** À l'ouverture seulement : le carrousel, sauf si l'accueil a une chose urgente à montrer (code attendu, alerte). */
export function OpeningGate({ screen, children }: { screen: 'home' | 'start'; children: ReactNode }) {
  const urgent = useUrgentNews();
  const [target] = useState(() => (isOpening() ? (urgent ? 'home' : 'start') : screen));
  useEffect(() => {
    if (target === screen) endOpening();
  }, [target, screen]);
  if (target === screen) return children;
  return <Redirect href={target === 'home' ? '/' : '/start'} />;
}
