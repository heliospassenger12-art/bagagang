import { isValidElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { a11yState } from './a11y';
import { Icon, type IconProps } from './Icon';
import { IconTile } from './IconTile';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Lignes du sous-titre avant la coupure (2 par défaut). */
  subtitleLines?: number;
  /** Mot en gras au-dessus du titre : le genre de la ligne, quand il ne doit pas faire de doute. */
  kind?: string;
  /** Élément à gauche : icône, avatar, case à cocher… */
  left?: ReactNode;
  /** Élément à droite : valeur, badge… Jamais un bouton si la ligne se touche : VoiceOver ne pourrait pas l'atteindre (voir `action`). */
  right?: ReactNode;
  /** Bouton à droite, à côté de la ligne et pas dedans : deux gestes, deux cibles. */
  action?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Petit chevron à droite, pour une ligne qui ouvre un autre écran. */
  chevron?: boolean;
  /** Action dangereuse (suppression) : titre en rouge. */
  destructive?: boolean;
  disabled?: boolean;
  /** Par défaut : titre + sous-titre. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Ligne de liste. Sans fond propre : à poser dans une `Card padding="none"`
 * ou directement sur l'écran. À l'appui, la ligne se teinte (elle ne rétrécit
 * pas, contrairement aux boutons).
 */
export function ListRow({
  title,
  subtitle,
  subtitleLines = 2,
  kind,
  left,
  right,
  action,
  onPress,
  onLongPress,
  chevron = false,
  destructive = false,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: ListRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const interactive = !!onPress || !!onLongPress;

  // Une simple icône devient un repère en couleur : toutes les listes de l'appli se ressemblent.
  const picture = isValidElement<IconProps>(left) && left.type === Icon ? <IconTile icon={left.props.name} /> : left;

  const content = (
    <>
      {picture}
      <View style={styles.texts}>
        {kind ? (
          <Text variant="body" weight="bold">
            {kind}
          </Text>
        ) : null}
        <Text variant="body" tone={destructive ? 'danger' : 'default'} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary" numberOfLines={subtitleLines}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {interactive || !action ? null : <View>{action}</View>}
      {chevron ? <Icon name="chevron-forward" size={18} tone="tertiary" /> : null}
    </>
  );

  const rowStyle: StyleProp<ViewStyle> = [
    styles.row,
    { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
    disabled ? styles.disabled : null,
  ];

  if (!interactive) {
    return (
      <View style={[rowStyle, style]} testID={testID}>
        {content}
      </View>
    );
  }
  const line = (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      {...a11yState({ disabled })}
      testID={testID}
      style={({ pressed }) => [rowStyle, pressed ? { backgroundColor: colors.pressed } : null, action ? styles.beside : style]}>
      {content}
    </Pressable>
  );
  if (!action) return line;
  return (
    <View style={[styles.pair, { paddingRight: spacing.lg }, style]}>
      {line}
      <View>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  pair: { flexDirection: 'row', alignItems: 'center' },
  beside: { flex: 1, paddingRight: 8 },
  texts: { flex: 1, gap: 2 },
  disabled: { opacity: 0.45 },
});
