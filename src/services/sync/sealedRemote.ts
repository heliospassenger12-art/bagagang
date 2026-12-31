/**
 * Le serveur, vu à travers le chiffrement : tout ce qui part est chiffré, tout ce qui arrive est
 * déchiffré. Le moteur de synchro et les écrans ne voient que du contenu lisible.
 *
 * Règles de sécurité :
 * - un voyage dont on a la clé n'est jamais envoyé en clair, et une ligne en clair reçue pour lui est
 *   ignorée (le serveur ne peut ni la modifier, ni « revenir en arrière ») ;
 * - une ligne illisible est ignorée, jamais affichée ni enregistrée ;
 * - tant que la base n'est pas prête (`sealing_version`), rien ne change.
 */
import {
  CLEAR_COLUMNS,
  fileKey,
  isSealable,
  NEUTRAL_VALUES,
  openCard,
  openJson,
  openRow,
  pickCard,
  readOwnCard,
  PRIVATE_USER_COLUMNS,
  sealContext,
  sealJson,
  sealRow,
  withoutAvatar,
  withoutPrivateColumns,
  type RandomBytes,
} from '@/domain/sealing';
import { withoutSealedOnly } from '@/domain/sealedShape';
import type { RemoteRow } from '@/domain/sync';
import type { ID } from '@/domain/types';

import { RemoteFailure, type Remote } from './remote';

/** Les clés et l'état dont le chiffrement a besoin (`vault.ts` ; un faux dans les tests). */
export interface Vault {
  me(): ID | null;
  /** La base sait garder du contenu chiffré. */
  active(): boolean;
  /** La clé du moment : la seule qui sert à ÉCRIRE. */
  tripKey(tripId: ID): Uint8Array | null;
  /** Toutes les clés du voyage, la plus récente d'abord : le contenu d'avant un changement reste lisible. */
  readingKeys(tripId: ID): Uint8Array[];
  selfKey(): Uint8Array | null;
  /** Faux tant que cet appareil n'a pas relu ses coordonnées en ligne : il ne les remplace pas encore. */
  selfReady(): boolean;
  /** Voyage chiffré, même si sa clé manque ici : rien n'en part et rien n'y est lu en clair. */
  isSealedTrip(tripId: ID): boolean;
  /** Ce téléphone a déjà lu ce voyage chiffré en entier (ou l'a créé) : il peut y écrire sans rien écraser. */
  isOpenedTrip(tripId: ID): boolean;
  /** Trousseau fermé : les clés d'ici datent peut-être, mes fiches en ligne ne remplacent pas celles du téléphone. */
  locked(): boolean;
  /** Ce téléphone crée le trousseau : la fiche privée d'avant le chiffrement est reprise une fois. */
  acceptsClearProfile(): boolean;
  /** Une ligne chiffrée dont on n'a pas la clé vient d'être vue. */
  onLocked(table: string, tripId: ID): void;
  /** Cette personne partage un voyage chiffré avec moi : ses coordonnées ne viennent que de sa carte chiffrée. */
  isSealedCompanion(userId: ID): boolean;
  /**
   * Mes coordonnées en clair : `send` (j'ai un ancien voyage en clair, ses participants les lisent comme avant),
   * `erase` (plus aucun), `keep` (je ne sais pas encore : ne pas toucher à ce qui est en ligne).
   */
  clearContacts(): 'send' | 'erase' | 'keep';
  random: RandomBytes;
}

/** Voyage chiffré dont la clé manque ici, ou pas encore relu avec elle : le changement attend dans la file (il ne part jamais en clair). */
export class MissingKey extends Error {}

/** Ligne reçue mais illisible : elle ne garde que son heure, pour avancer dans la lecture. */
export function isShut(row: RemoteRow): boolean {
  return row.shut === true;
}

function shutRow(row: RemoteRow): RemoteRow {
  return { id: row.id, trip_id: row.trip_id ?? null, synced_at: row.synced_at, shut: true };
}

