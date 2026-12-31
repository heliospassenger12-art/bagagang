import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Visibility } from '@/domain/types';
import { t, tn } from '@/i18n';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { visibilityMeta } from './visibilityMeta';

export interface VisibilityBadgeProps {
  visibility: Visibility;
  /** Nombre de personnes choisies (partage « à certains ») : affiche « 2 personnes ». */
  sharedWithCount?: number;
  /** Icône seule, dans une pastille ronde (cartes denses, vignettes). */
  compact?: boolean;
  /** Libellé complet (« Partagé avec le groupe ») au lieu du libellé court (« Groupe »). */
  long?: boolean;
  /** Rend le badge tactile (ouvre en général la feuille de partage) et ajoute un petit chevron. */
  onPress?: () => void;
  /** Le badge ouvre un réglage modifiable (`true`, défaut) ou une simple consultation (`false`). */
  editable?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * LE repère privé / partagé de l'app, présent sur chaque carte et en-tête :
 * cadenas violet = privé, personnes vertes = tout le groupe,
 * personne « + » ambre = certaines personnes.
 */
export function VisibilityBadge({
  visibility,
  sharedWithCount,
  compact = false,
  long = false,
  onPress,
  editable = true,
  style,
  testID,
}: VisibilityBadgeProps) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const meta = visibilityMeta(theme, visibility);

  const hasCount = visibility === 'custom' && typeof sharedWithCount === 'number' && sharedWithCount > 0;
  const people = hasCount ? tn('common.visibility.peopleCount', sharedWithCount) : '';
  const visibleLabel = long ? meta.label : hasCount ? people : meta.shortLabel;
  // VoiceOver lit toujours la version complète, même pour le badge compact.
  const spokenLabel = hasCount ? `${meta.label}, ${people}` : meta.label;

  const badgeStyle: StyleProp<ViewStyle> = [
    styles.base,
    { backgroundColor: meta.soft, borderRadius: radius.pill },
    compact ? styles.compact : { paddingHorizontal: spacing.sm + 2, gap: spacing.xs + 1 },
    style,
  ];

  const content = (
    <>
      <Icon name={meta.icon} size={compact ? 15 : 14} color={meta.color} />
      {compact ? null : (
        <Text
          variant="footnote"
          weight="semibold"
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
          style={{ color: meta.color }}>
          {visibleLabel}
        </Text>
      )}
      {onPress && !compact ? <Icon name="chevron-down" size={12} color={meta.color} /> : null}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityRole={compact ? 'image' : 'text'} accessibilityLabel={spokenLabel} style={badgeStyle} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      // Le badge fait 28 pt de haut : la zone tactile est étendue à 44 pt.
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={spokenLabel}
      accessibilityHint={editable ? t('common.visibility.changeHint') : t('common.visibility.viewHint')}
      style={badgeStyle}
      testID={testID}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    minHeight: 28,
    paddingVertical: 3,
  },
  compact: { width: 28, height: 28, paddingVertical: 0 },
});
