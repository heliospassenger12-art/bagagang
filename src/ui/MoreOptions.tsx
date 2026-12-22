import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';

import { a11yState } from './a11y';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface MoreOptionsProps {
  children: ReactNode;
  /** Ouvert d'entrée (ex. : modification d'un élément qui a déjà des options remplies). */
  defaultOpen?: boolean;
  /** Ce que contient le bloc, en quelques mots (« Fin, notes, rappels… ») : affiché sous le titre quand il est fermé. */
  summary?: string;
  /** Version pilotée par l'écran (ex. : ouvrir le bloc quand un champ rangé dedans a une erreur). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Titre du bloc ; « Plus d'options » par défaut. */
  title?: string;
  /** Icône du bloc ; des réglages par défaut. */
  icon?: IconName;
  testID?: string;
}

/**
 * Bloc « Plus d'options » d'un formulaire : les champs facultatifs restent rangés,
 * le formulaire affiché ne garde que l'essentiel. Un toucher les déplie.
 */
export function MoreOptions({ children, defaultOpen = false, open: openProp, onOpenChange, summary, title, icon = 'options-outline', testID }: MoreOptionsProps) {
  const { colors, spacing, radius } = useTheme();
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const toggle = () => {
    setOpenState(!open);
    onOpenChange?.(!open);
  };
  const label = title ?? t('common.moreOptions');
  return (
    <View style={{ gap: spacing.xl }}>
      <PressableScale
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={summary && !open ? `${label}. ${summary}` : label}
        {...a11yState({ expanded: open })}
        style={[
          styles.row,
          { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
        ]}
        testID={testID}>
        <Icon name={icon} size={20} tone="secondary" />
        <View style={styles.text}>
          <Text variant="callout" weight="semibold">
            {label}
          </Text>
          {summary && !open ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {summary}
            </Text>
          ) : null}
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} tone="secondary" />
      </PressableScale>
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  text: { flex: 1, gap: 2 },
});
