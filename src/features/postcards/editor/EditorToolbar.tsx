import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, Text, a11yState, useTheme, type IconName } from '@/ui';

import type { EditorTool } from './usePostcardEditor';

export interface EditorToolbarProps {
  tools: readonly EditorTool[];
  value: EditorTool;
  onChange: (tool: EditorTool) => void;
}

const TOOL_ICONS: Record<EditorTool, IconName> = {
  templates: 'sparkles-outline',
  photos: 'images-outline',
  frame: 'square-outline',
  filters: 'color-filter-outline',
  text: 'text',
  stickers: 'happy-outline',
  background: 'color-fill-outline',
  message: 'chatbox-ellipses-outline',
  signature: 'pencil',
  stamp: 'ribbon-outline',
  postmark: 'radio-button-on-outline',
  recipient: 'home-outline',
  paper: 'document-outline',
};

/** Barre d'outils du bas de l'éditeur : une icône et son nom par outil, à faire défiler. */
export function EditorToolbar({ tools, value, onChange }: EditorToolbarProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={[styles.bar, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: spacing.sm, gap: 2, flexGrow: 1, justifyContent: 'space-between' }}
        testID="postcard-toolbar">
        {tools.map((tool) => {
          const selected = tool === value;
          return (
            <Pressable
              key={tool}
              onPress={() => onChange(tool)}
              style={[styles.tool, { borderRadius: radius.md, backgroundColor: selected ? colors.primarySoft : 'transparent' }]}
              accessibilityRole="tab"
              accessibilityLabel={t(`postcards.editor.tools.${tool}`)}
              {...a11yState({ selected })}
              testID={`postcard-tool-${tool}`}>
              <Icon name={TOOL_ICONS[tool]} size={22} tone={selected ? 'primary' : 'secondary'} />
              <Text variant="caption" tone={selected ? 'primary' : 'secondary'} weight={selected ? 'semibold' : undefined} numberOfLines={1}>
                {t(`postcards.editor.tools.${tool}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 4 },
  tool: { minWidth: 62, height: 52, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
