import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface EmptyStateProps {
  /** Icône dans une pastille (ignorée si `image` est fournie). */
  icon?: IconName;
  /** Illustration à la place de l'icône. */
  image?: ImageSourcePropType;
  title: string;
  message?: string;
  /** Bouton d'action, affiché seulement avec `onAction`. */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Écran ou zone vide : explique quoi faire plutôt que de laisser un blanc. */
export function EmptyState({ icon, image, title, message, actionLabel, onAction, style, testID }: EmptyStateProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <View style={[styles.base, { padding: spacing.xl, gap: spacing.sm }, style]} testID={testID}>
      {image ? (
        <Image
          source={image}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          style={[styles.image, { borderRadius: radius.xl, marginBottom: spacing.md }]}
        />
      ) : icon ? (
        <View style={[styles.bubble, { backgroundColor: colors.primarySoft, marginBottom: spacing.md }]}>
          <Icon name={icon} size={34} tone="primary" />
        </View>
      ) : null}
      <Text variant="title2" align="center" accessibilityRole="header">
        {title}
      </Text>
      {message ? (
        <Text variant="callout" tone="secondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} style={{ marginTop: spacing.lg }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  bubble: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  image: { width: 168, height: 168 },
  message: { maxWidth: 320 },
});
