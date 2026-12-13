import { StyleSheet, View } from 'react-native';

import { t, tn } from '@/i18n';
import { Button, Icon, Sheet, Text, useTheme } from '@/ui';

import type { CarouselResult } from './useShareFlow';

export interface CarouselHelpSheetProps {
  visible: boolean;
  onClose: () => void;
  /**
   * Résultat d'un enregistrement qui vient d'avoir lieu. `null` = simple mode
   * d'emploi, ouvert depuis « Comment faire un carrousel ? ».
   */
  result: CarouselResult | null;
}

/** Mode d'emploi du carrousel Instagram : les étapes à faire à la main après l'enregistrement dans Photos. */
export function CarouselHelpSheet({ visible, onClose, result }: CarouselHelpSheetProps) {
  const { colors, spacing } = useTheme();

  // Après un enregistrement, la première étape (« Touchez Enregistrer… ») est déjà faite.
  const steps = [
    ...(result ? [] : [t('share.carousel.stepSave')]),
    t('share.carousel.stepOpen'),
    t('share.carousel.stepPick'),
    t('share.carousel.stepPaste'),
  ];

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('share.carousel.title')}
      footer={<Button title={t('share.carousel.close')} onPress={onClose} fullWidth testID="share-carousel-close" />}
      testID="share-carousel-sheet">
      <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
        {result ? (
          <View style={{ gap: spacing.xs }}>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Icon name="checkmark-circle" size={20} tone="success" />
              <Text variant="body" weight="semibold" style={styles.flex}>
                {tn('share.save.ok', result.saved)}
              </Text>
            </View>
            <Text variant="footnote" tone={result.captionCopied ? 'secondary' : 'warning'}>
              {t(result.captionCopied ? 'share.carousel.captionCopied' : 'share.carousel.captionNotCopied')}
            </Text>
          </View>
        ) : (
          <Text variant="body" tone="secondary">
            {t('share.carousel.intro')}
          </Text>
        )}
        {steps.map((step, index) => (
          <View key={step} style={[styles.row, styles.top, { gap: spacing.md }]}>
            <View style={[styles.number, { backgroundColor: colors.primarySoft }]}>
              <Text variant="footnote" weight="bold" tone="primary">
                {index + 1}
              </Text>
            </View>
            <Text variant="body" style={styles.flex}>
              {step}
            </Text>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  flex: { flex: 1 },
  number: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
