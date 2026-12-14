/**
 * Petites aides pour écrire le catalogue des transports sans répétition.
 * Prix et durées INDICATIFS (relevés fin 2026) : ils changent, l'écran le rappelle toujours.
 */
import type { TransportKind, TransportOption } from '@/domain/transport';

type OptionFields = Omit<TransportOption, 'id' | 'kind' | 'name' | 'pros'> & { pros?: string[] };

/** Fabrique d'options dont l'identifiant est préfixé par la ville (`rome-uber`). */
export function optionFactory(cityKey: string) {
  return (id: string, kind: TransportKind, name: string, fields: OptionFields): TransportOption => ({
    id: `${cityKey}-${id}`,
    kind,
    name,
    ...fields,
    pros: fields.pros ?? [],
  });
}

/** Adresse de recherche web (repli quand on ne connaît pas l'opérateur local). */
export function webSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
