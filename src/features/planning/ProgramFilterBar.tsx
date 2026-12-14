import { ScrollView, StyleSheet, View } from 'react-native';

import { sameProgram, type ProgramFilter } from '@/domain/subgroups';
import type { Subgroup } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Chip, useTheme } from '@/ui';

import { SubgroupChip } from './SubgroupChip';

export interface ProgramFilterBarProps {
  value: ProgramFilter;
  onChange: (next: ProgramFilter) => void;
  subgroups: readonly Subgroup[];
  /** Ouvre la gestion des sous-groupes (créer, renommer, choisir les membres). */
  onManage: () => void;
  testID: string;
}

/**
 * Rangée de pastilles « Tout le groupe · Mon programme · <sous-groupes> · Sous-groupes » en haut du
 * planning et de l'itinéraire. Chaque sous-groupe a sa couleur, reprise sur les cartes.
 */
export function ProgramFilterBar({ value, onChange, subgroups, onManage, testID }: ProgramFilterBarProps) {
  const { spacing } = useTheme();
  const choose = onChange;
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={t('planning.program.label')}
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.xs }]}
        testID={testID}>
        <Chip
          label={t('planning.program.all')}
          icon="people-outline"
          selected={value.kind === 'all'}
          onPress={() => choose({ kind: 'all' })}
          testID={`${testID}-all`}
        />
        <Chip
          label={t('planning.program.mine')}
          icon="person-outline"
          selected={value.kind === 'mine'}
          onPress={() => choose({ kind: 'mine' })}
          testID={`${testID}-mine`}
        />
        {subgroups.map((group) => {
          const filter: ProgramFilter = { kind: 'subgroup', subgroupId: group.id };
          return (
            <SubgroupChip
              key={group.id}
              name={group.name}
              color={group.color}
              selected={sameProgram(value, filter)}
              onPress={() => choose(filter)}
              accessibilityLabel={t('planning.program.subgroupOption', {
                name: group.name,
                members: tn('planning.subgroups.members', group.memberIds.length),
              })}
              testID={`${testID}-group-${group.id}`}
            />
          );
        })}
        <Chip
          label={t('planning.program.manage')}
          icon="add-circle-outline"
          onPress={onManage}
          accessibilityLabel={t('planning.program.manageHint')}
          testID={`${testID}-manage`}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center' },
});
