/**
 * Petits outils d'affichage partagés par les écrans de dépenses :
 * icônes des catégories, noms des personnes, phrase d'un remboursement, retour arrière.
 */
import { router } from 'expo-router';

import { displayName } from '@/data/hooks';
import { deviceTimeZone, formatRelativeDay, formatTime, zonedDayOf } from '@/domain/dates';
import type { Expense, ExpenseCategory, ID, ISODate, User } from '@/domain/types';
import { t } from '@/i18n';
import type { IconName } from '@/ui';

import { settlementReceiver } from './expenseModel';

export const CATEGORY_ICONS: Record<ExpenseCategory, IconName> = {
  lodging: 'bed-outline',
  transport: 'airplane-outline',
  food: 'restaurant-outline',
  groceries: 'cart-outline',
  activities: 'ticket-outline',
  shopping: 'bag-handle-outline',
  other: 'pricetag-outline',
};

/** Icône d'un remboursement (deux flèches qui se croisent). */
export const SETTLEMENT_ICON: IconName = 'swap-horizontal';

/** Jour d'une dépense : « Aujourd’hui », « Hier », sinon « Vendredi 11 décembre ». */
export function dayLabel(day: ISODate): string {
  const text = formatRelativeDay(day);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Prénom d'un participant (« ? » s'il a quitté le voyage). */
export function nameOf(usersById: Record<ID, User>, id: ID): string {
  return usersById[id]?.name ?? '?';
}

/** Prénom, ou « Moi » pour l'identité affichée (listes de choix). */
export function nameOrMe(usersById: Record<ID, User>, id: ID, meId: ID): string {
  return displayName(usersById[id], meId, t('common.me'));
}

/** « Payé par Léa » / « Payé par vous ». */
export function paidByLabel(expense: Expense, usersById: Record<ID, User>, meId: ID): string {
  return expense.paidBy === meId
    ? t('expenses.row.paidByYou')
    : t('expenses.row.paidBy', { name: nameOf(usersById, expense.paidBy) });
}

/** « Modifiée par Léa, hier à 18:05 », ou `null` si personne n'y a touché depuis son ajout. */
export function editedLabel(expense: Expense, usersById: Record<ID, User>, meId: ID): string | null {
  const { editedBy, editedAt } = expense;
  if (!editedBy || !editedAt) return null;
  const zone = deviceTimeZone();
  const day = formatRelativeDay(zonedDayOf(editedAt, zone));
  const when = { day: day.charAt(0).toLowerCase() + day.slice(1), time: formatTime(editedAt, zone) };
  return editedBy === meId
    ? t('expenses.form.editedByYou', when)
    : t('expenses.form.editedBy', { name: nameOf(usersById, editedBy), ...when });
}

/** « Malik a remboursé Léa », accordé quand l'identité affichée est concernée. */
export function settlementLabel(settlement: Expense, usersById: Record<ID, User>, meId: ID): string {
  const from = settlement.paidBy;
  const to = settlementReceiver(settlement);
  if (from === meId) return t('expenses.settlement.youPaid', { to: nameOf(usersById, to) });
  if (to === meId) return t('expenses.settlement.paidYou', { from: nameOf(usersById, from) });
  return t('expenses.settlement.other', { from: nameOf(usersById, from), to: nameOf(usersById, to) });
}

/** Adresse de l'onglet « Dépenses » d'un voyage. */
export function expensesHref(tripId: ID): string {
  return `/trip/${tripId}/expenses`;
}

/**
 * Quitte un écran poussé au-dessus des onglets. Si l'écran a été ouvert
 * directement (lien, rechargement de la page web), il n'y a pas d'écran
 * précédent : on va alors sur l'onglet « Dépenses ».
 */
export function leaveToExpenses(tripId: ID): void {
  if (router.canGoBack()) router.back();
  else router.replace(expensesHref(tripId));
}
