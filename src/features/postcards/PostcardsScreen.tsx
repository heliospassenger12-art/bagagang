import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { ID, Postcard } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { MemoriesTop, TripUnavailable } from '@/features/trip';
import { t, type TKey } from '@/i18n';
import { deletePostcard, duplicatePostcard } from '@/services/postcards';
import { ActionSheet, CategoryTiles, EmptyState, Fab, Icon, roundColor, Screen, Text, confirm, useTheme, useToast, type IconName, type Tone } from '@/ui';

import { editPostcardPath, newPostcardPath, postcardPath } from './postcardContext';
import { PostcardTile } from './PostcardTile';

/** Cartes postales du voyage visibles par l'identité affichée. */
export default function PostcardsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : en changeant d'identité, le filtre et le menu ouvert repartent de zéro.
  return <PostcardsContent key={ctx.me.id} ctx={ctx} />;
}

type Filter = 'all' | 'mine' | 'shared';

const FILTERS: readonly { id: Filter; label: TKey; icon: IconName; tone: Tone }[] = [
  { id: 'all', label: 'postcards.list.filterAll', icon: 'mail-outline', tone: 'warning' },
  { id: 'mine', label: 'postcards.list.filterMine', icon: 'person-outline', tone: 'primary' },
  { id: 'shared', label: 'postcards.list.filterShared', icon: 'people-outline', tone: 'success' },
];

/** Les trois gestes mis en avant quand il n'y a encore aucune carte. */
const STEPS: readonly { icon: IconName; label: TKey }[] = [
  { icon: 'images-outline', label: 'postcards.list.emptyStepCompose' },
  { icon: 'chatbubble-ellipses-outline', label: 'postcards.list.emptyStepSend' },
  { icon: 'print-outline', label: 'postcards.list.emptyStepPrint' },
];

const COLUMNS = 2;

