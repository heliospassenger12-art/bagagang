/**
 * « Mes papiers » : photos ou fichiers de ses papiers (carte d'identité, passeport, autorisation
 * comme l'ESTA), rangés dans l'app pour les montrer au guichet.
 *
 * Règles :
 * - ce sont des données TRÈS personnelles : elles restent sur le téléphone de leur titulaire
 *   (session de l'appareil, jamais synchronisées, jamais partagées) ;
 * - on ne voit et ne modifie QUE ses propres papiers ;
 * - une alerte « ! » reste affichée tant qu'il manque un papier DEMANDÉ par le pays du voyage
 *   (relevé officiel `EntryRule`) ; sans relevé (France, pays inconnu), aucune alerte.
 */
import type { EntryRule } from './entryRules';
import type { ID, ISODateTime, TicketFileKind } from './types';

export type PaperKind = 'id-card' | 'passport' | 'authorization';

export interface TravelPaper {
  id: ID;
  kind: PaperKind;
  /** Autorisation : son nom court (« ESTA », « ETA »), pour la retrouver pays par pays. */
  name: string | null;
  /** Chemin RELATIF dans le dossier `papers` du téléphone. */
  file: string;
  fileKind: TicketFileKind;
  addedAt: ISODateTime;
}

export interface PaperSlot {
  kind: PaperKind;
  /** Nom de l'autorisation (« ESTA »), sinon `null`. */
  name: string | null;
}

/** Emplacements proposés : identité (carte et/ou passeport selon le pays), puis l'autorisation demandée
 * (sans pays : celles déjà rangées). */
export function paperSlots(rule: EntryRule | null, papers: readonly TravelPaper[] = []): PaperSlot[] {
  const slots: PaperSlot[] =
    rule?.document === 'passport'
      ? [{ kind: 'passport', name: null }]
      : [
          { kind: 'id-card', name: null },
          { kind: 'passport', name: null },
        ];
  if (rule?.authorization) slots.push({ kind: 'authorization', name: rule.authorization.name });
  // Sans pays précis (« Mes papiers » du compte) : on montre aussi les autorisations déjà rangées.
  if (!rule) {
    for (const paper of papers) {
      if (paper.kind !== 'authorization') continue;
      if (!slots.some((slot) => slot.kind === 'authorization' && slot.name === paper.name)) {
        slots.push({ kind: 'authorization', name: paper.name });
      }
    }
  }
  return slots;
}

/** Papier rangé pour cet emplacement (le plus récent), s'il y en a un. */
export function paperFor(slot: PaperSlot, papers: readonly TravelPaper[]): TravelPaper | undefined {
  return [...papers]
    .filter((paper) => paper.kind === slot.kind && (slot.kind !== 'authorization' || paper.name === slot.name))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))[0];
}

/** Ce qui manque pour ce pays : `identity` (pièce demandée) et/ou `authorization`. Vide sans relevé. */
export function missingPapers(rule: EntryRule | null, papers: readonly TravelPaper[]): ('identity' | 'authorization')[] {
  if (!rule) return [];
  const missing: ('identity' | 'authorization')[] = [];
  const has = (kind: PaperKind, name: string | null = null) => paperFor({ kind, name }, papers) !== undefined;
  const identity = rule.document === 'passport' ? has('passport') : has('passport') || has('id-card');
  if (!identity) missing.push('identity');
  if (rule.authorization && !has('authorization', rule.authorization.name)) missing.push('authorization');
  return missing;
}
