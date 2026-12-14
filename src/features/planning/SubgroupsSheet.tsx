import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { activeMembers, SUBGROUP_NAME_MAX } from '@/domain/subgroups';
import type { ID, Subgroup } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { createSubgroup, deleteSubgroup, updateSubgroup } from '@/services/planningGroups';
import { AvatarStack, Button, Card, confirm, Icon, Sheet, Text, TextField, useTheme, useToast } from '@/ui';

import { MemberPicker } from './MemberPicker';
import { SubgroupChip } from './SubgroupChip';

export interface SubgroupsSheetProps {
  ctx: TripContext;
  subgroups: readonly Subgroup[];
  visible: boolean;
  onClose: () => void;
}

type Draft = { id: ID | null; name: string; memberIds: ID[] };

/**
 * Feuille « Sous-groupes » : la liste des sous-groupes du voyage que l'on voit (ceux que l'on a créés
 * ou dont on est membre ; `subgroups` vient de `useSubgroups`) et un petit formulaire pour en créer
 * ou en modifier un. Seul le créateur d'un sous-groupe le modifie.
 */
export function SubgroupsSheet({ ctx, subgroups, visible, onClose }: SubgroupsSheetProps) {
  const { trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [membersError, setMembersError] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const close = () => {
    setDraft(null);
    onClose();
  };

  const startCreate = () => {
    setNameError(undefined);
    setMembersError(undefined);
    setDraft({ id: null, name: '', memberIds: [me.id] });
  };

  const startEdit = (group: Subgroup) => {
    setNameError(undefined);
    setMembersError(undefined);
    setDraft({ id: group.id, name: group.name, memberIds: activeMembers(group, trip) });
  };

  const save = async () => {
    if (!draft || saving) return;
    let valid = true;
    if (draft.name.trim().length === 0) {
      setNameError(t('planning.subgroups.nameRequired'));
      valid = false;
    }
    if (draft.memberIds.length === 0) {
      setMembersError(t('planning.subgroups.membersRequired'));
      valid = false;
    }
    if (!valid) {
      haptics.warning();
      return;
    }
    setSaving(true);
    try {
      if (draft.id) await updateSubgroup(draft.id, { name: draft.name, memberIds: draft.memberIds }, me.id);
      else await createSubgroup(trip.id, { name: draft.name, memberIds: draft.memberIds }, me.id);
      haptics.success();
      toast.show(draft.id ? t('planning.subgroups.saved') : t('planning.subgroups.created'), { tone: 'success' });
      setDraft(null);
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('planning.subgroups.duplicate') }), { tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (group: Subgroup) => {
    const confirmed = await confirm({
      title: t('planning.subgroups.deleteTitle', { name: group.name }),
      message: t('planning.subgroups.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteSubgroup(group.id, me.id);
      haptics.success();
      toast.show(t('planning.subgroups.deleted'), { tone: 'success' });
      setDraft(null);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const editing = draft?.id ? subgroups.find((group) => group.id === draft.id) ?? null : null;

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={draft ? (draft.id ? t('planning.subgroups.editTitle') : t('planning.subgroups.create')) : t('planning.subgroups.title')}
      scroll
      footer={
        draft ? (
          <View style={{ gap: spacing.sm }}>
            <Button
              title={draft.id ? t('planning.subgroups.save') : t('planning.subgroups.createSubmit')}
              onPress={save}
              loading={saving}
              fullWidth
              testID="subgroups-save"
            />
            <Button title={t('common.cancel')} variant="ghost" onPress={() => setDraft(null)} fullWidth testID="subgroups-cancel" />
          </View>
        ) : (
          <Button title={t('planning.subgroups.create')} icon="add" onPress={startCreate} fullWidth testID="subgroups-create" />
        )
      }
      testID="subgroups-sheet">
      {draft ? (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
          <TextField
            label={t('planning.subgroups.nameLabel')}
            placeholder={t('planning.subgroups.namePlaceholder')}
            value={draft.name}
            onChangeText={(name) => {
              setDraft({ ...draft, name });
              setNameError(undefined);
            }}
            error={nameError}
            maxLength={SUBGROUP_NAME_MAX}
            returnKeyType="done"
            testID="subgroups-name"
          />
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="medium" tone="secondary">
              {t('planning.subgroups.membersLabel')}
            </Text>
            <MemberPicker
              members={members}
              value={draft.memberIds}
              onChange={(memberIds) => {
                setDraft({ ...draft, memberIds });
                setMembersError(undefined);
              }}
              meId={me.id}
              itemLabelKey="planning.subgroups.memberLabel"
              testID="subgroups-member"
            />
            {membersError ? (
              <Text variant="footnote" tone="danger">
                {membersError}
              </Text>
            ) : null}
          </View>
          <View style={[styles.row, { gap: spacing.sm }]} accessible accessibilityRole="text" testID="subgroups-privacy">
            <Icon name="lock-closed-outline" size={16} tone="secondary" />
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('planning.subgroups.privacyNote')}
            </Text>
          </View>
          {editing ? (
            <Button
              title={t('planning.subgroups.delete')}
              icon="trash-outline"
              variant="danger"
              onPress={() => void remove(editing)}
              fullWidth
              testID="subgroups-delete"
            />
          ) : null}
        </View>
      ) : (
        <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
          <Text variant="subhead" tone="secondary">
            {t('planning.subgroups.intro')}
          </Text>
          {subgroups.length === 0 ? (
            <Text variant="subhead" tone="tertiary" testID="subgroups-empty">
              {t('planning.subgroups.empty')}
            </Text>
          ) : null}
          {subgroups.map((group) => {
            const ids = activeMembers(group, trip);
            const people = ids.map((id) => usersById[id]).filter((user) => !!user);
            const mine = group.createdBy === me.id;
            const creator = usersById[group.createdBy]?.name ?? '?';
            return (
              <Card key={group.id} elevated={false} padding="md" testID={`subgroups-item-${group.name}`}>
                <View style={[styles.row, { gap: spacing.md }]}>
                  <View style={[styles.flex, { gap: spacing.xs + 2 }]}>
                    <SubgroupChip name={group.name} color={group.color} />
                    <View style={[styles.row, { gap: spacing.sm }]}>
                      <AvatarStack users={people} size={24} />
                      <Text variant="footnote" tone="secondary" style={styles.flex} numberOfLines={2}>
                        {people.map((user) => user.name).join(', ')} · {tn('planning.subgroups.members', ids.length)}
                      </Text>
                    </View>
                    <Text variant="caption" tone="tertiary">
                      {mine ? t('planning.subgroups.createdBy', { name: me.name }) : t('planning.subgroups.onlyCreator', { name: creator })}
                    </Text>
                  </View>
                  {mine ? (
                    <Button
                      title={t('planning.subgroups.edit')}
                      variant="tonal"
                      size="sm"
                      onPress={() => startEdit(group)}
                      testID={`subgroups-edit-${group.name}`}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, flexShrink: 1 },
});
