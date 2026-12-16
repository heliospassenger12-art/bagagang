import { View } from 'react-native';

import { t } from '@/i18n';
import { Badge, Text, useTheme } from '@/ui';

export interface StartStepIntroProps {
  /** Numéro de l'étape (1, 2 ou 3). */
  step: 1 | 2 | 3;
  title: string;
  /** Une ligne d'aide, facultative. */
  body?: string;
}

/** En-tête d'une étape du premier voyage guidé : « Étape 2 sur 3 », un titre, une ligne. */
export function StartStepIntro({ step, title, body }: StartStepIntroProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs, alignItems: 'flex-start' }} testID={`trip-start-step-${step}`}>
      <Badge text={t('trip.start.step', { n: step })} tone="primary" />
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {body ? (
        <Text variant="callout" tone="secondary">
          {body}
        </Text>
      ) : null}
    </View>
  );
}
