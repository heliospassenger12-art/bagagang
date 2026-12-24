/**
 * Listes (valise, to-do) : toutes les écritures.
 * Règles : une liste est privée par défaut ; seul son propriétaire la renomme,
 * la supprime ou change son partage ; toute personne qui la voit peut cocher
 * et ajouter des lignes.
 */
import { db, nowIso } from '@/data/db';
import { newEntity } from '@/data/ids';
import { getTemplate } from '@/domain/checklistTemplates';
import { buildItemsFromTemplate, nextSortIndex, toggleItemPatch } from '@/domain/checklists';
import { adaptTemplateItems, sanitizePackingContext, type PackingContext } from '@/domain/packingPlan';
import { normalizeSearch } from '@/domain/places';
import { PRIVATE, normalizeShare, type ShareSettings } from '@/domain/permissions';
import type { Checklist, ChecklistCategory, ChecklistItem, ChecklistKind, ID } from '@/domain/types';

import { ServiceError } from './errors';
import {
  applyShare,
  requireCanContribute,
  requireCanManage,
  requireRow,
  requireText,
  requireTripMember,
} from './guards';

export interface ChecklistInput {
  tripId: ID;
  title: string;
  kind: ChecklistKind;
  /** Modèle à utiliser pour pré-remplir la liste (ex. `packing-beach`). */
  templateKey?: string | null;
  /**
   * Liste sur mesure (durée, saison, activités, nombre de personnes ; `packingContext`) : valise perso,
   * matériel commun ou to-do « Préparatifs ». Absent : le modèle tel quel.
   */
  packing?: PackingContext | null;
  /** Valise d'un compagnon : combien de bébés, d'enfants, de chiens ou de chats (1 par défaut). */
  companionCount?: number;
  /** Privé par défaut. */
  share?: ShareSettings;
}

export async function createChecklist(input: ChecklistInput, actorId: ID): Promise<Checklist> {
  const trip = requireTripMember(input.tripId, actorId);
  const template = input.templateKey ? getTemplate(input.templateKey) : undefined;
  const share = normalizeShare(input.share ?? PRIVATE, actorId, trip);
  const checklist: Checklist = {
    ...newEntity(),
    tripId: input.tripId,
    title: requireText(input.title, 'title'),
    kind: input.kind,
    templateKey: template?.key ?? null,
    ownerId: actorId,
    ...share,
  };
  db.insert('checklists', checklist);
  if (template) {
    const items = buildItemsFromTemplate(
      { ...template, items: adaptTemplateItems(template, sanitizePackingContext(input.packing), input.companionCount) },
      { checklistId: checklist.id, tripId: checklist.tripId, addedBy: actorId },
      newEntity,
    );
    items.forEach((item) => db.insert('checklistItems', item));
  }
  return checklist;
}

export async function renameChecklist(checklistId: ID, title: string, actorId: ID): Promise<Checklist> {
  const checklist = requireRow('checklists', checklistId);
  requireCanManage(checklist, actorId);
  return db.update('checklists', checklistId, { title: requireText(title, 'title') }) ?? checklist;
}

/** Passe la liste en privé, partagée au groupe ou à certains participants. */
export async function setChecklistShare(checklistId: ID, share: ShareSettings, actorId: ID): Promise<Checklist> {
  return applyShare('checklists', checklistId, share, actorId);
}

export async function deleteChecklist(checklistId: ID, actorId: ID): Promise<void> {
  const checklist = requireRow('checklists', checklistId);
  requireCanManage(checklist, actorId);
  db.removeWhere('checklistItems', (item) => item.checklistId === checklistId);
  db.remove('checklists', checklistId);
}

export interface ChecklistItemInput {
  label: string;
  category: ChecklistCategory;
  quantity?: number;
}

function cleanQuantity(quantity: number | undefined): number {
  if (quantity === undefined || !Number.isFinite(quantity)) return 1;
  return Math.min(99, Math.max(1, Math.round(quantity)));
}

export async function addChecklistItem(checklistId: ID, input: ChecklistItemInput, actorId: ID): Promise<ChecklistItem> {
  const checklist = requireRow('checklists', checklistId);
  requireCanContribute(checklist, actorId);
  const siblings = db.list('checklistItems', (item) => item.checklistId === checklistId);
  const item: ChecklistItem = {
    ...newEntity(),
    checklistId,
    tripId: checklist.tripId,
    label: requireText(input.label, 'label'),
    category: input.category,
    quantity: cleanQuantity(input.quantity),
    done: false,
    doneBy: null,
    doneAt: null,
    addedBy: actorId,
    sortIndex: nextSortIndex(siblings),
  };
  return db.insert('checklistItems', item);
}

