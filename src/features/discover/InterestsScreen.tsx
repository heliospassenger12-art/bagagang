import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { INTEREST_THEMES } from '@/domain/interests';
import { GROUP, PRIVATE } from '@/domain/permissions';
import { searchPlaces } from '@/domain/places';
import { isFromProfile } from '@/domain/profile';
import type { InterestTheme } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { addWish, removeWish, setMyInterestsShare, toggleMyTheme } from '@/services/discover';
import { haptics } from '@/services/haptics';
import {
  Badge,
  Button,
  Card,
  Divider,
  Icon,
  IconButton,
  ListRow,
  Screen,
  ScreenHeader,
  SectionHeader,
  SelectRow,
  Text,
  TextField,
  useTheme,
  useToast,
  VisibilityBadge,
} from '@/ui';

import { BudgetEditor } from './BudgetEditor';
import { TeamEstimateCard } from './TeamEstimateCard';
import { KIND_ICONS, kindLabel, placePath, swipePath } from './discoverDisplay';
import { ThemeTile } from './ThemeTile';
import { useDiscoverData } from './useDiscoverData';

/**
 * « Mes goûts » : thèmes aimés, lieux incontournables, et qui les voit (privé par défaut).
 * Avec `?welcome=1`, c'est l'étape facultative qui suit la création d'un voyage : on peut passer,
 * s'organiser seul, ou partager tout de suite avec le groupe.
 * Avec `?then=ideas` (étape « Envies » du fil, premier temps), il ne reste que les thèmes et leur partage : un
 * bouton en bas enchaîne sur « Ça vous tente ? ».
 */
export function InterestsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <InterestsContent key={ctx.me.id} ctx={ctx} />;
}

function InterestsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const params = useLocalSearchParams<{ welcome?: string | string[]; then?: string | string[] }>();
  const welcome = (Array.isArray(params.welcome) ? params.welcome[0] : params.welcome) === '1';
  const toIdeas = (Array.isArray(params.then) ? params.then[0] : params.then) === 'ideas';
  const { myRow, places } = useDiscoverData(ctx);
  const [query, setQuery] = useState('');

  const themes = myRow?.themes ?? [];
  const wishes = useMemo(() => myRow?.wishes ?? [], [myRow]);
  const visibility = myRow?.visibility ?? 'private';
  const results = useMemo(() => {
    if (query.trim().length < 2) return [];
    const taken = new Set(wishes.map((wish) => wish.placeId));
    return searchPlaces(places, query).filter((place) => !taken.has(place.id)).slice(0, 6);
  }, [places, query, wishes]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const toggle = (theme: InterestTheme) => void run(() => toggleMyTheme(tripId, theme, me.id));

  const share = (group: boolean) =>
    run(async () => {
      await setMyInterestsShare(tripId, group ? GROUP : PRIVATE, me.id);
      haptics.light();
      toast.show(group ? t('discover.interests.sharedToast') : t('discover.interests.privateToast'), {
        icon: group ? 'people' : 'lock-closed',
      });
    });

  const finish = async (group: boolean | null) => {
    if (group !== null) await share(group);
    else if (myRow) toast.show(t('discover.interests.saved'), { tone: 'success' });
    router.replace(`/trip/${tripId}`);
  };

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={welcome ? t('discover.interests.welcomeTitle') : toIdeas ? t('discover.interests.stepTitle') : t('discover.interests.title')}
          back={!welcome}
          right={
            welcome ? (
              <Button title={t('discover.interests.skip')} variant="ghost" size="sm" onPress={() => void finish(null)} testID="interests-skip" />
            ) : undefined
          }
        />
      }
      footer={
        toIdeas ? (
          <Button
            title={t('discover.interests.toIdeas')}
            variant="accent"
            size="lg"
            fullWidth
            onPress={() => router.replace(swipePath(tripId))}
            testID="interests-next"
          />
        ) : undefined
      }
      testID="interests-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        {welcome ? (
          <Card testID="interests-welcome">
            <Badge text={t('discover.interests.welcomeStep')} tone="primary" />
            <Text variant="callout" tone="secondary" style={{ marginTop: spacing.sm }}>
              {t('discover.interests.welcomeBody')}
            </Text>
          </Card>
        ) : null}

        {/* --- Thèmes ----------------------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <View style={styles.between}>
            <Text variant="title2" accessibilityRole="header">
              {t('discover.interests.themesTitle')}
            </Text>
            <Text variant="footnote" tone="secondary" testID="interests-count">
              {tn('discover.interests.selectedCount', themes.length)}
            </Text>
          </View>
          {isFromProfile(myRow) ? (
            <Text variant="footnote" tone="secondary" testID="interests-from-profile">
              {t('discover.interests.fromProfile')}
            </Text>
          ) : null}
          <View style={[styles.grid, { gap: spacing.sm }]}>
            {INTEREST_THEMES.map((theme) => (
              <ThemeTile key={theme} theme={theme} selected={themes.includes(theme)} onToggle={() => toggle(theme)} />
            ))}
          </View>
        </View>

        {/* --- Budget (même partage que les goûts) --------------------------------------- */}
        {toIdeas ? null : (
          <>
            <BudgetEditor ctx={ctx} />
            <TeamEstimateCard ctx={ctx} budgetLink={false} />
          </>
        )}

        {/* --- Incontournables -------------------------------------------------------- */}
        {toIdeas ? null : (
          <View style={{ gap: spacing.sm }}>
            <SectionHeader title={t('discover.interests.wishesTitle')} style={{ marginTop: 0, marginBottom: 0 }} />
            <Card padding="none">
              {wishes.length === 0 ? (
                <Text tone="secondary" style={{ padding: spacing.lg }}>
                  {t('discover.interests.wishesEmpty')}
                </Text>
              ) : (
                wishes.map((wish, index) => (
                  <View key={wish.placeId}>
                    {index > 0 ? <Divider inset={spacing.lg} /> : null}
                    <ListRow
                      title={wish.name}
                      left={<Icon name="heart" tone="accent" />}
                      onPress={() => router.push(placePath(tripId, wish.placeId))}
                      right={
                        <IconButton
                          icon="close-circle-outline"
                          onPress={() => void run(() => removeWish(tripId, wish.placeId, me.id))}
                          accessibilityLabel={t('discover.interests.removeWish', { name: wish.name })}
                          testID={`wish-remove-${wish.placeId}`}
                        />
                      }
                      testID={`wish-${wish.placeId}`}
                    />
                  </View>
                ))
              )}
            </Card>
            {places.length > 0 ? (
              <TextField
                label={t('discover.interests.searchLabel')}
                placeholder={t('discover.interests.searchPlaceholder')}
                value={query}
                onChangeText={setQuery}
                left={<Icon name="search-outline" size={18} tone="tertiary" />}
                autoCorrect={false}
                returnKeyType="search"
                testID="wish-search"
              />
            ) : (
              <Text variant="footnote" tone="secondary">
                {t('discover.interests.searchNoCity')}
              </Text>
            )}
            {query.trim().length >= 2 ? (
              <Card padding="none" testID="wish-results">
                {results.length === 0 ? (
                  <Text tone="secondary" style={{ padding: spacing.lg }}>
                    {t('discover.interests.searchNoResult')}
                  </Text>
                ) : (
                  results.map((place, index) => (
                    <View key={place.id}>
                      {index > 0 ? <Divider inset={spacing.lg} /> : null}
                      <ListRow
                        title={place.name}
                        subtitle={kindLabel(place.kind)}
                        left={<Icon name={KIND_ICONS[place.kind]} tone="primary" />}
                        right={<Icon name="add-circle" size={26} tone="primary" />}
                        accessibilityLabel={t('discover.interests.addWish', { name: place.name })}
                        onPress={() =>
                          void run(async () => {
                            await addWish(tripId, place, me.id);
                            haptics.success();
                            setQuery('');
                          })
                        }
                        testID={`wish-add-${place.id}`}
                      />
                    </View>
                  ))
                )}
              </Card>
            ) : null}
          </View>
        )}

        {/* --- Qui voit mes goûts ? (étape du fil, seul en voyage : personne à qui le dire) --- */}
        {toIdeas && members.length < 2 ? null : (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.between}>
              <Text variant="title2" accessibilityRole="header">
                {t('discover.interests.shareTitle')}
              </Text>
              <VisibilityBadge visibility={visibility} sharedWithCount={myRow?.sharedWith.length ?? 0} editable={false} />
            </View>
            {welcome ? (
              <View style={{ gap: spacing.sm }}>
                <Button
                  title={t('discover.interests.welcomeShare')}
                  icon="people-outline"
                  onPress={() => void finish(true)}
                  fullWidth
                  testID="interests-welcome-share"
                />
                <Button
                  title={t('discover.interests.welcomeAlone')}
                  icon="lock-closed-outline"
                  variant="secondary"
                  onPress={() => void finish(false)}
                  fullWidth
                  testID="interests-welcome-alone"
                />
                <Text variant="footnote" tone="secondary">
                  {`${t('discover.interests.sharePrivateHint')} ${t('discover.interests.shareGroupHint')}`}
                </Text>
              </View>
            ) : (
              <Card padding="none">
                <SelectRow
                  title={t('discover.interests.sharePrivate')}
                  subtitle={t('discover.interests.sharePrivateHint')}
                  left={<Icon name="lock-closed-outline" tone="secondary" />}
                  selected={visibility === 'private'}
                  onPress={() => void share(false)}
                  testID="interests-share-private"
                />
                <Divider inset={spacing.lg} />
                <SelectRow
                  title={t('discover.interests.shareGroup')}
                  subtitle={t('discover.interests.shareGroupHint')}
                  left={<Icon name="people-outline" tone="secondary" />}
                  selected={visibility === 'group'}
                  onPress={() => void share(true)}
                  testID="interests-share-group"
                />
              </Card>
            )}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
