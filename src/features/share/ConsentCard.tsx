import { StyleSheet, View } from 'react-native';

import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Button, Icon, SelectRow, Text, tonePalette, useTheme } from '@/ui';

import type { ConsentGroup } from './shareSelection';
import { consentAuthorLine, consentConfirmLabel, consentRemoveLabel } from './shareText';

export interface ConsentCardProps {
  /** Auteurs dont il faut l'accord (jamais vide quand la carte est affichée). */
  groups: readonly ConsentGroup[];
  usersById: Record<ID, User>;
  /** Prénoms déjà assemblés : « Léa et Malik ». */
  names: string;
  confirmed: boolean;
  onToggle: () => void;
  /** Retire de la sélection tous les médias qui demandent un accord. */
  onRemove: () => void;
  disabled?: boolean;
}

/**
 * Carte « Accord nécessaire » : certains médias viennent d'autres participants.
 * Tant que la case n'est pas cochée, aucun bouton de partage n'est actif.
 */
export function ConsentCard({ groups, usersById, names, confirmed, onToggle, onRemove, disabled }: ConsentCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const palette = tonePalette(theme, 'warning');

  return (
    <View
      testID="share-consent"
      style={[styles.card, { backgroundColor: palette.soft, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md }]}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name="hand-left-outline" size={20} color={palette.fg} />
        <Text variant="headline" style={[styles.flex, { color: palette.fg }]}>
          {t('share.consent.title')}
        </Text>
      </View>

      <View style={{ gap: spacing.sm }}>
        {groups.map((group) => {
          const author = usersById[group.authorId];
          const name = author?.name ?? '?';
          return (
            <View key={group.authorId} style={[styles.row, { gap: spacing.sm }]}>
              <Avatar name={name} color={author?.color ?? colors.textTertiary} avatar={author?.avatar} size={24} />
              <Text variant="body" weight="medium" style={styles.flex}>
                {consentAuthorLine(group, name)}
              </Text>
            </View>
          );
        })}
        <Text variant="footnote" tone="secondary">
          {t('share.consent.explain')}
        </Text>
      </View>

      <View style={[styles.check, { backgroundColor: colors.surface, borderRadius: radius.md }]}>
        <SelectRow
          kind="checkbox"
          title={consentConfirmLabel(groups, names)}
          selected={confirmed}
          onPress={onToggle}
          disabled={disabled}
          style={{ paddingHorizontal: spacing.md }}
          testID="share-consent-check"
        />
      </View>

      <Button
        title={consentRemoveLabel(groups)}
        onPress={onRemove}
        variant="ghost"
        size="sm"
        icon="remove-circle-outline"
        disabled={disabled}
        style={styles.remove}
        testID="share-consent-remove"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {},
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  check: { overflow: 'hidden' },
  remove: { alignSelf: 'flex-start' },
});
