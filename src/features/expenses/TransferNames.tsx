import { StyleSheet, View } from 'react-native';

import type { Transfer } from '@/domain/balances';
import type { ID, User } from '@/domain/types';
import { Avatar, Icon, Text, useTheme } from '@/ui';

import { nameOf } from './expenseDisplay';

export interface TransferNamesProps {
  transfer: Transfer;
  usersById: Record<ID, User>;
  testID?: string;
}

/** Qui paie, puis « → » qui reçoit, chacun sur sa ligne : un prénom long ne cache jamais l'autre. */
export function TransferNames({ transfer, usersById, testID }: TransferNamesProps) {
  const { colors, spacing } = useTheme();
  const from = usersById[transfer.from];
  const to = usersById[transfer.to];

  return (
    <View style={[styles.row, styles.flex, { gap: spacing.md }]}>
      {/* Les deux avatars se chevauchent pour laisser la place aux prénoms sur un petit écran. */}
      <View style={styles.row}>
        {from ? <Avatar name={from.name} color={from.color} avatar={from.avatar} size={36} /> : null}
        {to ? <Avatar name={to.name} color={to.color} avatar={to.avatar} size={36} ring ringColor={colors.surface} style={styles.overlap} /> : null}
      </View>
      <View style={[styles.flex, { gap: 2 }]} testID={testID}>
        <Text variant="headline" numberOfLines={1}>
          {nameOf(usersById, transfer.from)}
        </Text>
        <View style={[styles.row, { gap: spacing.xs }]}>
          <Icon name="arrow-forward" size={16} tone="secondary" />
          <Text variant="headline" numberOfLines={1} style={styles.flex}>
            {nameOf(usersById, transfer.to)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  overlap: { marginLeft: -12 },
});
