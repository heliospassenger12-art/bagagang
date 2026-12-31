import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ShareSettings } from '@/domain/permissions';
import { hiddenAttendees, type Attendance } from '@/domain/subgroups';
import type { ID, Subgroup, Trip, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Card, Chip, Icon, Text, useTheme } from '@/ui';

import { MemberPicker } from './MemberPicker';
import { SubgroupChip } from './SubgroupChip';
import { joinNames, peopleNames } from './subgroupDisplay';

export interface AttendeesFieldProps {
  /** `null` : pas encore répondu (création). La réponse vient alors de « Juste moi » ou « Tout le gang », en enregistrant. */
  value: Attendance | null;
  onChange: (next: Attendance) => void;
  trip: Trip;
  members: User[];
  usersById: Record<ID, User>;
  meId: ID;
  /** Propriétaire de l'événement (l'auteur, à la création). */
  ownerId: ID;
  subgroups: readonly Subgroup[];
  /** Partage actuel : sert à prévenir quand des personnes choisies ne voient pas l'événement. */
  share: ShareSettings;
}

type Choice = 'me' | 'all' | 'people' | `group:${string}`;

function choiceOf(value: Attendance | null, ownerId: ID, peopleOpen: boolean): Choice | null {
  if (!value) return null;
  if (value.mode === 'all') return 'all';
  if (value.mode === 'subgroup') return `group:${value.subgroupId}`;
  if (!peopleOpen && value.userIds.length === 1 && value.userIds[0] === ownerId) return 'me';
  return 'people';
}

/**
 * « Qui y va ? » dans le formulaire d'un événement : moi, tout le groupe, un sous-groupe ou des
 * personnes choisies. Distinct de « Qui peut voir ». Si une personne choisie ne voit pas
 * l'événement, on le DIT avant d'enregistrer : le partage sera élargi pour elle.
 */
export function AttendeesField({ value, onChange, trip, members, usersById, meId, ownerId, subgroups, share }: AttendeesFieldProps) {
  const { spacing } = useTheme();
  const [peopleOpen, setPeopleOpen] = useState(value?.mode === 'people' && !(value.userIds.length === 1 && value.userIds[0] === ownerId));
  const choice = choiceOf(value, ownerId, peopleOpen);
  const hidden = value ? hiddenAttendees(value, { ownerId, ...share }, trip, subgroups) : [];
  const solo = members.length <= 1;

  const pick = (next: Choice) => {
    setPeopleOpen(next === 'people');
    if (next === 'me') onChange({ mode: 'people', userIds: [ownerId] });
    else if (next === 'all') onChange({ mode: 'all' });
    else if (next === 'people') onChange({ mode: 'people', userIds: value?.mode === 'people' ? value.userIds : [ownerId] });
    else onChange({ mode: 'subgroup', subgroupId: next.slice('group:'.length) });
  };

  if (solo) return null;

  return (
    <View style={{ gap: spacing.sm }} testID="plan-form-attendees">
      <Text variant="headline">{t('planning.attendees.section')}</Text>
      <View style={[styles.wrap, { gap: spacing.sm }]} accessibilityRole="radiogroup" accessibilityLabel={t('planning.attendees.section')}>
        <Chip
          label={ownerId === meId ? t('planning.attendees.me') : usersById[ownerId]?.name ?? '?'}
          icon="person-outline"
          selected={choice === 'me'}
          onPress={() => pick('me')}
          testID="plan-form-attendees-me"
        />
        <Chip
          label={t('planning.attendees.all')}
          icon="people-outline"
          selected={choice === 'all'}
          onPress={() => pick('all')}
          testID="plan-form-attendees-all"
        />
        {subgroups.map((group) => (
          <SubgroupChip
            key={group.id}
            name={group.name}
            color={group.color}
            selected={choice === `group:${group.id}`}
            onPress={() => pick(`group:${group.id}`)}
            testID={`plan-form-attendees-group-${group.name}`}
          />
        ))}
        <Chip
          label={t('planning.attendees.people')}
          icon="list-outline"
          selected={choice === 'people'}
          onPress={() => pick('people')}
          testID="plan-form-attendees-people"
        />
      </View>
      {choice === 'people' && value?.mode === 'people' ? (
        <MemberPicker
          members={members}
          value={value.userIds}
          onChange={(userIds) => onChange({ mode: 'people', userIds: userIds.length > 0 ? userIds : [ownerId] })}
          meId={meId}
          itemLabelKey="planning.attendees.personLabel"
          testID="plan-form-attendees-person"
        />
      ) : null}
      <Text variant="footnote" tone="secondary">
        {t('planning.attendees.hint')}
      </Text>
      {hidden.length > 0 ? (
        <Card elevated={false} padding="md" testID="plan-form-attendees-widen">
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Icon name="people-circle-outline" size={22} tone="warning" />
            <View style={[styles.flex, { gap: 2 }]}>
              <Text variant="subhead" weight="semibold">
                {t('planning.attendees.widenTitle')}
              </Text>
              <Text variant="footnote" tone="secondary">
                {value?.mode === 'all'
                  ? t('planning.attendees.widenGroup')
                  : tn('planning.attendees.widenPeople', hidden.length, {
                      names: joinNames(peopleNames(hidden, usersById, meId)),
                    })}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
