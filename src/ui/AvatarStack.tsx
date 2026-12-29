import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { t, tn } from '@/i18n';

import { Avatar } from './Avatar';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface AvatarStackUser {
  id: string;
  name: string;
  color: string;
  avatar?: string | null;
}

export interface AvatarStackProps {
  users: readonly AvatarStackUser[];
  /** Nombre maximum d'avatars affichés (par défaut 4) ; le reste devient « +N ». */
  max?: number;
  /** Diamètre de chaque avatar (par défaut 28). */
  size?: number;
  /** Couleur de l'anneau de séparation : celle du fond sur lequel la pile est posée (par défaut les cartes). */
  ringColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** Avatars qui se chevauchent, pour montrer d'un coup d'œil qui participe. */
export function AvatarStack({ users, max = 4, size = 28, ringColor, style }: AvatarStackProps) {
  const theme = useTheme();
  const { colors } = theme;
  const shown = users.slice(0, Math.max(1, max));
  const hidden = users.length - shown.length;
  const overlap = Math.round(size * 0.3);
  const ring = ringColor ?? colors.surface;
  const outer = size + 4;

  if (users.length === 0) return null;

  const names = shown.map((user) => user.name).join(', ');
  const label = hidden > 0 ? `${names} ${tn('common.ui.othersCount', hidden)}` : names;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.row, style]}>
      {shown.map((user, index) => (
        <Avatar
          key={user.id}
          name={user.name}
          color={user.color}
          avatar={user.avatar}
          size={size}
          ring
          ringColor={ring}
          style={index > 0 ? { marginLeft: -overlap } : undefined}
        />
      ))}
      {hidden > 0 ? (
        <View
          style={[
            styles.more,
            {
              width: outer,
              height: outer,
              borderRadius: outer / 2,
              marginLeft: -overlap,
              borderColor: ring,
              backgroundColor: colors.surfaceAlt,
            },
          ]}>
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            tone="secondary"
            style={[styles.moreText, { fontSize: size * 0.36, lineHeight: size * 0.5 }]}>
            {t('common.ui.moreCount', { count: hidden })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  more: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  moreText: { fontWeight: '600', letterSpacing: 0 },
});
