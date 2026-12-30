import { formatMoney, getCurrency } from '@/domain/money';
import { readRepaidAmount } from '@/domain/payments';
import type { CurrencyCode } from '@/domain/types';
import { t } from '@/i18n';
import { Text, TextField } from '@/ui';

export interface RepaidAmountFieldProps {
  /** Texte saisi ; au départ, tout ce qui est dû (`pasteAmount`). */
  value: string;
  onChangeText: (text: string) => void;
  dueMinor: number;
  currency: CurrencyCode;
  testID?: string;
}

/** Montant d'un remboursement : tout ce qui est dû, une partie, ou un compte rond. Dit aussitôt ce qu'il restera. */
export function RepaidAmountField({ value, onChangeText, dueMinor, currency, testID }: RepaidAmountFieldProps) {
  const { amountMinor, restMinor } = readRepaidAmount(value, dueMinor, currency);
  const helper =
    restMinor === 0
      ? t('payments.amountAll')
      : t(restMinor > 0 ? 'payments.amountRest' : 'payments.amountOver', { amount: formatMoney(Math.abs(restMinor), currency) });
  return (
    <TextField
      label={t('payments.amount')}
      value={value}
      onChangeText={onChangeText}
      keyboardType="decimal-pad"
      inputMode="decimal"
      selectTextOnFocus
      right={<Text tone="secondary">{getCurrency(currency).symbol}</Text>}
      error={amountMinor === null ? t('payments.amountInvalid') : undefined}
      helper={helper}
      testID={testID}
    />
  );
}
