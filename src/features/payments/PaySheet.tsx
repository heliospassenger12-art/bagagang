import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Transfer } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import { pasteAmount, readRepaidAmount, weroAvailable } from '@/domain/payments';
import { formatPhone } from '@/domain/phone';
import type { CurrencyCode, ID, User } from '@/domain/types';
import { useVisiblePhone } from '@/features/calls';
import { copyText } from '@/features/chat/copyText';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openPaypalPayment } from '@/services/payments';
import { Avatar, Button, Card, Divider, Icon, IconButton, InfoButton, Sheet, Text, useTheme, useToast } from '@/ui';

import { PaypalForm } from './PaypalForm';
import { RepaidAmountField } from './RepaidAmountField';
import { useVisiblePaypalMe } from './useVisiblePaypalMe';

export interface PaySheetProps {
  visible: boolean;
  onClose: () => void;
  tripId: ID;
  currency: CurrencyCode;
  transfer: Transfer;
  /** Celle ou celui qui doit l'argent : l'identité affichée. */
  me: User;
  /** Celle ou celui qui reçoit. */
  recipient: User;
  /** « C'est payé » : enregistre le remboursement de ce montant (l'écran s'en charge). */
  onPaid: (amountMinor: number) => void;
  paying?: boolean;
}

/**
 * Feuille « Rembourser Léa » : le montant (tout ce qui est dû, ou une partie), PayPal (lien avec le montant
 * déjà rempli) ou Wero (numéro et montant à copier), puis « C'est payé ». BagaGang n'encaisse rien : le payeur
 * confirme dans PayPal ou sa banque.
 */
export function PaySheet({ visible, onClose, tripId, currency, transfer, me, recipient, onPaid, paying }: PaySheetProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const handle = useVisiblePaypalMe(recipient, me.id);
  const phone = useVisiblePhone(recipient, me.id);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const [amountText, setAmountText] = useState(() => pasteAmount(transfer.amountMinor, currency));
  const { amountMinor } = readRepaidAmount(amountText, transfer.amountMinor, currency);
  const amount = formatMoney(amountMinor ?? 0, currency);
  const name = recipient.name;
  const euro = weroAvailable(currency);

  const payPaypal = async () => {
    if (amountMinor === null) return;
    try {
      const result = await openPaypalPayment(tripId, { ...transfer, amountMinor }, me.id);
      if (result === 'opened') haptics.selection();
      else toast.show(t('payments.paypalFailed'), { tone: 'danger' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const copy = async (text: string) => {
    const ok = await copyText(text);
    if (ok) haptics.selection();
    // Le toast passerait sous la feuille : on l'écrit dans la feuille même.
    setNote(ok ? t('payments.copied') : t('payments.copyFailed'));
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('payments.sheetTitle', { name })}
      scroll
      footer={
        <Button
          title={t('payments.done')}
          icon="checkmark-circle"
          onPress={() => {
            if (amountMinor !== null) onPaid(amountMinor);
          }}
          disabled={amountMinor === null}
          loading={paying}
          fullWidth
          accessibilityLabel={t('payments.doneA11y')}
          testID="pay-done"
        />
      }
      testID="pay-sheet">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
        {/* --- Qui et combien ------------------------------------------------- */}
        <View style={[styles.top, { gap: spacing.md }]}>
          <Avatar name={name} color={recipient.color} avatar={recipient.avatar} size={44} />
          <View style={styles.flex}>
            <RepaidAmountField
              value={amountText}
              onChangeText={setAmountText}
              dueMinor={transfer.amountMinor}
              currency={currency}
              testID="pay-amount"
            />
          </View>
          <InfoButton
            title={t('payments.infoTitle')}
            lines={[t('payments.info1'), t('payments.info2'), t('payments.info3')]}
            testID="pay-info"
          />
        </View>

        {/* --- PayPal ---------------------------------------------------------- */}
        <Card padding="md" elevated={false} testID="pay-paypal">
          {handle ? (
            <Button
              title={t('payments.paypal')}
              icon="logo-paypal"
              onPress={() => void payPaypal()}
              disabled={amountMinor === null}
              fullWidth
              accessibilityLabel={t('payments.paypalA11y', { amount, name })}
              testID="pay-paypal-open"
            />
          ) : adding ? (
            <PaypalForm user={recipient} actorId={me.id} current={null} onDone={() => setAdding(false)} />
          ) : (
            <View style={{ gap: spacing.sm }}>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Icon name="logo-paypal" size={20} tone="secondary" />
                <Text variant="subhead" tone="secondary" style={styles.flex} testID="pay-paypal-missing">
                  {t('payments.paypalMissing', { name })}
                </Text>
              </View>
              {/* Un voyageur simulé n'a pas de téléphone : son compagnon peut le renseigner pour tester. */}
              {recipient.isSimulated ? (
                <Button
                  title={t('payments.paypalAdd', { name })}
                  variant="tonal"
                  size="sm"
                  icon="add"
                  onPress={() => setAdding(true)}
                  testID="pay-paypal-add"
                />
              ) : null}
            </View>
          )}
        </Card>

        {/* --- Wero ------------------------------------------------------------ */}
        <Card padding="md" elevated={false} testID="pay-wero">
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Icon name="flash-outline" size={20} tone="primary" />
            <Text variant="headline" style={styles.flex}>
              {t('payments.wero')}
            </Text>
          </View>
          {!euro ? (
            <Text variant="subhead" tone="secondary" style={{ marginTop: spacing.sm }}>
              {t('payments.weroEuroOnly')}
            </Text>
          ) : phone ? (
            <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
              <Text variant="subhead" tone="secondary">
                {t('payments.weroHint')}
              </Text>
              <Divider />
              {[
                { key: 'phone', value: formatPhone(phone), copyValue: phone, label: t('payments.copyPhone') },
                // Montant illisible : rien à copier tant qu'il n'est pas corrigé.
                ...(amountMinor === null
                  ? []
                  : [{ key: 'amount', value: amount, copyValue: pasteAmount(amountMinor, currency), label: t('payments.copyAmount', { amount }) }]),
              ].map((line) => (
                <View key={line.key} style={[styles.row, { gap: spacing.sm }]}>
                  <Text variant="headline" selectable style={styles.flex} testID={`pay-wero-${line.key}-value`}>
                    {line.value}
                  </Text>
                  <IconButton
                    icon="copy-outline"
                    tone="primary"
                    filled
                    onPress={() => void copy(line.copyValue)}
                    accessibilityLabel={line.label}
                    testID={`pay-wero-${line.key}`}
                  />
                </View>
              ))}
            </View>
          ) : (
            <Text variant="subhead" tone="secondary" style={{ marginTop: spacing.sm }} testID="pay-wero-missing">
              {t('payments.weroMissing', { name })}
            </Text>
          )}
        </Card>

        {note ? (
          <Text variant="footnote" tone="success" align="center" accessibilityLiveRegion="polite" testID="pay-note">
            {note}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
