import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { t } from '@/i18n';
import type { Resumed } from '@/services/luggage';
import { Button, Sheet, Text, TextField, useTheme } from '@/ui';

import { LuggageInfo } from './LuggageInfo';

/** Ce qu'il manque : rien, on patiente (`opening`) ; l'iPhone n'a pas laissé lire le presse-papiers (`refused`) ; sinon la réponse du service. */
export type ResumeNeed = 'opening' | 'refused' | Exclude<Resumed['status'], 'done'>;

export interface ResumeSheetProps {
  need: ResumeNeed | null;
  onClose: () => void;
  onRetry: () => void;
  onPaste: (text: string) => void;
  onCode: (code: string) => void;
}

/** « Reprendre mes voyages » : seulement quand un toucher n'a pas suffi (voir `useResumeTrips`). */
export function ResumeSheet({ need, onClose, ...actions }: ResumeSheetProps) {
  // Pendant que la feuille se referme, elle garde ce qu'elle montrait.
  const [shown, setShown] = useState<ResumeNeed>('opening');
  if (need && need !== shown) setShown(need);
  return (
    <Sheet visible={need !== null} onClose={onClose} title={t('home.resume.title')} scroll testID="resume-sheet">
      <Step need={shown} {...actions} />
    </Sheet>
  );
}

function Step({ need, onRetry, onPaste, onCode }: Omit<ResumeSheetProps, 'need' | 'onClose'> & { need: ResumeNeed }) {
  const { colors, spacing } = useTheme();
  const [code, setCode] = useState('');
  if (need === 'opening') {
    return (
      <View style={{ gap: spacing.md, paddingVertical: spacing.xl, alignItems: 'center' }}>
        <ActivityIndicator color={colors.primary} />
        <Text>{t('home.resume.opening')}</Text>
      </View>
    );
  }
  const typing = need === 'needs-code' || need === 'wrong-code';
  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      {typing ? (
        <>
          <TextField
            label={t('home.resume.code')}
            value={code}
            onChangeText={setCode}
            placeholder="ABCD-2345"
            error={need === 'wrong-code' ? t('home.resume.wrong') : undefined}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            onSubmitEditing={() => onCode(code)}
            testID="resume-code"
          />
          <Button title={t('home.resume.title')} onPress={() => onCode(code)} disabled={code.trim() === ''} fullWidth testID="resume-open" />
        </>
      ) : need === 'refused' ? (
        <TextField
          label={t('home.resume.paste')}
          onChangeText={onPaste}
          multiline
          numberOfLines={3}
          autoCorrect={false}
          testID="resume-paste"
        />
      ) : (
        <>
          <Text>{t(need === 'no-room' ? 'home.resume.noRoom' : 'home.resume.nothing')}</Text>
          <Button title={t('home.resume.retry')} icon="refresh" onPress={onRetry} fullWidth testID="resume-retry" />
        </>
      )}
      <LuggageInfo />
    </View>
  );
}
