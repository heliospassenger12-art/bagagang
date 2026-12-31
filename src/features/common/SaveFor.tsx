import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { GROUP, PRIVATE, type ShareSettings } from '@/domain/permissions';
import type { ID, Trip } from '@/domain/types';
import { t } from '@/i18n';
import { useParty } from '@/services/companions';
import { ActionSheet, Button, Text, useTheme, type ButtonSize, type IconName } from '@/ui';

/** On part à plusieurs : le gang est déjà là, ou attendu. */
export function useTogether(trip: Trip, userId: ID): boolean {
  const { adults } = useParty(trip, userId);
  return adults > 1 || trip.memberIds.length > 1;
}

export interface SaveForProps {
  /** « Ajouter au programme » : le bouton, ou le début de la question quand on part à plusieurs. */
  title: string;
  /** La question se pose. Non : personne avec qui partager, ou partage déjà réglé dans le formulaire. */
  ask: boolean;
  /** Une précision sous la question (« Vos billets restent privés. »). */
  note?: string | null;
  icon?: IconName;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  /** Le partage choisi ; rien quand la question ne se posait pas. */
  onSave: (share?: ShareSettings) => void;
  /** Le bouton seul ; `<testID>-me` et `<testID>-gang` pour les deux réponses. */
  testID: string;
}

/**
 * Le bouton qui enregistre. À plusieurs, il devient la question « Juste moi » ou « Tout le gang », d'un seul toucher : rien n'est partagé
 * sans qu'on l'ait dit, et personne ne croit avoir prévenu les autres. Les deux réponses ont le même poids : on ne pousse pas à partager.
 */
export function SaveFor({ title, ask, note, icon, size = 'lg', loading = false, disabled, onSave, testID }: SaveForProps) {
  const { spacing } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const [picked, setPicked] = useState<'me' | 'gang' | null>(null);
  if (!ask) return <Button title={title} icon={icon} size={size} onPress={() => onSave()} loading={loading} disabled={disabled} fullWidth testID={testID} />;

  // Petit téléphone ou grands caractères : l'un sous l'autre, jamais un mot coupé.
  const stacked = width < 350 || fontScale > 1.1;
  const answer = (who: 'me' | 'gang', share: ShareSettings) => {
    const label = t(`common.forWhom.${who}`);
    return (
      <Button
        title={label}
        icon={who === 'me' ? 'lock-closed' : 'people'}
        variant={who === 'me' ? 'private' : 'primary'}
        size={size}
        onPress={() => {
          setPicked(who);
          onSave(share);
        }}
        loading={loading && picked === who}
        disabled={Boolean(disabled) || (loading && picked !== who)}
        fullWidth={stacked}
        accessibilityLabel={`${title} : ${label}`}
        style={stacked ? undefined : styles.half}
        testID={`${testID}-${who}`}
      />
    );
  };
  return (
    <View style={{ gap: spacing.sm }} testID={`${testID}-ask`}>
      <Text variant="subhead" weight="medium" tone="secondary" align="center">
        {t('common.forWhom.question', { title })}
      </Text>
      {note ? (
        <Text variant="footnote" tone="secondary" align="center" testID={`${testID}-note`}>
          {note}
        </Text>
      ) : null}
      <View style={[stacked ? null : styles.row, { gap: spacing.sm }]}>
        {answer('me', PRIVATE)}
        {answer('gang', GROUP)}
      </View>
    </View>
  );
}

/** La même question, dans une petite feuille : pour un ajout d'un seul toucher, là où deux boutons ne tiennent pas. */
export function ForWhomSheet({ visible, title, onClose, onAnswer }: { visible: boolean; title: string; onClose: () => void; onAnswer: (share: ShareSettings) => void }) {
  return (
    <ActionSheet
      visible={visible}
      onClose={onClose}
      title={t('common.forWhom.question', { title })}
      actions={[
        { key: 'me', label: t('common.forWhom.me'), icon: 'lock-closed', onPress: () => onAnswer(PRIVATE) },
        { key: 'gang', label: t('common.forWhom.gang'), icon: 'people', onPress: () => onAnswer(GROUP) },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  half: { flex: 1, paddingHorizontal: 8 },
});
