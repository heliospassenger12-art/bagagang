import type { TripContext } from '@/data/hooks';
import { formatMoney } from '@/domain/money';
import type { Expense } from '@/domain/types';
import { t } from '@/i18n';
import { sendTextMessage } from '@/services/chat';
import { deleteExpense } from '@/services/expenses';
import { withUndo, type Undo } from '@/services/undo';
import { confirm } from '@/ui';

import { nameOf } from './expenseDisplay';
import { settlementReceiver } from './expenseModel';

/**
 * Supprime une dépense ou un remboursement, après confirmation. `removed` : faux si la personne renonce ; `undo` : de quoi revenir en arrière.
 *
 * Tout participant peut supprimer une dépense commune. Quand elle vient d'un AUTRE, la question la nomme, et un
 * message de celui qui supprime le dit dans la discussion : la base ne garde pas qui a supprimé quoi.
 */
export async function removeExpense(expense: Expense, { me, usersById }: Pick<TripContext, 'me' | 'usersById'>): Promise<{ removed: boolean; undo: Undo | null }> {
  const isSettlement = expense.kind === 'settlement';
  const fromAnother = expense.ownerId !== me.id;
  const details = {
    name: nameOf(usersById, expense.ownerId),
    amount: formatMoney(expense.amountMinor, expense.currency),
    title: isSettlement
      ? t('expenses.settlement.other', { from: nameOf(usersById, expense.paidBy), to: nameOf(usersById, settlementReceiver(expense)) })
      : expense.title,
  };
  const ask = isSettlement
    ? { title: t('expenses.settlement.deleteTitle'), message: t('expenses.settlement.deleteMessage') }
    : {
        title: t('expenses.form.deleteTitle'),
        message: t(expense.visibility === 'group' ? 'expenses.form.deleteMessage' : 'expenses.form.deleteMessagePrivate'),
      };
  const texts = isSettlement ? 'expenses.settlement' : 'expenses.form';
  const accepted = await confirm({
    ...(fromAnother ? { title: t(`${texts}.deleteOtherTitle`, details), message: t(`${texts}.deleteOtherMessage`, details) } : ask),
    confirmLabel: t('common.delete'),
    destructive: true,
  });
  if (!accepted) return { removed: false, undo: null };
  const undo = await withUndo(expense.tripId, () => deleteExpense(expense.id, me.id));
  if (fromAnother) await sendTextMessage(expense.tripId, me.id, t(`${texts}.deletedNews`, details));
  // Le message est parti au groupe : on ne revient plus en arrière sans le leur dire.
  return { removed: true, undo: fromAnother ? null : undo };
}
