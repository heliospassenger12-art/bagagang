/**
 * Base de données locale d'Escale.
 *
 * Aujourd'hui : toutes les tables vivent en mémoire (Zustand) et sont
 * enregistrées sur le téléphone (AsyncStorage). Demain : ce même magasin sert
 * de cache local, et un moteur de synchro (Supabase) s'y branche via
 * `db.subscribe` (changements locaux à envoyer) et `db.applyRemote`
 * (changements reçus en temps réel). Les écrans n'ont pas à changer.
 *
 * RÈGLE : les écrans ne modifient jamais ce magasin directement. Ils lisent
 * avec les hooks (`useRows`, `useRow`) et écrivent via `src/services/*`.
 */
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sameContent } from '@/domain/sameContent';
import type { BaseEntity, ID, ISODateTime, TableName, Tables } from '@/domain/types';

import { debouncedStorage } from './storage';

export type TableState = { [K in TableName]: Record<ID, Tables[K]> };

const TABLE_NAMES: TableName[] = [
  'users',
  'trips',
  'checklists',
  'checklistItems',
  'expenses',
  'albums',
  'media',
  'messages',
  'planEvents',
  'tickets',
  'postcards',
  'montages',
  'subgroups',
  'tripInterests',
  'profiles',
];

function emptyTables(): TableState {
  return {
    users: {},
    trips: {},
    checklists: {},
    checklistItems: {},
    expenses: {},
    albums: {},
    media: {},
    messages: {},
    planEvents: {},
    tickets: {},
    postcards: {},
    montages: {},
    subgroups: {},
    tripInterests: {},
    profiles: {},
  };
}

/** Un changement élémentaire, au format attendu par un futur moteur de synchro. */
export interface Change<K extends TableName = TableName> {
  table: K;
  op: 'upsert' | 'delete';
  id: ID;
  row: Tables[K] | null;
  /** La ligne telle qu'elle était, pour une modification ou une suppression faite ici (rien à la création). */
  before?: Tables[K];
  at: ISODateTime;
  origin: 'local' | 'remote';
  /** Seuls des champs gardés ici ont changé (`LOCAL_ONLY_FIELDS`, src/domain/sync.ts) : la ligne ne part pas pour autant. */
  aside?: boolean;
}

export const useDbStore = create<TableState>()(
  persist(() => emptyTables(), {
    name: 'escale.db.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
    // Tolère l'ajout de nouvelles tables dans une version ultérieure.
    merge: (persisted, current) => ({ ...current, ...((persisted as Partial<TableState>) ?? {}) }),
  }),
);

type Listener = (change: Change) => void;
const listeners = new Set<Listener>();

function emit(change: Change) {
  listeners.forEach((listener) => {
    try {
      listener(change);
    } catch (error) {
      console.warn('[db] listener error', error);
    }
  });
}

export function nowIso(): ISODateTime {
  return new Date().toISOString();
}

function writeRow<K extends TableName>(table: K, row: Tables[K]) {
  useDbStore.setState((state) => ({ [table]: { ...state[table], [row.id]: row } }) as Partial<TableState>);
}

function deleteRow<K extends TableName>(table: K, id: ID) {
  useDbStore.setState((state) => {
    if (!(id in state[table])) return state;
    const next = { ...state[table] };
    delete next[id];
    return { [table]: next } as Partial<TableState>;
  });
}

