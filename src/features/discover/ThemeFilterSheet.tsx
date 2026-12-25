import { StyleSheet, View } from 'react-native';

import { THEME_GROUPS } from '@/domain/themeGroups';
import { t } from '@/i18n';
import { CategoryTile, Sheet, Text, useTheme, type CategoryTileOption } from '@/ui';

export interface ThemeFilterSheetProps<T extends string> {
  visible: boolean;
  onClose: () => void;
  /** Tous les choix, dans l'ordre : « Tous », « Goûts du groupe », « Avec… », puis les thèmes. */
  options: readonly CategoryTileOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** « Que voulez-vous voir ? » : les thèmes d'« Idées », rangés par catégories. Un choix referme la feuille. */
export function ThemeFilterSheet<T extends string>({ visible, onClose, options, value, onChange }: ThemeFilterSheetProps<T>) {
  const { spacing } = useTheme();
  const themed = new Set<string>(THEME_GROUPS.flatMap((group) => group.themes));
  const sections = [
    { key: 'first', title: null, options: options.filter((option) => !themed.has(option.value)) },
    ...THEME_GROUPS.map((group) => ({
      key: group.key as string,
      title: t(`discover.themeGroups.${group.key}`),
      options: options.filter((option) => (group.themes as readonly string[]).includes(option.value)),
    })),
  ].filter((section) => section.options.length > 0);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('discover.screen.themesFilter')} scroll testID="discover-themes-sheet">
      <View style={{ gap: spacing.lg }}>
        {sections.map((section) => (
          <View key={section.key} style={{ gap: spacing.sm }}>
            {section.title ? (
              <Text variant="subhead" weight="semibold" tone="secondary" accessibilityRole="header">
                {section.title}
              </Text>
            ) : null}
            <View style={[styles.wrap, { gap: spacing.sm }]}>
              {section.options.map((option) => (
                <CategoryTile
                  key={option.value}
                  {...option}
                  selected={option.value === value}
                  onPress={() => {
                    if (option.value !== value) onChange(option.value);
                    onClose();
                  }}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
