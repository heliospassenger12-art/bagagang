import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { todayISO } from '@/domain/dates';
import { formatInviteCode } from '@/domain/sync';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { prepareLuggage, tripsOnlyHere, type PackedLuggage } from '@/services/luggage';
import { keepCopy } from '@/services/tripsCopy';
import { Button, Sheet, Text, useTheme, useToast } from '@/ui';

import { LuggageInfo } from './LuggageInfo';

/** Le site seul sait ranger et rouvrir une copie ; rien à garder quand tout est déjà en ligne. */
export const canKeepCopy = (): boolean => Platform.OS === 'web' && tripsOnlyHere().length > 0;

/** « Garder une copie » : le code d'abord (sans lui, le fichier ne s'ouvre pas), puis le fichier. */
export function KeepCopySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={t('home.copy.title')} scroll testID="copy-sheet">
      {visible ? <Steps onDone={onClose} /> : null}
    </Sheet>
  );
}

function Steps({ onDone }: { onDone: () => void }) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const [packed, setPacked] = useState<PackedLuggage | null>(null);

  // Prêt avant le toucher : après une attente, Safari refuse d'ouvrir la feuille de partage.
  useEffect(() => {
    let gone = false;
    prepareLuggage(t('home.copy.note'))
      .then((found) => gone || setPacked(found))
      .catch((error: unknown) => console.warn('[copy] copie impossible à préparer', error));
    return () => {
      gone = true;
    };
  }, []);

  const save = async () => {
    if (!packed || !(await keepCopy(packed.text, todayISO()))) return;
    haptics.success();
    toast.show(t('home.copy.done'), { tone: 'success' });
    onDone();
  };

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
      <Text>{t('home.copy.code')}</Text>
      <View style={{ backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', minHeight: 64, justifyContent: 'center' }}>
        <Text variant="title2" selectable testID="copy-code">
          {packed ? formatInviteCode(packed.code) : '…'}
        </Text>
      </View>
      <Text tone="secondary">{t('home.copy.file')}</Text>
      <Button title={t('home.copy.save')} icon="download-outline" onPress={() => void save()} loading={!packed} fullWidth testID="copy-save" />
      <LuggageInfo copy />
    </View>
  );
}
