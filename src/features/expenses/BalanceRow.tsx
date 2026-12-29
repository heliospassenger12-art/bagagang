import { StyleSheet, View } from 'react-native';

import { formatMoney } from '@/domain/money';
import type { CurrencyCode, User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Text, tonePalette, useTheme } from '@/ui';

import { balanceKind } from './expenseModel';

export interface BalanceRowProps {
  user: User | undefined;
  name: string;
  /** Solde : positif = on lui doit, négatif = il ou elle doit. */
  netMinor: number;
  /** Longueur de la barre, de 0 à 100 (voir `balanceBarPercent`). */
  percent: number;
  currency: CurrencyCode;
  testID?: string;
}

const BAR_HEIGHT = 8;

/**
 * Solde d'un participant, avec une barre qui part du milieu : vers la droite
 * en vert quand on lui doit de l'argent, vers la gauche en corail quand il en doit.
 */
export function BalanceRow({ user, name, netMinor, percent, currency, testID }: BalanceRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const kind = balanceKind(netMinor);
  const palette = tonePalette(theme, kind === 'owed' ? 'success' : 'accent');
  const amount = formatMoney(Math.abs(netMinor), currency);
  const phrase =
    kind === 'owed'
      ? t('expenses.balances.owed', { amount })
      : kind === 'owes'
        ? t('expenses.balances.owes', { amount })
        : t('expenses.balances.even');
  const bar = { width: `${percent}%` as const, backgroundColor: palette.solid };

  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${phrase}`}
      style={{ gap: spacing.sm, paddingVertical: spacing.sm }}
      testID={testID}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <Avatar name={user?.name ?? name} color={user?.color ?? colors.textTertiary} avatar={user?.avatar} size={32} />
        <Text variant="callout" numberOfLines={1} style={styles.flex}>
          {name}
        </Text>
        <Text
          variant="callout"
          weight="semibold"
          style={{ color: kind === 'even' ? colors.textSecondary : palette.fg }}
          testID={testID ? `${testID}-amount` : undefined}>
          {formatMoney(netMinor, currency, { signed: true })}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
        <View style={[styles.half, styles.left]}>
          {kind === 'owes' ? <View style={[styles.bar, styles.barLeft, bar]} /> : null}
        </View>
        <View style={[styles.axis, { backgroundColor: colors.textTertiary }]} />
        <View style={styles.half}>{kind === 'owed' ? <View style={[styles.bar, styles.barRight, bar]} /> : null}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  track: { flexDirection: 'row', alignItems: 'center', height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2 },
  half: { flex: 1, flexDirection: 'row' },
  left: { justifyContent: 'flex-end' },
  axis: { width: 2, height: BAR_HEIGHT + 6, borderRadius: 1 },
  bar: { height: BAR_HEIGHT },
  barLeft: { borderTopLeftRadius: BAR_HEIGHT / 2, borderBottomLeftRadius: BAR_HEIGHT / 2 },
  barRight: { borderTopRightRadius: BAR_HEIGHT / 2, borderBottomRightRadius: BAR_HEIGHT / 2 },
});
