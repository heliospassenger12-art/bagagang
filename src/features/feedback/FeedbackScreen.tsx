import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/features/common/errorMessage';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { t } from '@/i18n';
import { FEEDBACK_MAX_LENGTH, isFeedbackAvailable, sendFeedback, type FeedbackMood } from '@/services/feedback';
import { haptics } from '@/services/haptics';
import { Button, Chip, EmptyState, Screen, ScreenHeader, Text, TextField, useTheme, useToast, type IconName } from '@/ui';

const MOODS: { value: FeedbackMood; icon: IconName }[] = [
  { value: 'good', icon: 'happy-outline' },
  { value: 'ok', icon: 'remove-circle-outline' },
  { value: 'bad', icon: 'sad-outline' },
];

/** « Donner mon avis » : une humeur, un message, envoyés anonymement. */
export function FeedbackScreen() {
  const { spacing } = useTheme();
  const toast = useToast();
  const [mood, setMood] = useState<FeedbackMood | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | undefined>();
  const { saving: busy, setSaving: setBusy } = useUnsavedGuard([message]);
  // Sujet facultatif passé par l'écran d'origine (ex. « Aéroport CDG, infos du 15 décembre ») : joint au message.
  const params = useLocalSearchParams<{ about?: string }>();
  const about = typeof params.about === 'string' ? params.about.trim().slice(0, 80) : '';
  const header = <ScreenHeader title={t('feedback.title')} back />;

  if (!isFeedbackAvailable()) {
    return (
      <Screen header={header} testID="feedback">
        <EmptyState icon="chatbubble-ellipses-outline" title={t('account.soonTitle')} message={t('account.soonMessage')} />
      </Screen>
    );
  }

  const send = async () => {
    if (busy) return;
    if (!message.trim()) {
      setError(t('feedback.empty'));
      return;
    }
    setBusy(true);
    try {
      const result = await sendFeedback({ mood, message: about ? `[${about}] ${message.trim()}` : message });
      haptics.success();
      toast.show(t(result === 'sent' ? 'feedback.sent' : 'feedback.queued'), { tone: 'success' });
      router.back();
    } catch (failure) {
      toast.show(errorMessage(failure), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll keyboardAvoiding header={header} testID="feedback">
      <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
        <Text variant="headline" accessibilityRole="header">
          {about ? t('feedback.reportTitle') : t('feedback.question')}
        </Text>
        {about ? (
          <Text variant="footnote" tone="secondary" testID="feedback-about">
            {t('feedback.about', { about })}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {MOODS.map((item) => (
            <Chip
              key={item.value}
              label={t(`feedback.moods.${item.value}`)}
              icon={item.icon}
              selected={mood === item.value}
              onPress={() => setMood(mood === item.value ? null : item.value)}
              testID={`feedback-mood-${item.value}`}
            />
          ))}
        </View>
        <TextField
          label={t('feedback.messageLabel')}
          value={message}
          onChangeText={(text) => {
            setMessage(text);
            setError(undefined);
          }}
          placeholder={t('feedback.messagePlaceholder')}
          error={error}
          helper={t('feedback.anonymous')}
          multiline
          maxLength={FEEDBACK_MAX_LENGTH}
          testID="feedback-message"
        />
        <Button title={t('feedback.send')} icon="send" onPress={() => void send()} loading={busy} fullWidth testID="feedback-send" />
      </View>
    </Screen>
  );
}