/**
 * « À emporter » d'une excursion → sa valise : ajoute ce qui n'y est pas déjà (sans tenir compte de la casse ni des
 * accents). `checklistId` absent : une valise privée est créée. Renvoie le nombre de lignes ajoutées.
 */
export async function addToPackingList(
  target: { tripId: ID; checklistId: ID | null; newTitle: string },
  labels: readonly string[],
  actorId: ID,
): Promise<{ checklistId: ID; added: number }> {
  const checklistId = target.checklistId ?? (await createChecklist({ tripId: target.tripId, title: target.newTitle, kind: 'packing' }, actorId)).id;
  const known = new Set(db.list('checklistItems', (item) => item.checklistId === checklistId).map((item) => normalizeSearch(item.label)));
  let added = 0;
  for (const label of labels) {
    const key = normalizeSearch(label);
    if (!label.trim() || known.has(key)) continue;
    known.add(key);
    await addChecklistItem(checklistId, { label, category: 'gear' }, actorId);
    added += 1;
  }
  return { checklistId, added };
}

function requireItemAccess(itemId: ID, actorId: ID): ChecklistItem {
  const item = requireRow('checklistItems', itemId);
  const checklist = requireRow('checklists', item.checklistId);
  requireCanContribute(checklist, actorId);
  return item;
}

export async function updateChecklistItem(
  itemId: ID,
  patch: Partial<ChecklistItemInput>,
  actorId: ID,
): Promise<ChecklistItem> {
  const item = requireItemAccess(itemId, actorId);
  const next: Partial<ChecklistItem> = {};
  if (patch.label !== undefined) next.label = requireText(patch.label, 'label');
  if (patch.category !== undefined) next.category = patch.category;
  if (patch.quantity !== undefined) next.quantity = cleanQuantity(patch.quantity);
  return db.update('checklistItems', itemId, next) ?? item;
}

/** Coche ou décoche une ligne. On retient qui a coché et quand (affiché sur les listes partagées). */
export async function toggleChecklistItem(itemId: ID, actorId: ID): Promise<ChecklistItem> {
  const item = requireItemAccess(itemId, actorId);
  return db.update('checklistItems', itemId, toggleItemPatch(item, actorId, nowIso())) ?? item;
}

export async function deleteChecklistItem(itemId: ID, actorId: ID): Promise<void> {
  requireItemAccess(itemId, actorId);
  db.remove('checklistItems', itemId);
}

/** Décoche toutes les lignes (pour réutiliser la liste au retour, par exemple). */
export async function uncheckAllItems(checklistId: ID, actorId: ID): Promise<number> {
  const checklist = requireRow('checklists', checklistId);
  requireCanContribute(checklist, actorId);
  const done = db.list('checklistItems', (item) => item.checklistId === checklistId && item.done);
  done.forEach((item) => db.update('checklistItems', item.id, { done: false, doneBy: null, doneAt: null }));
  return done.length;
}

/** Supprime les lignes déjà effectuées. Réservé au propriétaire de la liste. */
export async function deleteDoneItems(checklistId: ID, actorId: ID): Promise<number> {
  const checklist = requireRow('checklists', checklistId);
  requireCanManage(checklist, actorId);
  return db.removeWhere('checklistItems', (item) => item.checklistId === checklistId && item.done).length;
}

/**
 * Copie une liste (avec ses lignes, toutes décochées) pour l'utilisateur :
 * la copie lui appartient et repart en privé. Pratique pour reprendre la
 * valise partagée d'un autre et l'adapter.
 */
export async function duplicateChecklist(checklistId: ID, title: string, actorId: ID): Promise<Checklist> {
  const source = requireRow('checklists', checklistId);
  requireCanContribute(source, actorId);
  if (!db.get('trips', source.tripId)) throw new ServiceError('not-found', 'trip');
  const copy: Checklist = {
    ...newEntity(),
    tripId: source.tripId,
    title: requireText(title, 'title'),
    kind: source.kind,
    templateKey: source.templateKey,
    ownerId: actorId,
    ...PRIVATE,
  };
  db.insert('checklists', copy);
  db.list('checklistItems', (item) => item.checklistId === checklistId)
    .sort((a, b) => a.sortIndex - b.sortIndex)
    .forEach((item, index) => {
      db.insert('checklistItems', {
        ...item,
        ...newEntity(),
        checklistId: copy.id,
        done: false,
        doneBy: null,
        doneAt: null,
        addedBy: actorId,
        sortIndex: index,
      });
    });
  return copy;
}
