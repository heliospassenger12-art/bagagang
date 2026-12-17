import { useRef } from 'react';
import { Platform, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { ListRow } from './ListRow';
import { Sheet } from './Sheet';
import { SoonBadge } from './SoonBadge';
import { useTheme } from './ThemeProvider';

export interface ActionSheetAction {
  /** Identifiant unique de la ligne. */
  key: string;
  label: string;
  icon?: IconName;
  onPress: () => void;
  /** Action dangereuse (suppression) : affichée en rouge. */
  destructive?: boolean;
  disabled?: boolean;
  /** Fonction pas encore disponible : pastille « Bientôt » et ligne inactive. */
  soon?: boolean;
}

export interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  actions: readonly ActionSheetAction[];
}

/**
 * Menu d'actions qui monte du bas de l'écran. Toucher une action ferme
 * d'abord le menu, puis lance l'action : elle peut donc ouvrir sans risque
 * une autre feuille ou une alerte de confirmation.
 */
export function ActionSheet({ visible, onClose, title, actions }: ActionSheetProps) {
  const theme = useTheme();
  const { spacing } = theme;
  // Action choisie, exécutée une fois le menu complètement fermé.
  const pending = useRef<(() => void) | null>(null);

  const choose = (action: ActionSheetAction) => {
    // Navigateur : l'action part TOUT DE SUITE, pendant le toucher. Sinon le
    // navigateur (Safari surtout) refuse d'ouvrir la fenêtre de choix de
    // fichiers ou l'appareil photo, et le bouton semble ne rien faire.
    if (Platform.OS === 'web') {
      onClose();
      action.onPress();
      return;
    }
    pending.current = action.onPress;
    onClose();
  };
  const runPending = () => {
    const run = pending.current;
    pending.current = null;
    run?.();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title} scroll padded={false} onClosed={runPending}>
      <View style={{ paddingBottom: spacing.sm }}>
        {actions.map((action) => {
          const inactive = !!action.disabled || !!action.soon;
          return (
            <ListRow
              key={action.key}
              title={action.label}
              destructive={action.destructive}
              disabled={inactive}
              onPress={() => choose(action)}
              left={
                action.icon ? (
                  <Icon name={action.icon} size={22} tone={action.destructive ? 'danger' : 'secondary'} />
                ) : undefined
              }
              right={action.soon ? <SoonBadge /> : undefined}
            />
          );
        })}
      </View>
    </Sheet>
  );
}
