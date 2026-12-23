import type { ExpenseCategory } from '@/domain/types';
import { t } from '@/i18n';
import { EmptyState } from '@/ui';

/** Aucune dépense encore : un message simple et un seul bouton (les tuiles de catégories ont été retirées, jugées gênantes). */
export function ExpensesEmpty({ onAdd }: { onAdd: (category?: ExpenseCategory) => void }) {
  return (
    <EmptyState
      icon="wallet-outline"
      title={t('expenses.empty.groupTitle')}
      message={t('expenses.empty.groupMessage')}
      actionLabel={t('expenses.add')}
      onAction={() => onAdd()}
      testID="expenses-empty"
    />
  );
}