export const db = {
  get<K extends TableName>(table: K, id: ID | null | undefined): Tables[K] | undefined {
    if (!id) return undefined;
    return useDbStore.getState()[table][id];
  },

  list<K extends TableName>(table: K, predicate?: (row: Tables[K]) => boolean): Tables[K][] {
    const rows = Object.values(useDbStore.getState()[table]) as Tables[K][];
    return predicate ? rows.filter(predicate) : rows;
  },

  /** Ajoute une ligne complète (l'appelant fournit id / createdAt / updatedAt, voir `newEntity`). */
  insert<K extends TableName>(table: K, row: Tables[K]): Tables[K] {
    writeRow(table, row);
    emit({ table, op: 'upsert', id: row.id, row, at: nowIso(), origin: 'local' });
    return row;
  },

  /** Modifie une ligne existante et met à jour `updatedAt`. Renvoie `undefined` si elle n'existe pas. */
  update<K extends TableName>(table: K, id: ID, patch: Partial<Tables[K]>): Tables[K] | undefined {
    const current = db.get(table, id);
    if (!current) return undefined;
    const row = { ...current, ...patch, id: current.id, updatedAt: nowIso() } as Tables[K];
    writeRow(table, row);
    emit({ table, op: 'upsert', id, row, before: current, at: row.updatedAt, origin: 'local' });
    return row;
  },

  /** Range une ligne dont seuls des champs propres à ce téléphone ont changé : `updatedAt` reste, la ligne n'est pas renvoyée. */
  putAside<K extends TableName>(table: K, row: Tables[K]): void {
    writeRow(table, row);
    emit({ table, op: 'upsert', id: row.id, row, at: nowIso(), origin: 'local', aside: true });
  },

  remove<K extends TableName>(table: K, id: ID): void {
    const before = db.get(table, id);
    if (!before) return;
    deleteRow(table, id);
    emit({ table, op: 'delete', id, row: null, before, at: nowIso(), origin: 'local' });
  },

  /** Supprime toutes les lignes correspondant au filtre. Renvoie les lignes supprimées. */
  removeWhere<K extends TableName>(table: K, predicate: (row: Tables[K]) => boolean): Tables[K][] {
    const removed = db.list(table, predicate);
    removed.forEach((row) => db.remove(table, row.id));
    return removed;
  },

  /** Écoute tous les changements (futur moteur de synchro, transport temps réel du chat…). */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /**
   * Applique un changement venu du serveur (moteur de synchro, `src/services/sync/`). Jamais renvoyé au serveur.
   * `serverWins` : la version lue sur le serveur fait foi, même si l'heure du téléphone la dit plus ancienne
   * (un téléphone à l'heure fausse ne doit pas ignorer les corrections des autres). Le moteur ne l'utilise que
   * quand aucun changement local n'attend d'être envoyé.
   *
   * Une ligne qui n'apporte rien de nouveau n'est pas réécrite : le moteur relit la dernière minute à chaque passage, et une
   * copie neuve de la même ligne redessinerait les écrans toutes les trente secondes (livre à refaire, carte qui se recadre).
   */
  applyRemote<K extends TableName>(change: Omit<Change<K>, 'origin'>, options: { serverWins?: boolean } = {}): void {
    if (change.op === 'delete') {
      if (!db.get(change.table, change.id)) return;
      deleteRow(change.table, change.id);
    } else if (change.row) {
      const current = db.get(change.table, change.id) as BaseEntity | undefined;
      // « Le dernier qui écrit gagne » : on ignore une version plus ancienne que la nôtre.
      if (!options.serverWins && current && current.updatedAt > (change.row as BaseEntity).updatedAt) return;
      if (current && sameContent(current, change.row)) return;
      writeRow(change.table, change.row);
    }
    emit({ ...change, origin: 'remote' } as Change);
  },

  /**
   * Remplace l'état complet des tables, sans prévenir les abonnés (utilisé une seule fois : quand le
   * téléphone se relie à un compte, l'identifiant local de la personne devient celui du compte).
   */
  replaceAll(tables: TableState): void {
    useDbStore.setState(tables, true);
  },

  /** Efface toutes les données (réglages > réinitialiser). */
  reset(): void {
    useDbStore.setState(emptyTables(), true);
  },

  tableNames(): TableName[] {
    return TABLE_NAMES;
  },
};

// ---------------------------------------------------------------------------
// Lecture depuis les écrans (hooks réactifs)
// ---------------------------------------------------------------------------

/** Toute une table, indexée par id. La référence ne change que si la table change. */
export function useTable<K extends TableName>(table: K): Record<ID, Tables[K]> {
  return useDbStore((state) => state[table]) as Record<ID, Tables[K]>;
}

/** Une ligne par id (ou `undefined`). */
export function useRow<K extends TableName>(table: K, id: ID | null | undefined): Tables[K] | undefined {
  return useDbStore((state) => (id ? state[table][id] : undefined)) as Tables[K] | undefined;
}

/**
 * Les lignes d'une table qui passent le filtre. `deps` liste les valeurs dont
 * dépend le filtre (comme pour `useMemo`), ex. `[tripId, currentUserId]`.
 */
export function useRows<K extends TableName>(
  table: K,
  predicate: (row: Tables[K]) => boolean,
  deps: readonly unknown[],
): Tables[K][] {
  const rows = useTable(table);
  // La liste de dépendances est fournie par l'appelant (comme pour `useMemo`).
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  return useMemo(() => (Object.values(rows) as Tables[K][]).filter(predicate), [rows, ...deps]);
}
