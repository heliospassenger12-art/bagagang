import { View } from 'react-native';

import type { ProgramFilter } from '@/domain/subgroups';
import type { ID, Subgroup } from '@/domain/types';
import { t, tn } from '@/i18n';
import { CategoryTile, CategoryTiles, useTheme, type CategoryTileOption } from '@/ui';

import { subgroupTone } from './subgroupDisplay';

export interface ProgramFilterBarProps {
  value: ProgramFilter;
  onChange: (next: ProgramFilter) => void;
  subgroups: readonly Subgroup[];
  /** Ouvre la gestion des sous-groupes (créer, renommer, choisir les membres). */
  onManage: () => void;
  /** Couleur douce, quand une autre rangée de pastilles suit (Carte : les jours). */
  quiet?: boolean;
  testID: string;
}

const groupKey = (id: ID) => `group:${id}`;

/**
 * Rangée de pastilles « Tout le groupe · Mon programme · <sous-groupes> · Sous-groupes » en haut du
 * planning et de l'itinéraire. Chaque sous-groupe a sa couleur, reprise sur les cartes.
 */
export function ProgramFilterBar({ value, onChange, subgroups, onManage, quiet, testID }: ProgramFilterBarProps) {
  const { spacing } = useTheme();
  const options: CategoryTileOption<string>[] = [
    { value: 'all', label: t('planning.program.all'), icon: 'people-outline', testID: `${testID}-all` },
    { value: 'mine', label: t('planning.program.mine'), icon: 'person-outline', tone: 'success', testID: `${testID}-mine` },
    ...subgroups.map((group) => ({
      value: groupKey(group.id),
      label: group.name,
      // Un rond de la couleur du sous-groupe, comme sur les cartes.
      icon: 'ellipse' as const,
      tone: subgroupTone(group.color),
      accessibilityLabel: t('planning.program.subgroupOption', { name: group.name, members: tn('planning.subgroups.members', group.memberIds.length) }),
      testID: `${testID}-group-${group.id}`,
    })),
  ];
  const choose = (key: string) => {
    const group = subgroups.find((candidate) => groupKey(candidate.id) === key);
    onChange(group ? { kind: 'subgroup', subgroupId: group.id } : { kind: key === 'mine' ? 'mine' : 'all' });
  };
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
      <CategoryTiles
        options={options}
        value={value.kind === 'subgroup' ? groupKey(value.subgroupId) : value.kind}
        onChange={choose}
        accessibilityLabel={t('planning.program.label')}
        quiet={quiet}
        trailing={
          <CategoryTile
            label={t('planning.program.manage')}
            icon="add-circle-outline"
            onPress={onManage}
            accessibilityLabel={t('planning.program.manageHint')}
            testID={`${testID}-manage`}
          />
        }
        testID={testID}
      />
    </View>
  );
}
