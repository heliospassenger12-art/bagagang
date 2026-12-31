import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { canPropose, rankedByAccess } from '@/domain/access';
import { normalizeThemes } from '@/domain/interests';
import { canView } from '@/domain/permissions';
import { balancedPicks, rankPlaces } from '@/domain/places';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import type { User } from '@/domain/types';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { useGangSize, useNeedsAccess } from '@/services/companions';
import {
  Avatar,
  AvatarStack,
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  IconTile,
  ListRow,
  ProgressBar,
  Screen,
  ScreenHeader,
  Text,
  useTheme,
  VisibilityBadge,
} from '@/ui';

import { discoverPath, interestsPath, placePath, THEME_ICONS, themeLabel } from './discoverDisplay';
import { GroupBudgetCard } from './GroupBudgetCard';
import { PlaceCard } from './PlaceCard';
import { useDiscoverData } from './useDiscoverData';

/**
 * « Nos envies communes » : ce que le groupe a PARTAGÉ (qui aime quoi, thèmes communs, incontournables)
 * et une proposition équilibrée pour contenter tout le monde. Ce que chacun garde privé n'apparaît pas.
 */
export function GroupInterestsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <GroupInterests key={ctx.me.id} ctx={ctx} />;
}

function GroupInterests({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { colors, radius, spacing } = useTheme();
  const { agreement, myRow, rows, places, profiles, center, radiusKm, reachKm } = useDiscoverData(ctx);
  const contributors = agreement.contributors.length;
  const gangSize = useGangSize(trip, me.id);
  const everyone = agreement.tasters >= gangSize;
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));
  const usersOf = (ids: readonly string[]) => ids.map((id) => usersById[id]).filter((user): user is User => !!user);

  // Proposition équilibrée calculée sur les seuls goûts PARTAGÉS (comme l'accord).
  const sharedProfiles = useMemo(() => profiles.filter((profile) => profile.shared), [profiles]);
  const style = tripStyle(trip);
  const needsAccess = useNeedsAccess(tripId, me.id);
  const picks = useMemo(() => {
    if (sharedProfiles.filter((profile) => profile.themes.length > 0).length < 2) return [];
    const ranked = rankPlaces(places.filter((place) => kindFits(place.kind, style) && (!needsAccess || canPropose(place))), { profiles: sharedProfiles, anchor: center, radiusKm: Math.max(radiusKm, reachKm ?? 5) });
    return balancedPicks(needsAccess ? rankedByAccess(ranked) : ranked, sharedProfiles, 4);
  }, [needsAccess, places, sharedProfiles, center, radiusKm, reachKm, style]);

  return (
    <Screen scroll header={<ScreenHeader look="gang" sticker="crew" title={t('discover.group.title')} back />} testID="group-interests-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <Text variant="callout" tone="secondary">
          {t('discover.group.intro')}
        </Text>

        <GroupBudgetCard ctx={ctx} />

        {myRow?.visibility === 'private' || !myRow ? (
          <Card style={{ backgroundColor: colors.privateSoft }} elevated={false} testID="group-you-private">
            <View style={[styles.row, { gap: spacing.md }]}>
              <IconTile icon="lock-closed" />
              <Text variant="footnote" style={styles.flex}>
                {t('discover.group.youPrivate')}
              </Text>
            </View>
            <Button
              title={myRow ? t('discover.group.sharePrompt') : t('discover.group.editMine')}
              size="sm"
              variant="tonal"
              icon={myRow ? 'people-outline' : 'options-outline'}
              onPress={() => router.push(interestsPath(tripId))}
              style={{ marginTop: spacing.md }}
              testID="group-share-mine"
            />
          </Card>
        ) : null}

        {/* --- Ce qui plaît à tout le monde : dit seulement quand tout le gang a répondu ------ */}
        <View style={{ gap: spacing.sm }}>
          <View>
            <Text variant="title2" accessibilityRole="header" testID="group-common-title">
              {t(everyone ? 'discover.group.common' : 'discover.group.commonNow')}
            </Text>
            {!everyone && agreement.commonThemes.length > 0 ? (
              <Text variant="footnote" tone="secondary" testID="group-common-from">
                {t('discover.group.commonFrom', { count: agreement.tasters, total: gangSize })}
              </Text>
            ) : null}
          </View>
          {agreement.commonThemes.length > 0 ? (
            <View style={[styles.wrap, { gap: spacing.sm }]} testID="group-common">
              {agreement.commonThemes.map((theme) => (
                <Chip key={theme} label={themeLabel(theme)} icon={THEME_ICONS[theme]} selected tone="success" />
              ))}
            </View>
          ) : (
            <Text variant="footnote" tone="secondary">
              {t('discover.group.commonNone')}
            </Text>
          )}
        </View>

        {/* --- Les goûts du groupe (barres) ------------------------------------------------ */}
        {agreement.themes.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="title2" accessibilityRole="header">
              {t('discover.group.topThemes')}
            </Text>
            <Card testID="group-themes">
              <View style={{ gap: spacing.md }}>
                {agreement.themes.map((vote) => (
                  <View key={vote.theme} style={{ gap: spacing.xs }}>
                    <View style={[styles.row, { gap: spacing.sm }]}>
                      <IconTile icon={THEME_ICONS[vote.theme]} size={28} />
                      <Text variant="subhead" weight="semibold" style={styles.flex}>
                        {themeLabel(vote.theme)}
                      </Text>
                      <AvatarStack users={usersOf(vote.userIds)} size={22} ringColor={colors.surface} />
                    </View>
                    <ProgressBar
                      value={contributors > 0 ? vote.userIds.length / contributors : 0}
                      tone={vote.userIds.length === contributors && contributors > 1 ? 'success' : 'primary'}
                      height={6}
                      accessibilityLabel={`${themeLabel(vote.theme)} : ${tn('discover.group.votes', vote.userIds.length)}`}
                    />
                  </View>
                ))}
              </View>
            </Card>
          </View>
        ) : null}

        {/* --- Pour contenter tout le monde -------------------------------------------------- */}
        {picks.length > 0 ? (
          <View style={{ gap: spacing.sm }} testID="group-balanced">
            <Text variant="title2" accessibilityRole="header">
              {t('discover.group.balancedTitle')}
            </Text>
            <Text variant="footnote" tone="secondary">
              {t('discover.group.balancedHint')}
            </Text>
            {picks.map((pick) => (
              <PlaceCard
                key={pick.ranked.place.id}
                ranked={pick.ranked}
                usersById={usersById}
                meId={me.id}
                gangSize={gangSize}
                eyebrow={t('discover.screen.balancedFor', { name: nameOf(pick.userId) })}
                access={needsAccess}
                onPress={() => router.push(placePath(tripId, pick.ranked.place.id))}
              />
            ))}
          </View>
        ) : null}

        {/* --- Incontournables -------------------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <Text variant="title2" accessibilityRole="header">
            {t('discover.group.wishes')}
          </Text>
          <Card padding="none" testID="group-wishes">
            {agreement.wishes.length === 0 ? (
              <Text tone="secondary" style={{ padding: spacing.lg }}>
                {t('discover.group.wishesEmpty')}
              </Text>
            ) : (
              agreement.wishes.map((vote, index) => (
                <View key={vote.wish.placeId}>
                  {index > 0 ? <Divider inset={spacing.lg} /> : null}
                  <ListRow
                    title={vote.wish.name}
                    subtitle={vote.userIds.map(nameOf).join(', ')}
                    left={<IconTile icon="heart" />}
                    right={<AvatarStack users={usersOf(vote.userIds)} size={24} ringColor={colors.surface} />}
                    onPress={() => router.push(placePath(tripId, vote.wish.placeId))}
                    chevron
                    testID={`group-wish-${vote.wish.placeId}`}
                  />
                </View>
              ))
            )}
          </Card>
        </View>

        {/* --- Chacun ses goûts --------------------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <Text variant="title2" accessibilityRole="header">
            {t('discover.group.people')}
          </Text>
          {members.map((member) => {
            // Seules les lignes partagées et visibles comptent ; la sienne s'affiche aussi si elle est privée.
            const row = rows.find(
              (item) =>
                item.ownerId === member.id &&
                (item.ownerId === me.id || (item.visibility !== 'private' && canView(item, me.id, trip))),
            );
            const themes = row ? normalizeThemes(row.themes) : [];
            return (
              <Card key={member.id} testID={`group-person-${member.id}`}>
                <View style={[styles.row, { gap: spacing.md }]}>
                  <Avatar name={member.name} color={member.color} avatar={member.avatar} size={36} />
                  <Text variant="headline" style={styles.flex}>
                    {nameOf(member.id)}
                  </Text>
                  {row ? <VisibilityBadge visibility={row.visibility} sharedWithCount={row.sharedWith.length} compact editable={false} /> : null}
                </View>
                {themes.length > 0 || (row?.wishes.length ?? 0) > 0 ? (
                  <View style={[styles.wrap, { gap: spacing.xs, marginTop: spacing.md }]}>
                    {themes.map((theme) => (
                      <View
                        key={theme}
                        style={[styles.tag, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
                        <Icon name={THEME_ICONS[theme]} size={13} tone="secondary" />
                        <Text variant="caption" tone="secondary">
                          {themeLabel(theme)}
                        </Text>
                      </View>
                    ))}
                    {row?.wishes.map((wish) => (
                      <View
                        key={wish.placeId}
                        style={[styles.tag, { backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
                        <Icon name="heart" size={12} tone="accent" />
                        <Text variant="caption" tone="accent" weight="medium">
                          {wish.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text variant="footnote" tone="tertiary" style={{ marginTop: spacing.sm }}>
                    {t('discover.group.personNothing')}
                  </Text>
                )}
              </Card>
            );
          })}
        </View>

        <View style={{ gap: spacing.sm }}>
          <Button title={t('discover.group.seeSuggestions')} icon="compass-outline" onPress={() => router.dismissTo(discoverPath(tripId))} fullWidth testID="group-see-suggestions" />
          <Button title={t('discover.group.editMine')} icon="options-outline" variant="secondary" onPress={() => router.push(interestsPath(tripId))} fullWidth />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 },
});
