import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ShareSettings } from '@/domain/permissions';
import type { ID, User, Visibility } from '@/domain/types';
import { t } from '@/i18n';

import { Avatar } from './Avatar';
import { Button } from './Button';
import { Icon } from './Icon';
import { SelectRow } from './SelectRow';
import { resolveShareDraft } from './shareDraft';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { VISIBILITY_ORDER, visibilityMeta } from './visibilityMeta';

export interface VisibilityPickerProps {
  visible: boolean;
  onClose: () => void;
  /** Réglage actuellement enregistré. */
  value: ShareSettings;
  /** Reçoit le nouveau réglage, déjà nettoyé, quand l'utilisateur enregistre. */
  onChange: (next: ShareSettings) => void;
  /** Participants du voyage (le propriétaire peut en faire partie : il est retiré de la liste à cocher). */
  members: User[];
  ownerId: ID;
  /** `false` : la feuille montre l'état du partage sans permettre de le modifier. */
  canEdit: boolean;
  /** Nom du propriétaire, pour le message « Seul·e … peut modifier le partage ». */
  ownerName?: string;
  /** Propose l'option « certaines personnes » (par défaut `true`). */
  allowCustom?: boolean;
  /** Titre de la feuille (par défaut « Qui peut voir ? »). */
  title?: string;
}

/**
 * Feuille « Qui peut voir ? » : privé, tout le groupe ou certaines personnes.
 * Rien n'est modifié tant que l'utilisateur n'a pas touché « Enregistrer ».
 */
export function VisibilityPicker({
  visible,
  onClose,
  value,
  onChange,
  members,
  ownerId,
  canEdit,
  ownerName,
  allowCustom = true,
  title,
}: VisibilityPickerProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;

  // Brouillon : ce que l'utilisateur est en train de choisir, pas encore enregistré.
  const [draft, setDraft] = useState<ShareSettings>(value);
  // À chaque ouverture, le brouillon repart du réglage enregistré.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft({ visibility: value.visibility, sharedWith: [...value.sharedWith] });
  }

  const others = members.filter((member) => member.id !== ownerId);
  const showCustom = (allowCustom && others.length > 0) || value.visibility === 'custom';
  const options = VISIBILITY_ORDER.filter((option) => option !== 'custom' || showCustom);
  const selectedIds = others.filter((member) => draft.sharedWith.includes(member.id)).map((member) => member.id);
  const resolvedOwnerName = ownerName ?? members.find((member) => member.id === ownerId)?.name;

  const choose = (visibility: Visibility) => setDraft((current) => ({ ...current, visibility }));
  const togglePerson = (id: ID) =>
    setDraft((current) => ({
      ...current,
      sharedWith: current.sharedWith.includes(id)
        ? current.sharedWith.filter((other) => other !== id)
        : [...current.sharedWith, id],
    }));

  const save = () => {
    // Mêmes règles que `normalizeShare` : « certains » sans personne redevient privé.
    onChange(
      resolveShareDraft(
        draft,
        members.map((member) => member.id),
        ownerId,
      ),
    );
    onClose();
  };

  const iconBubble = (option: Visibility) => {
    const meta = visibilityMeta(theme, option);
    return (
      <View style={[styles.bubble, { backgroundColor: meta.soft }]}>
        <Icon name={meta.icon} size={20} color={meta.color} />
      </View>
    );
  };

  if (!canEdit) {
    const meta = visibilityMeta(theme, value.visibility);
    // Le propriétaire d'abord, puis les personnes choisies.
    const audience = [
      ...members.filter((member) => member.id === ownerId),
      ...members.filter((member) => member.id !== ownerId && value.sharedWith.includes(member.id)),
    ];
    return (
      <Sheet
        visible={visible}
        onClose={onClose}
        title={title ?? t('common.visibility.sheetTitle')}
        scroll
        footer={<Button title={t('common.close')} variant="secondary" onPress={onClose} fullWidth />}>
        <View style={[styles.summary, { backgroundColor: meta.soft, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md }]}>
          <Icon name={meta.icon} size={26} color={meta.color} />
          <View style={styles.flex}>
            <Text variant="headline" style={{ color: meta.color }}>
              {meta.label}
            </Text>
            <Text variant="subhead" tone="secondary">
              {value.visibility === 'private' ? t('common.visibility.privateOfOtherHint') : meta.hint}
            </Text>
            {value.visibility !== 'private' && resolvedOwnerName ? (
              <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
                {t('common.visibility.sharedBy', { name: resolvedOwnerName })}
              </Text>
            ) : null}
          </View>
        </View>
        {value.visibility === 'custom' && audience.length > 0 ? (
          <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
            <Text variant="footnote" weight="semibold" tone="secondary">
              {t('common.visibility.sharedWithTitle')}
            </Text>
            {audience.map((member) => (
              <View key={member.id} style={[styles.person, { gap: spacing.md }]}>
                <Avatar name={member.name} color={member.color} avatar={member.avatar} size={32} />
                <Text variant="body" style={styles.flex} numberOfLines={1}>
                  {member.name}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        <View style={[styles.notice, { marginTop: spacing.lg, gap: spacing.sm }]}>
          <Icon name="information-circle-outline" size={18} tone="secondary" />
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {resolvedOwnerName
              ? t('common.visibility.onlyOwnerCanChange', { name: resolvedOwnerName })
              : t('common.visibility.onlyOwnerCanChangeGeneric')}
          </Text>
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title ?? t('common.visibility.sheetTitle')}
      scroll
      padded={false}
      footer={<Button title={t('common.save')} onPress={save} fullWidth />}>
      <View accessibilityRole="radiogroup">
        {options.map((option) => {
          const meta = visibilityMeta(theme, option);
          return (
            <SelectRow
              key={option}
              kind="radio"
              title={meta.label}
              subtitle={meta.hint}
              left={iconBubble(option)}
              selected={draft.visibility === option}
              onPress={() => choose(option)}
            />
          );
        })}
      </View>
      {draft.visibility === 'custom' ? (
        <View
          style={{
            marginTop: spacing.sm,
            marginHorizontal: spacing.lg,
            borderRadius: radius.lg,
            backgroundColor: colors.background,
            paddingVertical: spacing.sm,
          }}>
          <Text
            variant="footnote"
            weight="semibold"
            tone="secondary"
            style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
            {t('common.visibility.choosePeople')}
          </Text>
          {others.map((member) => (
            <SelectRow
              key={member.id}
              kind="checkbox"
              title={member.name}
              left={<Avatar name={member.name} color={member.color} avatar={member.avatar} size={32} />}
              selected={draft.sharedWith.includes(member.id)}
              onPress={() => togglePerson(member.id)}
            />
          ))}
          {selectedIds.length === 0 ? (
            <View style={[styles.notice, { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm }]}>
              <Icon name="alert-circle-outline" size={18} tone="warning" />
              <Text variant="footnote" tone="warning" style={styles.flex}>
                {t('common.visibility.customEmptyHint')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bubble: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  summary: { flexDirection: 'row', alignItems: 'flex-start' },
  person: { flexDirection: 'row', alignItems: 'center' },
  notice: { flexDirection: 'row', alignItems: 'flex-start' },
});
