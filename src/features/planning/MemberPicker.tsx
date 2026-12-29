import { Pressable, StyleSheet, View } from 'react-native';

import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Avatar, CheckCircle, Text, useTheme } from '@/ui';

export interface MemberPickerProps {
  members: readonly User[];
  value: readonly ID[];
  onChange: (next: ID[]) => void;
  meId: ID;
  /** Libellé lu par VoiceOver pour chaque personne : « {name} y va ». */
  itemLabelKey: 'planning.attendees.personLabel' | 'planning.subgroups.memberLabel';
  testID: string;
}

/** Liste de participants à cocher (avatar, prénom, case). Toute la ligne est tactile. */
export function MemberPicker({ members, value, onChange, meId, itemLabelKey, testID }: MemberPickerProps) {
  const { colors, spacing, radius } = useTheme();
  const chosen = new Set(value);
  const toggle = (id: ID) => {
    haptics.selection();
    // On garde l'ordre des participants du voyage.
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(members.map((member) => member.id).filter((memberId) => next.has(memberId)));
  };
  return (
    <View style={{ gap: spacing.xs }} testID={testID}>
      {members.map((member) => {
        const checked = chosen.has(member.id);
        const name = member.id === meId ? `${member.name} (${t('planning.attendees.me')})` : member.name;
        return (
          <Pressable
            key={member.id}
            onPress={() => toggle(member.id)}
            accessibilityRole="checkbox"
            accessibilityLabel={t(itemLabelKey, { name: member.name })}
            {...a11yState({ checked })}
            style={({ pressed }) => [
              styles.row,
              {
                gap: spacing.md,
                paddingHorizontal: spacing.md,
                borderRadius: radius.md,
                backgroundColor: pressed ? colors.pressed : checked ? colors.primarySoft : colors.surface,
                borderColor: checked ? colors.primary : colors.border,
              },
            ]}
            testID={`${testID}-${member.name}`}>
            <Avatar name={member.name} color={member.color} avatar={member.avatar} size={30} />
            <Text variant="body" weight={checked ? 'semibold' : 'regular'} style={styles.flex} numberOfLines={1}>
              {name}
            </Text>
            <View pointerEvents="none">
              <CheckCircle checked={checked} size={24} accessibilityLabel={member.name} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
});