function time(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function PostcardsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const postcards = useRows('postcards', (postcard) => postcard.tripId === tripId, [tripId]);
  const [filter, setFilter] = useState<Filter>('all');
  const [menuId, setMenuId] = useState<ID | null>(null);
  const [gridWidth, setGridWidth] = useState(0);

  // Règle privé / partagé : on ne montre que ce que l'identité affichée a le droit de voir.
  // La carte privée d'un autre participant n'apparaît donc nulle part.
  const visible = useMemo(
    () =>
      postcards
        .filter((postcard) => canView(postcard, me.id, trip))
        .sort((a, b) => time(b.updatedAt) - time(a.updatedAt) || b.id.localeCompare(a.id)),
    [postcards, me.id, trip],
  );
  const counts = useMemo(() => {
    const mine = visible.filter((postcard) => postcard.ownerId === me.id).length;
    return { all: visible.length, mine, shared: visible.length - mine };
  }, [visible, me.id]);
  const shown = useMemo(
    () => visible.filter((postcard) => filter === 'all' || (filter === 'mine') === (postcard.ownerId === me.id)),
    [visible, filter, me.id],
  );

  // Le menu suit la base : une carte supprimée ou redevenue privée le referme toute seule.
  const menuCard = menuId ? (visible.find((postcard) => postcard.id === menuId && postcard.ownerId === me.id) ?? null) : null;

  const openNew = () => router.push(newPostcardPath(tripId));
  const open = (postcard: Postcard) => router.push(postcardPath(tripId, postcard.id));
  const openEditor = (postcard: Postcard) => router.push(editPostcardPath(tripId, postcard.id));

  const duplicate = async (postcard: Postcard) => {
    try {
      await duplicatePostcard(postcard.id, me.id, { title: t('postcards.context.copyTitle', { title: postcard.title }) });
      toast.show(t('postcards.list.duplicated'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const remove = async (postcard: Postcard) => {
    const ok = await confirm({
      title: t('postcards.list.deleteTitle'),
      message: t('postcards.list.deleteMessage', { title: postcard.title }),
      confirmLabel: t('postcards.list.delete'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deletePostcard(postcard.id, me.id);
      toast.show(t('postcards.list.deleted'));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const gap = spacing.md;
  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - gap * (COLUMNS - 1)) / COLUMNS) : 0;

  return (
    <Screen
      padded={false}
      edges={['bottom']}
      // Page vide : son bouton au centre suffit.
      floating={
        visible.length > 0 ? <Fab icon="add" label={t('postcards.list.add')} onPress={openNew} accessibilityLabel={t('postcards.list.add')} testID="postcards-add" /> : null
      }
      testID="postcards-screen">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 112 }]}>
        <MemoriesTop trip={trip} value="postcards" />
        <View style={[styles.content, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.md }]}>
        {visible.length === 0 ? (
          // Aucune carte : on donne envie d'en faire une, en disant ce qu'on pourra en faire.
          <View style={[styles.empty, { gap: spacing.lg }]}>
            <EmptyState
              sticker="mailer"
              title={t('postcards.list.emptyTitle')}
              message={t('postcards.list.emptyMessage')}
              actionLabel={t('postcards.list.add')}
              onAction={openNew}
              testID="postcards-empty"
            />
            <View
              style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md }}
              testID="postcards-empty-steps">
              <Text variant="subhead" weight="semibold">
                {t('postcards.list.emptyHint')}
              </Text>
              {STEPS.map((step, index) => (
                <View key={step.label} style={[styles.step, { gap: spacing.md }]}>
                  <View style={[styles.bubble, { backgroundColor: roundColor(index).fill, borderRadius: radius.md }]}>
                    <Icon name={step.icon} size={18} color={roundColor(index).ink} />
                  </View>
                  <Text variant="subhead" tone="secondary" style={styles.grow}>
                    {t(step.label)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <>
            <CategoryTiles
              options={FILTERS.map(({ id, label, icon, tone }) => ({ value: id, label: t(label), icon, tone, count: counts[id], testID: `postcards-filter-${id}` }))}
              value={filter}
              onChange={setFilter}
              accessibilityLabel={t('postcards.list.filterLabel')}
              testID="postcards-filters"
            />
            <Text variant="footnote" tone="secondary" testID="postcards-owner-rule">
              {t('postcards.list.intro')}
            </Text>

            <View style={[styles.grid, { gap }]} onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)} testID="postcards-grid">
              {tileWidth > 0
                ? shown.map((postcard, index) => (
                    <PostcardTile
                      key={postcard.id}
                      postcard={postcard}
                      index={index}
                      me={me}
                      members={members}
                      owner={postcard.ownerId === me.id ? undefined : usersById[postcard.ownerId]}
                      width={tileWidth}
                      onOpen={open}
                      onMore={(card) => setMenuId(card.id)}
                    />
                  ))
                : null}
            </View>

            {shown.length === 0 ? (
              <EmptyState
                icon={filter === 'mine' ? 'create-outline' : 'people-outline'}
                title={t(filter === 'mine' ? 'postcards.list.emptyMineTitle' : 'postcards.list.emptySharedTitle')}
                message={t(filter === 'mine' ? 'postcards.list.emptyMineMessage' : 'postcards.list.emptySharedMessage')}
                actionLabel={filter === 'mine' ? t('postcards.list.add') : undefined}
                onAction={filter === 'mine' ? openNew : undefined}
                testID="postcards-filter-empty"
              />
            ) : null}
          </>
        )}
        </View>
      </ScrollView>

      <ActionSheet
        visible={!!menuCard}
        onClose={() => setMenuId(null)}
        title={menuCard ? t('postcards.list.actionsTitle', { title: menuCard.title }) : undefined}
        actions={
          menuCard
            ? [
                { key: 'open', label: t('postcards.list.open'), icon: 'mail-open-outline', onPress: () => open(menuCard) },
                { key: 'edit', label: t('postcards.list.edit'), icon: 'create-outline', onPress: () => openEditor(menuCard) },
                { key: 'duplicate', label: t('postcards.list.duplicate'), icon: 'copy-outline', onPress: () => void duplicate(menuCard) },
                { key: 'delete', label: t('postcards.list.delete'), icon: 'trash-outline', destructive: true, onPress: () => void remove(menuCard) },
              ]
            : []
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center' },
  step: { flexDirection: 'row', alignItems: 'center' },
  bubble: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
