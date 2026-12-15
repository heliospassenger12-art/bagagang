import { View } from 'react-native';

import { t } from '@/i18n';
import { Button, Sheet, Text, useTheme } from '@/ui';

export interface BigTextSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Texte à montrer, en très grand (langue d'ici). */
  text: string;
  /** Ligne en dessous, plus petite (adresse, traduction en français). */
  detail?: string;
  testID?: string;
}

/** Une phrase ou une adresse en très grand, pour tourner le téléphone vers quelqu'un. */
export function BigTextSheet({ visible, onClose, text, detail, testID }: BigTextSheetProps) {
  const { spacing } = useTheme();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      footer={<Button title={t('arrival.bigClose')} variant="secondary" onPress={onClose} fullWidth testID="arrival-big-close" />}
      testID={testID}
    >
      <View style={{ gap: spacing.lg, paddingVertical: spacing.xl }}>
        <Text variant="largeTitle" align="center" selectable>
          {text}
        </Text>
        {detail ? (
          <Text variant="title2" tone="secondary" align="center" selectable>
            {detail}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
