import { useLocalSearchParams } from 'expo-router';

import { useRow } from '@/data/db';
import { canView } from '@/domain/permissions';
import { TripUnavailable } from '@/features/trip';

import { ExpenseForm } from './ExpenseForm';
import { ExpenseUnavailable } from './ExpenseUnavailable';
import { SettlementDetail } from './SettlementDetail';
import { useExpenseContext } from './useExpenseContext';

/** Détail d'une dépense (formulaire de modification) ou d'un remboursement (lecture seule). */
export default function ExpenseDetailScreen() {
  const ctx = useExpenseContext();
  const params = useLocalSearchParams<{ expenseId?: string | string[] }>();
  const expenseId = Array.isArray(params.expenseId) ? params.expenseId[0] : params.expenseId;
  const expense = useRow('expenses', expenseId);

  if (!ctx) return <TripUnavailable />;
  // Supprimée entre-temps, ou dépense perso de quelqu'un d'autre : on explique au lieu de planter.
  if (!expense || expense.tripId !== ctx.tripId || !canView(expense, ctx.me.id, ctx.trip)) {
    return <ExpenseUnavailable tripId={ctx.tripId} />;
  }
  if (expense.kind === 'settlement') return <SettlementDetail ctx={ctx} settlement={expense} />;
  // La clé recrée le formulaire si la dépense change ailleurs ou si l'on change d'identité.
  return <ExpenseForm key={`${expense.id}:${expense.updatedAt}:${ctx.me.id}`} ctx={ctx} expense={expense} />;
}
