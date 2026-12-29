import { StyleSheet, View } from 'react-native';

import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Button, Icon, SelectRow, Text, tonePalette, useTheme } from '@/ui';

import { consentLabel } from './montageText';

export interface MontageConsentCardProps {
  /** Auteurs dont il faut l'accord (jamais vide quand la carte est affichée). */
  authors: readonly User[];
  confirmed: boolean;
  onToggle: () => void;
  /** Retire de la sélection les médias qui demandent un accord. */
  onRemove: () => void;
  disabled?: boolean;
}

/**
 * Carte « Accord nécessaire » : la sélection contient des photos ou vidéos d'autres participants.
 * Tant que la case n'est pas cochée, le montage ne s'enregistre pas (le service le revérifie).
 */
export function MontageConsentCard({ authors, confirmed, onToggle, onRemove, disabled }: MontageConsentCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const palette = tonePalette(theme, 'warning');

  return (
    <View
      testID="montage-consent"
      style={{ backgroundColor: palette.soft, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name="hand-left-outline" size={20} color={palette.fg} />
        <Text variant="headline" style={[styles.flex, { color: palette.fg }]}>
          {t('montage.consent.title')}
        </Text>
      </View>

      <View style={[styles.authors, { gap: spacing.sm }]}>
        {authors.map((author) => (
          <View key={author.id} style={[styles.row, { gap: spacing.xs + 2 }]}>
            <Avatar name={author.name} color={author.color} avatar={author.avatar} size={24} />
            <Text variant="subhead" weight="medium">
              {author.name}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="footnote" tone="secondary">
        {t('montage.consent.explain')}
      </Text>

      <View style={[styles.check, { backgroundColor: colors.surface, borderRadius: radius.md }]}>
        <SelectRow
          kind="checkbox"
          title={consentLabel(authors.map((author) => author.name))}
          selected={confirmed}
          onPress={onToggle}
          disabled={disabled}
          style={{ paddingHorizontal: spacing.md }}
          testID="montage-consent-check"
        />
      </View>

      <Button
        title={t('montage.consent.remove')}
        onPress={onRemove}
        variant="ghost"
        size="sm"
        icon="remove-circle-outline"
        disabled={disabled}
        style={styles.remove}
        testID="montage-consent-remove"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  authors: { flexDirection: 'row', flexWrap: 'wrap' },
  check: { overflow: 'hidden' },
  remove: { alignSelf: 'flex-start' },
});
