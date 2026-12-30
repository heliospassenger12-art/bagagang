import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button, SoonBadge, Text, useTheme } from '@/ui';

export interface WalletSectionProps {
  /** Le billet vient d'une carte .pkpass : iOS sait déjà l'ajouter à Wallet à l'ouverture du fichier. */
  isPkpass: boolean;
  /** Le code du billet est affiché en grand sur la fiche. */
  codeShown: boolean;
}

/**
 * « Ajouter à Apple Wallet » : présent mais « Bientôt » (fabriquer une carte demande un compte développeur Apple et un serveur de
 * signature, voir `services/wallet.ts`). À l'écran, seulement ce qui sert : le code affiché ici se scanne pareil. Une carte reçue
 * d'une compagnie, elle, s'ajoute déjà : on dit comment, sans bouton éteint.
 */
export function WalletSection({ isPkpass, codeShown }: WalletSectionProps) {
  const { spacing } = useTheme();
  if (isPkpass) {
    return (
      <Text variant="footnote" tone="secondary" testID="ticket-wallet-hint">
        {t('tickets.detail.pkpassHint')}
      </Text>
    );
  }
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Button title={t('tickets.detail.wallet')} icon="wallet-outline" variant="secondary" disabled onPress={() => undefined} style={styles.flex} testID="ticket-wallet" />
        <SoonBadge />
      </View>
      {codeShown ? (
        <Text variant="footnote" tone="secondary">
          {t('tickets.detail.walletLine')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