/** La colonne `sealed` (vide pour un voyage en clair) n'entre jamais dans les données de l'app. */
function withoutSealed(row: RemoteRow): RemoteRow {
  const { sealed: _sealed, ...rest } = row;
  return rest;
}

const scopeOf = (table: string, row: RemoteRow) => (table === 'trips' ? row.id : row.trip_id) as ID;

/** Mes coordonnées chiffrées avec MA clé : un autre de mes appareils les retrouve. */
const selfContext = (me: ID) => sealContext('users', me, me);

function firstOf<T>(keys: readonly Uint8Array[], open: (key: Uint8Array) => T | null): T | null {
  for (const key of keys) {
    const found = open(key);
    if (found !== null) return found;
  }
  return null;
}

export function sealedRemote(base: Remote, vault: Vault): Remote {
  function openProfile(row: RemoteRow, askedFor: boolean): RemoteRow {
    const key = vault.selfKey();
    if (!row.sealed && (!vault.active() || vault.acceptsClearProfile())) return withoutSealed(row);
    if (!key || vault.locked()) return shutRow(row);
    const opened = openRow('profiles', row, key);
    if (opened) return opened;
    if (!askedFor) return shutRow(row);
    // Fiche d'une ancienne clé, perdue avec l'ancien code de secours : comme vide, et plus vieille que tout.
    // (Il n'y en a qu'une par personne : la prochaine la remplacera.)
    const { sealed: _sealed, ...rest } = row;
    return { ...rest, ...NEUTRAL_VALUES.profiles(row), updated_at: '2000-01-01T00:00:00.000Z' };
  }

  function openOne(table: string, row: RemoteRow, askedFor: boolean): RemoteRow {
    if (table === 'profiles') return openProfile(row, askedFor);
    const tripId = scopeOf(table, row);
    const keys = vault.readingKeys(tripId);
    if (keys.length > 0) return firstOf(keys, (key) => openRow(table, row, key)) ?? shutRow(row);
    if (!row.sealed) return vault.isSealedTrip(tripId) ? shutRow(row) : withoutSealed(row);
    vault.onLocked(table, tripId);
    return shutRow(row);
  }

  function openMyself(row: RemoteRow, me: ID): RemoteRow {
    const { sealed, ...rest } = withoutAvatar(row);
    const key = vault.selfKey();
    if (!vault.active()) return rest;
    const card = key && !vault.locked() ? openJson(sealed, key, selfContext(me)) : null;
    if (card) return { ...rest, ...readOwnCard(card) };
    // Illisible, ou en clair (n'importe qui sur le serveur a pu l'écrire, y compris un faux PayPal) : les colonnes sont ABSENTES (et non vides), le téléphone garde les siennes.
    const known: RemoteRow = { ...rest };
    PRIVATE_USER_COLUMNS.forEach((column) => delete known[column]);
    return known;
  }

  async function openUsers(rows: RemoteRow[]): Promise<RemoteRow[]> {
    const me = vault.me();
    const others = rows.map((row) => row.id as ID).filter((id) => id !== me);
    const cards = new Map<ID, RemoteRow>();
    if (vault.active() && others.length > 0) {
      const raws = await base.selectWhere('trip_cards', 'user_id', others);
      raws.sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at)));
      for (const raw of raws) {
        const card = firstOf(vault.readingKeys(raw.trip_id as ID), (key) => openCard(raw.sealed, raw.trip_id as ID, raw.user_id as ID, key));
        if (card) cards.set(raw.user_id as ID, card);
      }
    }
    return rows.map((row) => {
      const id = row.id as ID;
      if (id === me) return openMyself(row, id);
      const rest = withoutAvatar(withoutSealed(row));
      const card = cards.get(id);
      if (card) return { ...rest, ...card };
      return vault.isSealedCompanion(id) ? { ...withoutPrivateColumns(rest), avatar: null } : rest;
    });
  }

  async function openAll(table: string, rows: RemoteRow[], askedFor: boolean): Promise<RemoteRow[]> {
    if (table === 'users') return openUsers(rows);
    return isSealable(table) ? rows.map((row) => openOne(table, row, askedFor)) : rows;
  }

  function sealUser(row: RemoteRow): RemoteRow {
    const key = vault.selfReady() ? vault.selfKey() : null;
    const clear = key ? vault.clearContacts() : 'keep';
    const out: RemoteRow = withoutAvatar(clear === 'erase' ? withoutPrivateColumns(row) : row);
    // `keep`, ou trousseau pas encore ouvert sur cet appareil : on ne touche pas aux coordonnées déjà en ligne.
    if (clear === 'keep') PRIVATE_USER_COLUMNS.forEach((column) => delete out[column]);
    return key ? { ...out, sealed: sealJson(pickCard(row), key, selfContext(row.id as ID), vault.random) } : out;
  }

  /** Clé d'un voyage pour un ENVOI : `null` seulement s'il est vraiment en clair. */
  function keyToSend(tripId: ID): Uint8Array | null {
    const key = vault.tripKey(tripId);
    if (vault.isSealedTrip(tripId) && (!key || !vault.isOpenedTrip(tripId))) throw new MissingKey(tripId);
    return key;
  }

  function sealForTrip(table: string, row: RemoteRow): RemoteRow {
    const key = keyToSend(scopeOf(table, row));
    if (!key) return withoutSealedOnly(table, row);
    try {
      return sealRow(table, row, key, vault.random);
    } catch (error) {
      // Même réponse que la base pour une ligne invalide en clair : refusée tout de suite, et comptée.
      throw new RemoteFailure(error instanceof Error ? error.message : String(error), '23514', 400);
    }
  }

  /** Clé du fichier s'il appartient à un voyage chiffré (`<voyage>/<dossier>/<nom>`). */
  function keyOfFile(storagePath: string): Uint8Array | null {
    const key = keyToSend(storagePath.split('/')[0] as ID);
    return key ? fileKey(key, storagePath) : null;
  }

  return {
    ...base,
    async save(table, row) {
      if (table === 'users') return base.save(table, vault.active() ? sealUser(row) : withoutAvatar(row));
      if (table === 'profiles') {
        if (!vault.active()) return base.save(table, withoutSealedOnly(table, row));
        const key = vault.selfReady() ? vault.selfKey() : null;
        // Trousseau fermé : la fiche partira une fois le code de secours donné (jamais en clair).
        return key ? base.save(table, sealRow(table, row, key, vault.random)) : undefined;
      }
      return base.save(table, isSealable(table) ? sealForTrip(table, row) : row);
    },
    async selectSince(table, since, limit) {
      // Même nombre de lignes qu'au départ (les illisibles sont marquées) : la lecture par pages en dépend.
      return openAll(table, await base.selectSince(table, since, limit), false);
    },
    async selectWhere(table, column, values) {
      return (await openAll(table, await base.selectWhere(table, column, values), true)).filter((row) => !isShut(row));
    },
    async replaceMontageClips(montageId, rows) {
      return base.replaceMontageClips(montageId, rows.map((row) => sealForTrip('montage_clips', row)));
    },
    async uploadFile(storagePath, relativePath, mimeType) {
      return base.uploadFile(storagePath, relativePath, mimeType, keyOfFile(storagePath));
    },
    async downloadFile(storagePath, relativePath) {
      const tripId = storagePath.split('/')[0] as ID;
      if (vault.isSealedTrip(tripId) && !vault.tripKey(tripId)) throw new RemoteFailure('clé du voyage absente', null, 422);
      const keys = vault.readingKeys(tripId);
      if (keys.length === 0) return base.downloadFile(storagePath, relativePath, null);
      for (const [index, key] of keys.entries()) {
        try {
          return await base.downloadFile(storagePath, relativePath, fileKey(key, storagePath));
        } catch (error) {
          // Pas cette clé-là : le fichier date d'avant un changement de clé.
          if (index === keys.length - 1 || !(error instanceof RemoteFailure) || error.status !== 422) throw error;
        }
      }
      return false;
    },
  };
}

/** Toutes les tables chiffrées, pour les tests. */
export const SEALED_TABLES = Object.keys(CLEAR_COLUMNS);
