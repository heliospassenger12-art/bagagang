import { StyleSheet, View } from 'react-native';

import { attendeesOf, matchingSubgroup } from '@/domain/subgroups';
import type { ID, PlanEvent, Subgroup, Trip, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, Icon, Text, useTheme } from '@/ui';

import { SubgroupChip } from './SubgroupChip';
import { joinNames, peopleNames } from './subgroupDisplay';

export interface AttendeesLineProps {
  event: PlanEvent;
  trip: Trip;
  subgroups: readonly Subgroup[];
  usersById: Record<ID, User>;
  meId: ID;
  /** Sur une carte de liste : rien quand tout le groupe y va (c'est le cas courant, inutile de le répéter). */
  hideWhenEveryone?: boolean;
  testID?: string;
}

/**
 * « Qui y va ? » en une ligne : la pastille de couleur du sous-groupe, « Tout le groupe », ou les
 * avatars et prénoms des personnes. Ne montre que des personnes qui VOIENT l'événement.
 */
export function AttendeesLine({ event, trip, subgroups, usersById, meId, hideWhenEveryone = false, testID }: AttendeesLineProps) {
  const { spacing } = useTheme();
  const goers = attendeesOf(event, trip, subgroups);
  const names = joinNames(peopleNames(goers, usersById, meId)) || t('planning.attendees.nobody');
  const label = t('planning.attendees.goersLabel', { names });
  const group = matchingSubgroup(event, trip, subgroups);
  if (group) {
    return <SubgroupChip name={group.name} color={group.color} small accessibilityLabel={`${group.name}. ${label}`} testID={testID} />;
  }
  const everyone = trip.memberIds.length > 1 && trip.memberIds.every((id) => goers.includes(id));
  if (everyone && hideWhenEveryone) return null;
  return (
    <View style={[styles.row, { gap: spacing.xs + 2 }]} accessible accessibilityRole="text" accessibilityLabel={label} testID={testID}>
      {everyone || goers.length === 0 ? (
        <Icon name="people-outline" size={16} tone="secondary" />
      ) : (
        <AvatarStack users={goers.map((id) => usersById[id]).filter((user): user is User => !!user)} size={20} max={3} />
      )}
      <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.shrink}>
        {everyone ? t('planning.attendees.everyone') : names}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  shrink: { flexShrink: 1 },
});
