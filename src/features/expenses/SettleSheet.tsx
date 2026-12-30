import { useState } from 'react';
import { View } from 'react-native';

import type { Transfer } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import { pasteAmount, readRepaidAmount } from '@/domain/payments';
import type { CurrencyCode, ID, User } from '@/domain/types';
import { RepaidAmountField } from '@/features/payments';
import { t } from '@/i18n';
import { Button, Sheet, useTheme } from '@/ui';

import { nameOf } from './expenseDisplay';
import { TransferNames } from './TransferNames';

export interface SettleSheetProps {
  visible: boolean;
  onClose: () => void;
  transfer: Transfer;
  usersById: Record<ID, User>;
  currency: CurrencyCode;
  /** « Oui, c'est remboursé » : enregistre ce montant (l'écran s'en charge). */
  onSave: (amountMinor: number) => void;
  saving?: boolean;
}

/** Feuille « C'est remboursé ? » : qui, à qui, et combien. Le montant est déjà rempli ; on peut n'en rendre qu'une partie. */
export function SettleSheet({ visible, onClose, transfer, usersById, currency, onSave, saving }: SettleSheetProps) {
  const { spacing } = useTheme();
  const [text, setText] = useState(() => pasteAmount(transfer.amountMinor, currency));
  const { amountMinor } = readRepaidAmount(text, transfer.amountMinor, currency);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('expenses.balances.sheetTitle')}
      scroll
      footer={
        <Button
          title={t('expenses.balances.sheetSave')}
          icon="checkmark-circle"
          onPress={() => {
            if (amountMinor !== null) onSave(amountMinor);
          }}
          disabled={amountMinor === null}
          loading={saving}
          fullWidth
          accessibilityLabel={t('expenses.balances.sheetSaveA11y', {
            amount: formatMoney(amountMinor ?? 0, currency),
            from: nameOf(usersById, transfer.from),
            to: nameOf(usersById, transfer.to),
          })}
          testID="settle-save"
        />
      }
      testID="settle-sheet">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
        <TransferNames transfer={transfer} usersById={usersById} />
        <RepaidAmountField
          value={text}
          onChangeText={setText}
          dueMinor={transfer.amountMinor}
          currency={currency}
          testID="settle-amount"
        />
      </View>
    </Sheet>
  );
}
