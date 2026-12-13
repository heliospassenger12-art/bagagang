import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useCurrentUser, useIsImpersonating } from '@/data/hooks';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { resetToDeviceUser } from '@/services/users';
import { Button, Icon, Text, useTheme, useToast } from '@/ui';

export interface SimulationBannerProps {
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Bandeau « Mode simulation » : rappelle clairement qu'on regarde l'app à la
 * place d'un autre participant, avec un bouton pour redevenir soi-même.
 * N'affiche rien quand on utilise sa propre identité.
 */
export function SimulationBanner({ style, testID = 'simulation-banner' }: SimulationBannerProps) {
  const theme = useTheme();
  const toast = useToast();
  const impersonating = useIsImpersonating();
  const current = useCurrentUser();
  const { colors, spacing, radius } = theme;

  if (!impersonating || !current) return null;

  const backToMe = async () => {
    try {
      await resetToDeviceUser();
      haptics.selection();
      toast.show(t('trip.identity.backToMeToast'), { icon: 'person-circle-outline' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[
        styles.base,
        { backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: spacing.md, gap: spacing.md },
        style,
      ]}>
      <Icon name="eye-outline" size={22} tone="warning" />
      <Text variant="subhead" weight="medium" style={styles.text}>
        {t('trip.identity.banner', { name: current.name })}
      </Text>
      <Button
        title={t('trip.identity.backToMe')}
        onPress={() => void backToMe()}
        variant="secondary"
        size="sm"
        testID="back-to-me"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
