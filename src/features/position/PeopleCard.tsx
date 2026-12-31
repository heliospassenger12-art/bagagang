import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Avatar, Divider, elevation, IconButton, PressableScale, Text, useTheme, useToast } from '@/ui';

import { joinUrl, whereText, type MapPerson } from './positionDisplay';

const ROW = 64;
/** Trois lignes et demie : on voit qu'il y en a d'autres. */
const MOST = ROW * 3.5;

export interface PeopleCardProps {
  people: readonly MapPerson[];
  mine: GeoPoint | null;
  now: number;
  selectedId: ID | null;
  onPick: (id: ID) => void;
  /** Des personnes inventées : on ne propose pas d'aller les rejoindre. */
  invented: boolean;
  /** Au-dessus de la liste : qui voit où je suis. */
  header?: ReactNode;
}

/** Qui est où, en bas de la carte ; toucher une ligne va voir la personne. */
export function PeopleCard({ people, mine, now, selectedId, onPick, invented, header }: PeopleCardProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const toast = useToast();
  const join = async ({ fix }: MapPerson) => {
    if (await openMapLink(joinUrl(fix, mine, Platform.OS))) haptics.light();
    else toast.show(t('position.goFailed'), { tone: 'danger' });
  };
  return (
    <View style={[elevation(theme, 'lg'), { backgroundColor: colors.surface, borderRadius: radius.xl }]} testID="position-people">
      {header ? (
        <>
          <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>{header}</View>
          <Divider />
        </>
      ) : null}
      <ScrollView style={{ maxHeight: MOST, borderRadius: radius.xl }} showsVerticalScrollIndicator={false}>
        {people.map((person, index) => {
          const where = whereText(person, mine, now);
          return (
            <View key={person.id}>
              {index > 0 ? <Divider /> : null}
              <View style={[styles.row, { paddingRight: spacing.sm, backgroundColor: person.id === selectedId ? colors.primarySoft : undefined }]}>
                <PressableScale
                  onPress={() => onPick(person.id)}
                  haptic="selection"
                  scaleTo={0.98}
                  accessibilityRole="button"
                  accessibilityLabel={t('position.personA11y', { name: person.name, where })}
                  style={[styles.person, { gap: spacing.md, paddingLeft: spacing.lg }]}
                  testID={`position-row-${person.id}`}>
                  <Avatar name={person.name} color={person.color} avatar={person.avatar} size={40} />
                  <View style={styles.flex}>
                    <Text variant="subhead" weight="semibold" numberOfLines={1}>
                      {person.name}
                    </Text>
                    <Text variant="footnote" tone="secondary" numberOfLines={1}>
                      {where}
                    </Text>
                  </View>
                </PressableScale>
                {invented ? null : (
                  <IconButton icon="navigate-outline" tone="primary" onPress={() => void join(person)} accessibilityLabel={t('position.go', { name: person.name })} testID={`position-go-${person.id}`} />
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: ROW, flexDirection: 'row', alignItems: 'center' },
  person: { flex: 1, minWidth: 0, minHeight: ROW, flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
});
