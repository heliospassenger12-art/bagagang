import { StyleSheet, View } from 'react-native';

import { formatMoney } from '@/domain/money';
import type { CurrencyCode, User } from '@/domain/types';
import { Avatar, Text, useTheme } from '@/ui';

import { AnimatedBar } from './AnimatedBar';
import { balanceColor } from './chartColors';

export interface DivergingBarRowProps {
  user: User | undefined;
  name: string;
  /** Positif = la personne me doit (barre verte à droite) ; négatif = je lui dois (barre corail à gauche). */
  netMinor: number;
  /** Plus grand montant absolu du graphique (échelle commune). */
  maxMinor: number;
  currency: CurrencyCode;
  /** Phrase lue par VoiceOver. */
  accessibilityLabel: string;
  delay?: number;
  testID?: string;
}

const BAR = 12;

/** Une ligne du graphique « Entre vous et chacun » : barre de part et d'autre d'un axe central. */
export function DivergingBarRow({
  user,
  name,
  netMinor,
  maxMinor,
  currency,
  accessibilityLabel,
  delay,
  testID,
}: DivergingBarRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const fraction = maxMinor > 0 ? Math.max(netMinor === 0 ? 0 : 0.04, Math.abs(netMinor) / maxMinor) : 0;
  const color = balanceColor(theme, netMinor);

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ gap: spacing.sm }} testID={testID}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Avatar name={user?.name ?? name} color={user?.color ?? colors.textTertiary} avatar={user?.avatar} size={28} />
        <Text variant="callout" numberOfLines={1} style={styles.flex}>
          {name}
        </Text>
        <Text
          variant="callout"
          weight="semibold"
          tone={netMinor === 0 ? 'secondary' : 'default'}
          testID={testID ? `${testID}-amount` : undefined}>
          {formatMoney(netMinor, currency, { signed: true })}
        </Text>
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          {netMinor < 0 ? <AnimatedBar fraction={fraction} color={color} height={BAR} from="right" delay={delay} /> : null}
        </View>
        <View style={[styles.axis, { backgroundColor: colors.border }]} />
        <View style={styles.flex}>
          {netMinor > 0 ? <AnimatedBar fraction={fraction} color={color} height={BAR} delay={delay} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  axis: { width: 2, height: BAR + 10, borderRadius: 1, marginHorizontal: 2 },
});
