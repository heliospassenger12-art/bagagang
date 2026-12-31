import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, type ListRenderItem } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { computeProgress, groupByCategory } from '@/domain/checklists';
import { canManage, GROUP, type ShareSettings } from '@/domain/permissions';
import type { Checklist, ChecklistCategory, ChecklistItem, ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { shareItemToChat } from '@/features/common/shareToChat';
import { dePrefix, t, tn } from '@/i18n';
import {
  addChecklistItem,
  deleteChecklist,
  deleteChecklistItem,
  deleteDoneItems,
  duplicateChecklist,
  renameChecklist,
  setChecklistShare,
  toggleChecklistItem,
  uncheckAllItems,
  updateChecklistItem,
  type ChecklistItemInput,
} from '@/services/checklists';
import { haptics } from '@/services/haptics';
import {
  ActionSheet,
  Avatar,
  Card,
  confirm,
  Divider,
  EmptyState,
  Icon,
  IconButton,
  IconTile,
  KEYBOARD_DISMISS,
  ProgressBar,
  Screen,
  ScreenHeader,
  SwitchRow,
  Text,
  useTheme,
  useToast,
  VisibilityControl,
  VisibilityPicker,
  type ActionSheetAction,
  type TextFieldRef,
} from '@/ui';

import { categoryIcon, categoryLabel } from './categories';
import { CategorySheet } from './CategorySheet';
import { buildDetailRows, defaultCategory, type DetailRow } from './checklistModel';
import { ChecklistItemRow } from './ChecklistItemRow';
import { ItemEditSheet } from './ItemEditSheet';
import { progressText } from './progressText';
import { QuickAddBar } from './QuickAddBar';
import { RenameSheet } from './RenameSheet';
import { useKeyboardVisible } from './useKeyboardVisible';

/** Image d'une liste gardée à l'écran pendant qu'on la supprime (évite un flash « liste indisponible »). */
export interface FrozenChecklist {
  list: Checklist;
  items: ChecklistItem[];
}

export interface ChecklistDetailContentProps {
  ctx: TripContext;
  list: Checklist;
  /** Lignes figées, fournies seulement pendant la suppression de la liste. */
  frozenItems?: ChecklistItem[];
  onFreeze: (frozen: FrozenChecklist | null) => void;
  onBack: () => void;
}

/** Dernière catégorie utilisée dans la barre d'ajout, par liste (le temps que l'app reste ouverte). */
const lastCategoryByList = new Map<ID, ChecklistCategory>();

/** Contenu du détail d'une liste : avancement, lignes par catégorie, ajout rapide, menu. */
export function ChecklistDetailContent({ ctx, list, frozenItems, onFreeze, onBack }: ChecklistDetailContentProps) {
  const { tripId, me, members, usersById } = ctx;
  const theme = useTheme();
  const { spacing } = theme;
  const toast = useToast();
  const keyboardVisible = useKeyboardVisible();

  const listId = list.id;
  const liveItems = useRows('checklistItems', (item) => item.checklistId === listId, [listId]);
  const items = frozenItems ?? liveItems;
  const hideDone = useSession((state) => state.hideDoneByChecklist[listId] ?? false);

  const isOwner = canManage(list, me.id);
  const owner = usersById[list.ownerId];
  const ownerName = owner?.name ?? '?';
  // Sur une liste partagée, on affiche qui a coché chaque ligne.
  const showDoneBy = list.visibility !== 'private';

  const progress = useMemo(() => computeProgress(items), [items]);
  const complete = progress.total > 0 && progress.done === progress.total;
  const rows = useMemo(() => buildDetailRows(groupByCategory(items, { hideDone })), [items, hideDone]);
  const share = useMemo<ShareSettings>(
    () => ({ visibility: list.visibility, sharedWith: list.sharedWith }),
    [list.visibility, list.sharedWith],
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editItem, setEditItem] = useState<ChecklistItem | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [category, setCategory] = useState<ChecklistCategory>(() =>
    defaultCategory(list.kind, lastCategoryByList.get(listId)),
  );

  const inputRef = useRef<TextFieldRef>(null);
  const listRef = useRef<FlatList<DetailRow>>(null);
  // Élément qui vient d'être ajouté : on fait défiler la liste jusqu'à lui dès qu'il apparaît.
  const pendingScroll = useRef<ID | null>(null);

  useEffect(() => {
    const id = pendingScroll.current;
    if (!id) return;
    const index = rows.findIndex((row) => row.type === 'item' && row.item.id === id);
    if (index < 0) return;
    pendingScroll.current = null;
    listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: true });
  }, [rows]);

  /** Message d'erreur adapté aux listes, affiché en toast (aucune feuille n'est ouverte à ce moment-là). */
  const showError = useCallback(
    (error: unknown, forbidden: string = t('checklists.errors.forbiddenContribute')) => {
      toast.show(errorMessage(error, { forbidden, 'not-found': t('checklists.errors.listGone') }), { tone: 'danger' });
    },
    [toast],
  );

  // --- Lignes ---------------------------------------------------------------

  const toggle = useCallback(
    (item: ChecklistItem) => {
      // Le retour haptique est déjà joué par la coche elle-même.
      toggleChecklistItem(item.id, me.id).catch((error: unknown) => showError(error));
    },
    [me.id, showError],
  );

  const openEdit = useCallback((item: ChecklistItem) => {
    setEditItem(item);
    setEditOpen(true);
  }, []);

  const saveItem = async (item: ChecklistItem, patch: ChecklistItemInput) => {
    await updateChecklistItem(item.id, patch, me.id);
    setEditOpen(false);
  };

  const removeItem = async (item: ChecklistItem) => {
    await deleteChecklistItem(item.id, me.id);
    haptics.light();
    setEditOpen(false);
  };

  const addItem = async (label: string): Promise<boolean> => {
    try {
      const item = await addChecklistItem(listId, { label, category }, me.id);
      haptics.light();
      pendingScroll.current = item.id;
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  };

  const chooseCategory = (next: ChecklistCategory) => {
    haptics.selection();
    setCategory(next);
    lastCategoryByList.set(listId, next);
    setCategoryOpen(false);
  };

  // --- Partage --------------------------------------------------------------

  const changeShare = async (next: ShareSettings) => {
    await setChecklistShare(listId, next, me.id);
  };

  // Depuis le menu « Partage » : même réglage que le badge, avec le message de confirmation.
  const changeShareFromMenu = (next: ShareSettings) => {
    const becamePrivate = next.visibility === 'private';
    changeShare(next)
      .then(() => {
        haptics.light();
        toast.show(becamePrivate ? t('common.visibility.madePrivate') : t('common.visibility.madeShared'), {
          icon: becamePrivate ? 'lock-closed' : 'people',
        });
      })
      .catch((error: unknown) => showError(error, t('checklists.errors.forbiddenManage')));
  };

  // --- Actions du menu ------------------------------------------------------

  const rename = async (title: string) => {
    await renameChecklist(listId, title, me.id);
    setRenameOpen(false);
  };

  const duplicate = async () => {
    try {
      const copy = await duplicateChecklist(listId, t('checklists.duplicate.copyTitle', { title: list.title }), me.id);
      haptics.success();
      toast.show(t('checklists.duplicate.done'), { tone: 'success', icon: 'lock-closed' });
      router.push(`/trip/${tripId}/list/${copy.id}`);
    } catch (error) {
      showError(error);
    }
  };

  const uncheckAll = async () => {
    const accepted = await confirm({
      title: t('checklists.uncheckAll.confirmTitle'),
      message: showDoneBy ? t('checklists.uncheckAll.confirmMessage') : undefined,
      confirmLabel: t('checklists.uncheckAll.confirm'),
    });
    if (!accepted) return;
    try {
      const count = await uncheckAllItems(listId, me.id);
      haptics.light();
      toast.show(tn('checklists.uncheckAll.done', count));
    } catch (error) {
      showError(error);
    }
  };

  const removeDone = async () => {
    const accepted = await confirm({
      title: t('checklists.deleteDone.confirmTitle'),
      message: t('checklists.deleteDone.confirmMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!accepted) return;
    try {
      const count = await deleteDoneItems(listId, me.id);
      haptics.light();
      toast.show(tn('checklists.deleteDone.done', count));
    } catch (error) {
      showError(error, t('checklists.errors.forbiddenManage'));
    }
  };

  const sendToChat = async () => {
    const result = await shareItemToChat({
      tripId,
      me,
      item: list,
      type: 'checklist',
      ownerName,
      makeGroup: () => setChecklistShare(listId, GROUP, me.id),
    });
    if (result === 'sent') {
      haptics.success();
      toast.show(t('chatShare.sent'), { tone: 'success', icon: 'chatbubbles' });
    } else if (result === 'failed') {
      toast.show(t('chatShare.failed'), { tone: 'danger' });
    }
  };

  const removeList = async () => {
    const accepted = await confirm({
      title: t('checklists.deleteList.confirmTitle', { title: list.title }),
      message: t('checklists.deleteList.confirmMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!accepted) return;
    // On fige l'affichage AVANT de supprimer : l'écran se referme sur la liste telle qu'elle était.
    onFreeze({ list, items });
    try {
      await deleteChecklist(listId, me.id);
      haptics.light();
      toast.show(t('checklists.deleteList.done'));
      onBack();
    } catch (error) {
      onFreeze(null);
      showError(error, t('checklists.errors.forbiddenManage'));
    }
  };

  const hasDone = progress.done > 0;
  const actions: ActionSheetAction[] = [
    ...(isOwner
      ? [
          { key: 'rename', label: t('checklists.menu.rename'), icon: 'pencil-outline', onPress: () => setRenameOpen(true) },
          { key: 'share', label: t('checklists.menu.share'), icon: 'people-outline', onPress: () => setShareOpen(true) },
        ] satisfies ActionSheetAction[]
      : []),
    { key: 'duplicate', label: t('checklists.menu.duplicate'), icon: 'copy-outline', onPress: () => void duplicate() },
    {
      key: 'uncheck',
      label: t('checklists.menu.uncheckAll'),
      icon: 'refresh-outline',
      onPress: () => void uncheckAll(),
      disabled: !hasDone,
    },
    ...(isOwner
      ? [
          {
            key: 'delete-done',
            label: t('checklists.menu.deleteDone'),
            icon: 'checkmark-done-outline',
            onPress: () => void removeDone(),
            disabled: !hasDone,
          },
        ] satisfies ActionSheetAction[]
      : []),
    { key: 'chat', label: t('checklists.menu.sendToChat'), icon: 'chatbubbles-outline', onPress: () => void sendToChat() },
    ...(isOwner
      ? [
          {
            key: 'delete',
            label: t('checklists.menu.delete'),
            icon: 'trash-outline',
            onPress: () => void removeList(),
            destructive: true,
          },
        ] satisfies ActionSheetAction[]
      : []),
  ];

  // --- Affichage ------------------------------------------------------------

  const renderRow: ListRenderItem<DetailRow> = ({ item: row }) => {
    if (row.type === 'header') {
      const { group } = row;
      const groupDone = group.done === group.total;
      return (
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('checklists.detail.categoryA11y', {
            category: categoryLabel(group.category),
            done: group.done,
            total: group.total,
          })}
          style={[styles.categoryHeader, { gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.sm }]}
          testID={`category-${group.category}`}>
          <IconTile icon={categoryIcon(group.category)} size={26} />
          <Text variant="subhead" weight="semibold" tone="secondary" style={styles.flex}>
            {categoryLabel(group.category)}
          </Text>
          {groupDone ? <Icon name="checkmark-circle" size={16} tone="success" /> : null}
          <Text variant="footnote" weight="semibold" tone={groupDone ? 'success' : 'tertiary'}>
            {t('checklists.detail.categoryCount', { done: group.done, total: group.total })}
          </Text>
        </View>
      );
    }
    const { item } = row;
    const doneByText =
      showDoneBy && item.done && item.doneBy
        ? item.doneBy === me.id
          ? t('checklists.detail.doneByYou')
          : t('checklists.detail.doneBy', { name: usersById[item.doneBy]?.name ?? '?' })
        : undefined;
    return (
      <ChecklistItemRow item={item} position={row.position} doneByText={doneByText} onToggle={toggle} onEdit={openEdit} />
    );
  };

  const listHeader = (
    <View style={{ gap: spacing.md, paddingTop: spacing.xs }}>
      {/* Privé / partagé toujours visible ; seul le propriétaire peut le modifier en touchant le badge. */}
      <View style={[styles.meta, { gap: spacing.sm }]}>
        <VisibilityControl
          value={share}
          onChange={isOwner ? changeShare : undefined}
          members={members}
          ownerId={list.ownerId}
          currentUserId={me.id}
          ownerName={ownerName}
          long
          testID="list-visibility"
        />
        {isOwner ? (
          <Text variant="footnote" tone="secondary">
            {t('checklists.myList')}
          </Text>
        ) : (
          <View style={[styles.owner, { gap: spacing.xs + 2 }]}>
            {owner ? <Avatar name={owner.name} color={owner.color} avatar={owner.avatar} size={22} /> : null}
            <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.shrink} testID="list-owner">
              {t('checklists.ownerList', { de: dePrefix(ownerName), name: ownerName })}
            </Text>
          </View>
        )}
      </View>

      <Card padding="md">
        <View style={[styles.progressTop, { gap: spacing.sm, marginBottom: spacing.sm }]}>
          <Text variant="headline" testID="list-progress">
            {progressText(progress)}
          </Text>
          {complete ? (
            <Animated.View entering={FadeInDown.duration(220)}>
              <Text variant="subhead" weight="semibold" tone="success" testID="list-all-done">
                {t('checklists.detail.allDone')}
              </Text>
            </Animated.View>
          ) : null}
        </View>
        <ProgressBar
          value={progress.ratio}
          tone={complete ? 'success' : 'primary'}
          accessibilityLabel={t('checklists.progressA11y')}
        />
        <Divider spacing="md" />
        <SwitchRow
          label={t('checklists.detail.hideDone')}
          description={hideDone && progress.done > 0 ? t('checklists.detail.hideDoneHint') : undefined}
          value={hideDone}
          onValueChange={(value) => session.setHideDone(listId, value)}
          // La carte porte déjà la marge : on retire celle de la ligne pour aligner le texte.
          style={styles.switchRow}
          testID="list-hide-done"
        />
      </Card>
    </View>
  );

  return (
    <Screen
      // Clavier ouvert : la barre d'ajout se colle au clavier, sans la marge du bas de l'iPhone.
      edges={keyboardVisible ? ['top'] : ['top', 'bottom']}
      padded={false}
      keyboardAvoiding
      header={
        <ScreenHeader
          look="lists"
          sticker="trunk"
          title={list.title}
          back={onBack}
          right={
            <IconButton
              icon="ellipsis-horizontal"
              onPress={() => setMenuOpen(true)}
              accessibilityLabel={t('checklists.detail.menu')}
              testID="list-menu"
            />
          }
        />
      }
      footer={
        <QuickAddBar
          kind={list.kind}
          category={category}
          onCategoryPress={() => setCategoryOpen(true)}
          onAdd={addItem}
          inputRef={inputRef}
        />
      }
      testID="list-detail">
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <EmptyState
            icon={list.kind === 'packing' ? 'briefcase-outline' : 'checkbox-outline'}
            title={t('checklists.detail.emptyTitle')}
            message={t('checklists.detail.emptyMessage')}
            testID="list-empty"
          />
        }
        // Hauteurs variables : si la ligne visée n'est pas encore mesurée, on s'en approche.
        onScrollToIndexFailed={(info) =>
          listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true })
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={KEYBOARD_DISMISS}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xl }}
      />

      {/* Feuilles : toujours présentes, on pilote `visible`. */}
      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={list.title} actions={actions} />
      <RenameSheet visible={renameOpen} currentTitle={list.title} onClose={() => setRenameOpen(false)} onSave={rename} />
      <VisibilityPicker
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        value={share}
        onChange={changeShareFromMenu}
        members={members}
        ownerId={list.ownerId}
        canEdit={isOwner}
        ownerName={ownerName}
      />
      <CategorySheet
        visible={categoryOpen}
        value={category}
        onSelect={chooseCategory}
        onClose={() => setCategoryOpen(false)}
        // La feuille a fermé le clavier : on le rend à la barre d'ajout.
        onClosed={() => inputRef.current?.focus()}
      />
      <ItemEditSheet
        visible={editOpen}
        item={editItem}
        onClose={() => setEditOpen(false)}
        onSave={saveItem}
        onDelete={removeItem}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  owner: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  progressTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  categoryHeader: { flexDirection: 'row', alignItems: 'center' },
  switchRow: { paddingHorizontal: 0, paddingVertical: 4 },
});
