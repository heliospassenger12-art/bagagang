import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button, Icon, Sheet, Text, useTheme, type IconName } from '@/ui';

export interface WalletImportSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Ouvre le sélecteur de fichiers (la carte enregistrée dans Fichiers). */
  onPickFile: () => void;
  /** Repli : capture d'écran de la carte, dont BagaGang lit le QR code. */
  onPickScreenshot: () => void;
  /** Appelé une fois la feuille fermée : on n'ouvre le sélecteur qu'à ce moment (iOS refuse deux fenêtres à la fois). */
  onClosed?: () => void;
}

/**
 * « Depuis Apple Wallet » : aucune app ne peut lire les cartes rangées dans Wallet (Apple ne le permet
 * qu'à l'app qui les a créées). On guide donc la personne : partager la carte en fichier .pkpass,
 * puis l'importer ici, où elle est lue entièrement sur le téléphone.
 */
export function WalletImportSheet({ visible, onClose, onPickFile, onPickScreenshot, onClosed }: WalletImportSheetProps) {
  const { spacing } = useTheme();

  const step = (icon: IconName, text: string, testID: string) => (
    <View style={[styles.step, { gap: spacing.md }]} testID={testID}>
      <Icon name={icon} size={22} tone="primary" style={styles.stepIcon} />
      <Text variant="body" style={styles.flex}>
        {text}
      </Text>
    </View>
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      title={t('tickets.walletImport.title')}
      scroll
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button
            title={t('tickets.walletImport.pick')}
            icon="folder-open-outline"
            onPress={onPickFile}
            fullWidth
            testID="wallet-import-pick"
          />
          <Button
            title={t('tickets.walletImport.screenshot')}
            icon="image-outline"
            variant="ghost"
            onPress={onPickScreenshot}
            fullWidth
            testID="wallet-import-screenshot"
          />
        </View>
      }
      testID="wallet-import-sheet">
      <View style={{ gap: spacing.lg }}>
        {step('wallet-outline', t('tickets.walletImport.step1'), 'wallet-import-step-1')}
        {step('share-outline', t('tickets.walletImport.step2'), 'wallet-import-step-2')}
        {step('folder-outline', t('tickets.walletImport.step3'), 'wallet-import-step-3')}
        <Text variant="footnote" tone="secondary">
          {t('tickets.walletImport.noShare')}
        </Text>
        <Text variant="footnote" tone="secondary" testID="wallet-import-why">
          {t('tickets.walletImport.why')}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  step: { flexDirection: 'row', alignItems: 'flex-start' },
  stepIcon: { marginTop: 1 },
});
