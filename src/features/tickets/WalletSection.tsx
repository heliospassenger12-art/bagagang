import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { walletAvailability } from '@/services/wallet';
import { Button, Icon, Sheet, SoonBadge, Text, useTheme, type IconName } from '@/ui';

export interface WalletSectionProps {
  /** Le billet vient d'une carte .pkpass : iOS sait déjà l'ajouter à Wallet à l'ouverture du fichier. */
  isPkpass: boolean;
}

/**
 * « Ajouter à Apple Wallet » : présent mais désactivé (« Bientôt »), car
 * fabriquer une carte Wallet demande un compte développeur Apple et un
 * serveur de signature. Une feuille explique pourquoi en trois lignes.
 */
export function WalletSection({ isPkpass }: WalletSectionProps) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const soon = walletAvailability().addGeneratedPass === 'soon';

  const step = (icon: IconName, text: string) => (
    <View style={[styles.step, { gap: spacing.md }]}>
      <Icon name={icon} size={22} tone="primary" style={styles.stepIcon} />
      <Text variant="subhead" style={styles.flex}>
        {text}
      </Text>
    </View>
  );

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Button
          title={t('tickets.detail.wallet')}
          icon="wallet-outline"
          variant="secondary"
          disabled={soon}
          onPress={() => setOpen(true)}
          style={styles.flex}
          testID="ticket-wallet"
        />
        <SoonBadge />
      </View>
      <Text variant="footnote" tone="secondary">
        {isPkpass ? t('tickets.detail.pkpassHint') : t('tickets.detail.walletLine')}
      </Text>
      <Button
        title={t('tickets.detail.walletWhy')}
        icon="help-circle-outline"
        variant="ghost"
        size="sm"
        onPress={() => setOpen(true)}
        style={styles.start}
        testID="ticket-wallet-why"
      />
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('tickets.detail.walletSheetTitle')}
        scroll
        footer={<Button title={t('common.ok')} onPress={() => setOpen(false)} fullWidth testID="ticket-wallet-ok" />}
        testID="ticket-wallet-sheet">
        <View style={{ gap: spacing.lg }}>
          {step('person-circle-outline', t('tickets.detail.walletStep1'))}
          {step('server-outline', t('tickets.detail.walletStep2'))}
          {step('qr-code-outline', t('tickets.detail.walletStep3'))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  start: { alignSelf: 'flex-start' },
  step: { flexDirection: 'row', alignItems: 'flex-start' },
  stepIcon: { marginTop: 1 },
});
