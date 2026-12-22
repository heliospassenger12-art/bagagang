import type { TripContext } from '@/data/hooks';

import { CatalogStatus, type CatalogStatusProps } from './CatalogStatus';
import { useStayCatalog } from './useStayCatalog';

/**
 * Carte du catalogue du séjour pour un écran qui ne s'en sert pas autrement (page du voyage).
 * L'exemplaire `pending` lance le téléchargement tout seul ; l'exemplaire `ready` ne fait qu'afficher.
 */
export function CatalogCard({ ctx, when, compact, style }: { ctx: TripContext; when: CatalogStatusProps['when']; compact?: boolean; style?: CatalogStatusProps['style'] }) {
  const stay = useStayCatalog(ctx, { auto: when === 'pending' });
  return <CatalogStatus stay={stay} when={when} compact={compact} style={style} />;
}

/** Lance le téléchargement du catalogue sans rien afficher (écran « Qui vient ? »). */
export function CatalogAutoStart({ ctx }: { ctx: TripContext }) {
  useStayCatalog(ctx);
  return null;
}
