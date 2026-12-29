import { StyleSheet } from 'react-native';

import type { User } from '@/domain/types';
import { Avatar, PressableScale, Text, a11yState, useTheme } from '@/ui';

export interface MemberChipProps {
  user: User;
  /** Texte affiché (prénom, ou « Moi »). */
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

/** Pastille « avatar + prénom » pour choisir une personne (qui a payé). */
export function MemberChip({ user, label, selected, onPress, testID }: MemberChipProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      // 40 pt de haut + 4 pt de marge tactile de chaque côté = 48 pt.
      hitSlop={4}
      accessibilityRole="radio"
      accessibilityLabel={label}
      {...a11yState({ checked: selected })}
      testID={testID}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderRadius: radius.pill,
          paddingLeft: spacing.xs + 2,
          paddingRight: spacing.md,
          gap: spacing.sm,
        },
      ]}>
      <Avatar name={user.name} color={user.color} avatar={user.avatar} size={28} />
      <Text variant="subhead" weight={selected ? 'semibold' : 'regular'} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', minHeight: 40, borderWidth: 1.5, maxWidth: '100%' },
});
