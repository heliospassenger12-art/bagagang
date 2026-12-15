import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';

import { Icon } from './Icon';
import { IconButton, type IconButtonSize } from './IconButton';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface InfoButtonProps {
  /** Titre de la feuille d'explication. */
  title: string;
  /** Paragraphes d'explication (un par élément). */
  lines: readonly string[];
  size?: IconButtonSize;
  /** Texte à côté du « i » : le bouton devient un petit lien (« Privé ou partagé ? »). */
  label?: string;
  testID?: string;
}

/**
 * Petit « i » qui range une explication dans une feuille : l'écran reste court,
 * l'explication reste à un toucher pour qui la veut.
 */
export function InfoButton({ title, lines, size = 'sm', label, testID }: InfoButtonProps) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      {label ? (
        <PressableScale
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('common.moreInfo', { title })}
          style={[styles.link, { gap: spacing.xs, paddingVertical: spacing.sm }]}
          testID={testID}>
          <Icon name="information-circle-outline" size={18} tone="secondary" />
          <Text variant="footnote" tone="secondary" weight="medium">
            {label}
          </Text>
        </PressableScale>
      ) : (
        <IconButton
          icon="information-circle-outline"
          tone="secondary"
          size={size}
          onPress={() => setOpen(true)}
          accessibilityLabel={t('common.moreInfo', { title })}
          testID={testID}
        />
      )}
      <Sheet visible={open} onClose={() => setOpen(false)} title={title} testID={testID ? `${testID}-sheet` : undefined}>
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          {lines.map((line) => (
            <Text key={line} variant="callout">
              {line}
            </Text>
          ))}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', minHeight: 44 },
});
