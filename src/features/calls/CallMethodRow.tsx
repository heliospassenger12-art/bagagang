import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import type { CallMethod } from '@/services/calls';
import { a11yState, Icon, IconTile, Text, useTheme } from '@/ui';

import { CALL_METHOD_TEXT } from './callText';

export interface CallMethodRowProps {
  method: CallMethod;
  onPress: () => void;
  /** Moyen inutilisable avec ce numéro (ex. WhatsApp sans indicatif) : la raison remplace l'aide. */
  disabledReason?: string;
  /** L'ouverture de l'autre app est en cours. */
  busy?: boolean;
}

/** Une ligne « moyen d'appel » : pastille d'icône, nom, courte explication. */
export function CallMethodRow({ method, onPress, disabledReason, busy = false }: CallMethodRowProps) {
  const { colors, spacing, radius } = useTheme();
  const text = CALL_METHOD_TEXT[method];
  const disabled = !!disabledReason;
  const hint = disabledReason ?? t(text.hint);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={`${t(text.title)}. ${hint}`}
      {...a11yState({ disabled, busy })}
      testID={text.testID}
      style={({ pressed }) => [
        styles.row,
        {
          gap: spacing.md,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.pressed : colors.surfaceAlt,
          opacity: disabled ? 0.55 : 1,
        },
      ]}>
      <IconTile icon={text.icon} size={40} />
      <View style={styles.texts}>
        <Text variant="headline">{t(text.title)}</Text>
        <Text variant="footnote" tone="secondary">
          {hint}
        </Text>
      </View>
      {busy ? <ActivityIndicator color={colors.primary} /> : <Icon name="chevron-forward" size={18} tone="tertiary" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  texts: { flex: 1 },
});
