import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { elevation, IconButton, useTheme } from '@/ui';

interface LivePanelProps {
  /** Première ligne : la croix se range à sa droite. */
  head: ReactNode;
  children?: ReactNode;
  onClose?: () => void;
  testID?: string;
}

/** Le cadre des fiches du bas de la carte. */
export function LivePanel({ head, children, onClose, testID }: LivePanelProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <View style={[elevation(theme, 'lg'), { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, gap: spacing.sm }]} testID={testID}>
      <View style={[styles.head, { gap: spacing.md }]}>
        {head}
        {onClose ? <IconButton icon="close" size="sm" onPress={onClose} accessibilityLabel={t('live.closeCard')} testID={testID && `${testID}-close`} /> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ head: { flexDirection: 'row', alignItems: 'center' } });
