import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { Checklist } from '@/domain/types';
import { goBackOr } from '@/features/planning/planDisplay';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { CategoryTiles, EmptyState, Fab, FAB_CLEARANCE, Screen, ScreenHeader, SectionHeader, useTheme, type IconName, type Tone } from '@/ui';

import { ChecklistCard } from './ChecklistCard';
import { buildSections, itemsByChecklist, LIST_FILTERS, type ListFilter } from './checklistModel';

const FILTER_LABELS = {
  all: 'checklists.filter.all',
  private: 'checklists.filter.private',
  shared: 'checklists.filter.shared',
} as const;

const FILTER_LOOK: Record<ListFilter, { icon: IconName; tone: Tone }> = {
  all: { icon: 'checkbox-outline', tone: 'primary' },
  private: { icon: 'lock-closed-outline', tone: 'private' },
  shared: { icon: 'people-outline', tone: 'success' },
};

const NO_ITEMS = [] as const;

/** Onglet « Listes » : les valises et to-do du voyage que l'identité affichée a le droit de voir. */
export default function ChecklistsScreen() {
  const ctx = useTripContext();
  // Voyage supprimé ou identité qui n'y participe pas : état vide commun.
  if (!ctx) return <TripUnavailable edges={['top']} />;
  return <ChecklistsContent ctx={ctx} />;
}

function ChecklistsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const [filter, setFilter] = useState<ListFilter>('all');

  // On ne garde QUE les listes visibles par l'identité affichée (les listes privées des autres restent cachées).
  const allLists = useRows('checklists', (list) => list.tripId === tripId, [tripId]);
  const lists = useMemo(() => allLists.filter((list) => canView(list, me.id, trip)), [allLists, me.id, trip]);
  const allItems = useRows('checklistItems', (item) => item.tripId === tripId, [tripId]);
  const itemsByList = useMemo(() => itemsByChecklist(allItems), [allItems]);

  const sections = useMemo(() => buildSections(lists, me.id, filter), [lists, me.id, filter]);

  const openList = (list: Checklist) => router.push(`/trip/${tripId}/list/${list.id}`);
  const newList = () => router.push(`/trip/${tripId}/list/new`);

  const filters = (
    <View style={{ paddingBottom: spacing.sm, paddingHorizontal: spacing.lg }}>
      <CategoryTiles
        options={LIST_FILTERS.map((value) => ({ value, label: t(FILTER_LABELS[value]), ...FILTER_LOOK[value], testID: `lists-filter-${value}` }))}
        value={filter}
        onChange={setFilter}
        accessibilityLabel={t('checklists.filter.label')}
        testID="lists-filters"
      />
    </View>
  );

  const empty =
    lists.length === 0 ? (
      <EmptyState
        sticker="trunk"
        title={t('checklists.empty.title')}
        message={t('checklists.empty.message')}
        actionLabel={t('checklists.empty.action')}
        onAction={newList}
        testID="lists-empty"
      />
    ) : (
      <EmptyState
        icon={filter === 'private' ? 'lock-closed-outline' : 'people-outline'}
        title={filter === 'private' ? t('checklists.empty.filteredPrivate') : t('checklists.empty.filteredShared')}
        message={t('checklists.empty.filteredMessage')}
        actionLabel={t('checklists.empty.showAll')}
        onAction={() => setFilter('all')}
        testID="lists-empty-filtered"
      />
    );

  return (
    <Screen
      // Sans marge latérale ici : c'est la liste qui la porte, pour ne pas couper l'ombre des cartes.
      padded={false}
      header={<ScreenHeader look="lists" sticker="trunk" title={t('checklists.title')} back={() => goBackOr(`/trip/${tripId}`)} right={<CurrentUserChip />} />}
      // Page vide : son bouton au centre suffit.
      floating={lists.length > 0 ? (
        <Fab
          icon="add"
          label={t('checklists.newList')}
          accessibilityLabel={t('checklists.newList')}
          onPress={newList}
          testID="lists-new"
        />
      ) : null}
      testID="lists-screen">
      {lists.length > 0 ? filters : null}
      <SectionList
        sections={sections}
        keyExtractor={(list) => list.id}
        renderSectionHeader={({ section }) => (
          <SectionHeader title={t(`checklists.sections.${section.kind}`)} style={styles.sectionHeader} />
        )}
        renderItem={({ item }) => (
          <ChecklistCard
            list={item}
            items={itemsByList[item.id] ?? NO_ITEMS}
            owner={usersById[item.ownerId]}
            mine={item.ownerId === me.id}
            onPress={() => openList(item)}
          />
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={<View style={styles.empty}>{empty}</View>}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        // Place pour le bouton « Nouvelle liste » : la dernière carte ne reste pas cachée dessous.
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, paddingBottom: FAB_CLEARANCE }]}
      />
    </Screen>
  );
}

function Separator() {
  const { spacing } = useTheme();
  return <View style={{ height: spacing.md }} />;
}

const styles = StyleSheet.create({
  sectionHeader: { marginTop: 12 },
  content: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center' },
});
