import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { GroupAgreement } from '@/domain/interests';
import type { ID, TripInterests, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { AvatarStack, Button, Card, Chip, Icon, Text, useTheme, VisibilityBadge } from '@/ui';

import { groupPath, interestsPath, THEME_ICONS, themeLabel } from './discoverDisplay';

export interface GroupSummaryCardProps {
  tripId: ID;
  agreement: GroupAgreement;
  myRow: TripInterests | undefined;
  usersById: Record<ID, User>;
  /** Combien on est, personnes attendues comprises. */
  gangSize: number;
}

/** En tête des envies du groupe : l'accord du groupe en un coup d'œil, et l'accès à ses propres goûts. */
export function GroupSummaryCard({ tripId, agreement, myRow, usersById, gangSize }: GroupSummaryCardProps) {
  const { colors, radius, spacing } = useTheme();
  const contributors = agreement.contributors.map((id) => usersById[id]).filter((user): user is User => !!user);
  const myThemes = myRow?.themes.length ?? 0;

  return (
    <Card testID="discover-group-card">
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
          <Icon name="heart-outline" size={22} tone="accent" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline">{t('discover.screen.groupCardTitle')}</Text>
          <Text variant="footnote" tone="secondary">
            {contributors.length === 0
              ? t('discover.screen.groupCardEmpty')
              : contributors.length >= gangSize
                ? t('discover.screen.groupCardEveryone')
                : tn('discover.screen.groupCardSummary', contributors.length, { total: gangSize })}
          </Text>
        </View>
        {contributors.length > 0 ? <AvatarStack users={contributors} size={26} ringColor={colors.surface} /> : null}
      </View>

      {agreement.themes.length > 0 ? (
        <View style={[styles.wrap, { gap: spacing.sm, marginTop: spacing.md }]}>
          {agreement.themes.slice(0, 5).map((vote) => (
            <Chip
              key={vote.theme}
              label={`${themeLabel(vote.theme)} · ${vote.userIds.length}`}
              icon={THEME_ICONS[vote.theme]}
              selected={agreement.commonThemes.includes(vote.theme)}
              tone="accent"
            />
          ))}
        </View>
      ) : null}

      <View style={[styles.row, styles.between, { marginTop: spacing.md, gap: spacing.sm }]}>
        <Text variant="footnote" tone="secondary" style={styles.flex} numberOfLines={2}>
          {myThemes > 0 ? tn('discover.interests.selectedCount', myThemes) : t('discover.screen.myInterestsEmpty')}
        </Text>
        {myRow ? <VisibilityBadge visibility={myRow.visibility} sharedWithCount={myRow.sharedWith.length} editable={false} /> : null}
      </View>
      <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.sm }]}>
        <Button
          title={t('discover.screen.myInterests')}
          icon="options-outline"
          variant={myThemes > 0 ? 'secondary' : 'primary'}
          size="sm"
          onPress={() => router.push(interestsPath(tripId))}
          style={styles.flex}
          testID="discover-my-interests"
        />
        <Button
          title={t('discover.screen.seeGroup')}
          icon="people-outline"
          variant="tonal"
          size="sm"
          onPress={() => router.push(groupPath(tripId))}
          style={styles.flex}
          testID="discover-see-group"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
