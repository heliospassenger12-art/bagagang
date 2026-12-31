/**
 * Traductions. L'app est en français pour l'instant ; tous les textes passent
 * par `t('section.cle')` pour que l'anglais puisse être ajouté sans toucher
 * aux écrans (il suffira d'un dossier `en/` reprenant les mêmes clés).
 *
 * Chaque fonctionnalité possède son fichier dans `src/i18n/fr/` et y ajoute
 * ses propres clés.
 */
import { fr } from './fr';

type Dictionary = typeof fr;

type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : T[K] extends Record<string, unknown>
      ? Leaves<T[K], `${Prefix}${K}.`>
      : never;
}[keyof T & string];

/** Toutes les clés de traduction valides, ex. `'common.cancel'`. */
export type TKey = Leaves<Dictionary>;

export type TParams = Record<string, string | number>;

function lookup(dictionary: unknown, key: string): string | undefined {
  let node: unknown = dictionary;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

/**
 * Traduit une clé. Les variables s'écrivent `{nom}` dans le texte :
 * `t('checklists.progress', { done: 12, total: 20 })` → « 12/20 effectués ».
 */
export function t(key: TKey, params?: TParams): string {
  const template = lookup(fr, key) ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/**
 * Pluriel français : choisit `cle.one` (0 ou 1) ou `cle.other` (2 et plus) et
 * fournit `{count}`. Les deux sous-clés doivent exister dans le dictionnaire.
 */
export function tn(baseKey: string, count: number, params?: TParams): string {
  const form = count < 2 ? 'one' : 'other';
  return t(`${baseKey}.${form}` as TKey, { count, ...params });
}

/** « de » ou « d’ » devant un prénom : Album de Léa, Album d’Hugo, Album d’Élise. */
export function dePrefix(name: string): string {
  const first = name.trim().charAt(0).toLowerCase().normalize('NFD').charAt(0);
  return first !== '' && 'aeiouyh'.includes(first) ? 'd’' : 'de ';
}

/** Langue de l'interface (pour les formats de date et de nombre). */
export const LOCALE = 'fr-FR';

/** « 1 670 » : un nombre entier écrit à la française, milliers séparés par une espace fine. */
export function formatCount(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}
