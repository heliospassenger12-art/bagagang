import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

export interface SelectionBarProps {
  /** Nombre de médias sélectionnés : à zéro, tout est grisé. */
  count: number;
  /** Faux si aucun des médias choisis ne peut être supprimé par l'identité affichée. */
  canDelete: boolean;
  /** Faux dès qu'un des médias choisis est d'un autre : lui seul peut le déplacer, l'action n'est pas proposée. */
  canMove: boolean;
  /** Enregistrement dans Photos en cours. */
  saving: boolean;
  onShare: () => void;
  /** Créer un montage vidéo avec les médias choisis. */
  onMontage: () => void;
  onMove: () => void;
  onCopy: () => void;
  onSave: () => void;
  onDelete: () => void;
}

interface BarAction {
  key: string;
  icon: IconName;
  label: string;
  a11y?: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  busy?: boolean;
}

/** Barre d'actions du bas, affichée pendant la sélection de plusieurs médias. */
export function SelectionBar({ count, canDelete, canMove, saving, onShare, onMontage, onMove, onCopy, onSave, onDelete }: SelectionBarProps) {
  const { colors } = useTheme();
  const none = count === 0;

  const actions: BarAction[] = [
    { key: 'share', icon: 'share-outline', label: t('albums.selection.share'), onPress: onShare },
    {
      key: 'montage',
      icon: 'film-outline',
      label: t('albums.selection.montage'),
      a11y: t('albums.selection.montageA11y'),
      onPress: onMontage,
    },
    ...(canMove ? [{ key: 'move', icon: 'arrow-redo-outline', label: t('albums.selection.move'), onPress: onMove } as const] : []),
    { key: 'copy', icon: 'copy-outline', label: t('albums.selection.copy'), onPress: onCopy },
    {
      key: 'save',
      icon: 'download-outline',
      label: t('albums.selection.save'),
      a11y: t('albums.selection.saveA11y'),
      onPress: onSave,
      busy: saving,
    },
    {
      key: 'delete',
      icon: 'trash-outline',
      label: t('albums.selection.delete'),
      onPress: onDelete,
      disabled: !canDelete,
      danger: true,
    },
  ];

  return (
    <View accessibilityRole="toolbar" accessibilityLabel={t('albums.selection.barLabel')} style={styles.bar}>
      {actions.map((action) => {
        const disabled = none || !!action.disabled || !!action.busy;
        const color = action.danger ? colors.danger : colors.primary;
        return (
          <PressableScale
            key={action.key}
            onPress={action.onPress}
            disabled={disabled}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel={action.a11y ?? action.label}
            testID={`album-selection-${action.key}`}
            style={styles.action}>
            {action.busy ? <ActivityIndicator size="small" color={color} /> : <Icon name={action.icon} size={22} color={color} />}
            <Text
              variant="caption"
              weight="medium"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{ color }}>
              {action.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'stretch' },
  // Six actions sur un iPhone : chaque bouton part de la largeur de son libellé (« Enregistrer » est plus long
  // que « Copier »), puis la place restante est partagée. Aucun libellé n'est coupé sur 375-390 pt.
  action: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    minWidth: 44,
    minHeight: 48,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
});
