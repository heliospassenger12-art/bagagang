import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ShareSettings } from '@/domain/permissions';
import type { ID, User } from '@/domain/types';
import { Button, Card, Text, useTheme, VisibilityBadge, VisibilityPicker } from '@/ui';

export interface ShareCardProps {
  /** Titre de la section (« Qui peut voir cet événement ? »). */
  title: string;
  value: ShareSettings;
  onChange: (next: ShareSettings) => void;
  members: User[];
  ownerId: ID;
  /** Phrase d'explication pour chaque réglage. */
  hints: { private: string; group: string; custom: string };
  changeLabel: string;
  /** La feuille de réglage s'ouvre avec la carte. */
  opened?: boolean;
  /** Préfixe des testID (`<prefix>-share`, `<prefix>-badge-private`…). */
  testID: string;
}

/**
 * Bloc « Qui peut voir ? » des formulaires de création : le badge privé /
 * partagé toujours visible, une phrase qui dit ce que cela implique, et le
 * bouton qui ouvre la feuille de réglage. Rien n'est enregistré ici : le
 * formulaire envoie le réglage au service au moment de créer.
 */
export function ShareCard({ title, value, onChange, members, ownerId, hints, changeLabel, opened = false, testID }: ShareCardProps) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(opened);
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="headline">{title}</Text>
      <Card elevated={false} padding="md">
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.flex, { gap: spacing.sm }]}>
            <VisibilityBadge
              visibility={value.visibility}
              sharedWithCount={value.sharedWith.length}
              long
              style={styles.badge}
              testID={`${testID}-badge-${value.visibility}`}
            />
            <Text variant="footnote" tone="secondary">
              {hints[value.visibility]}
            </Text>
          </View>
          <Button title={changeLabel} variant="tonal" size="sm" onPress={() => setOpen(true)} testID={`${testID}-share`} />
        </View>
      </Card>
      {/* Toujours présente : on pilote `visible` (c'est ce qui permet l'animation de fermeture). */}
      <VisibilityPicker
        visible={open}
        onClose={() => setOpen(false)}
        value={value}
        onChange={onChange}
        members={members}
        ownerId={ownerId}
        canEdit
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  badge: { alignSelf: 'flex-start' },
});
