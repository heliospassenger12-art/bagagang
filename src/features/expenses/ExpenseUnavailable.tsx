import { StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

import { leaveToExpenses } from './expenseDisplay';

export interface ExpenseUnavailableProps {
  tripId: ID;
}

/** Affiché quand la dépense a été supprimée ou n'est plus visible par l'identité affichée. */
export function ExpenseUnavailable({ tripId }: ExpenseUnavailableProps) {
  const leave = () => leaveToExpenses(tripId);
  return (
    <Screen header={<ScreenHeader look="money" title={t('expenses.form.editTitle')} back={leave} />} testID="expense-unavailable">
      <View style={styles.center}>
        <EmptyState
          sticker="cones"
          title={t('expenses.unavailable.title')}
          message={t('expenses.unavailable.message')}
          actionLabel={t('expenses.unavailable.back')}
          onAction={leave}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
