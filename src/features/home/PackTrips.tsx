import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { formatInviteCode } from '@/domain/sync';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { copyLuggage, prepareLuggage, type PackedLuggage } from '@/services/luggage';
import { Button, Text, useTheme, useToast } from '@/ui';

/**
 * « Emporter mes voyages ». La valise est prête AVANT le toucher (Safari ne copie que sur le moment). Le code ne sert que si l'iPhone ne
 * l'a pas recopié dans l'icône : montré, sans insister.
 */
export function PackTrips() {
  const { spacing } = useTheme();
  const toast = useToast();
  const [packed, setPacked] = useState<PackedLuggage | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let gone = false;
    prepareLuggage(t('home.luggage.note'))
      .then((found) => gone || setPacked(found))
      .catch((error: unknown) => console.warn('[luggage] valise impossible à préparer', error));
    return () => {
      gone = true;
    };
  }, []);

  const copy = async () => {
    if (!packed) return;
    const done = await copyLuggage(packed);
    setCopied(done);
    if (done) haptics.success();
    else toast.show(t('home.luggage.refused'), { tone: 'danger' });
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Button
        title={t('home.luggage.pack')}
        icon={copied ? 'checkmark' : 'briefcase-outline'}
        variant={copied ? 'tonal' : 'accent'}
        onPress={() => void copy()}
        loading={!packed}
        fullWidth
        testID="luggage-pack"
      />
      {copied && packed ? (
        <Text testID="luggage-packed">{t('home.luggage.packed', { code: formatInviteCode(packed.code) })}</Text>
      ) : null}
    </View>
  );
}
