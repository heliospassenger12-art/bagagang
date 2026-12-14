import { useState } from 'react';
import { View } from 'react-native';

import { RECIPIENT_NAME_LENGTH } from '@/domain/postcardDelivery';
import type { ID, Postcard } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { Notice } from '@/features/share/Notice';
import { t } from '@/i18n';
import { recordPostcardSend } from '@/services/postcards';
import { Button, SegmentedControl, Sheet, Text, TextField, useTheme } from '@/ui';

/** Moyens que l'on peut noter soi-même (l'enregistrement dans Photos se note tout seul). */
export type LoggedChannel = 'message' | 'share' | 'print';

export interface LogSendDraft {
  /** Prénom proposé (modifiable). */
  name: string;
  channel: LoggedChannel;
  /** Vrai juste après la feuille de partage : on explique que le téléphone ne dit pas si c'est parti. */
  afterShare: boolean;
}

export interface LogSendSheetProps {
  /** Envoi à noter (`null` : feuille fermée). */
  draft: LogSendDraft | null;
  onClose: () => void;
  /** Appelé une fois la feuille réellement disparue. */
  onClosed?: () => void;
  /** L'envoi a été noté : la fiche referme la feuille et le dit. */
  onLogged: () => void;
  postcard: Postcard;
  /** Identité affichée : le service revérifie que c'est bien l'auteur de la carte. */
  actorId: ID;
}

/**
 * Noter soi-même un envoi dans l'historique : après la feuille de partage (le téléphone ne dit pas
 * si la carte est partie), ou pour une carte donnée en main propre. On ne note qu'un prénom et un
 * moyen : le service retire tout ce qui ressemble à un numéro de téléphone.
 */
export function LogSendSheet({ draft, onClose, onClosed, onLogged, postcard, actorId }: LogSendSheetProps) {
  const { spacing } = useTheme();
  // On garde le dernier brouillon affiché pendant que la feuille se referme.
  const [shown, setShown] = useState<LogSendDraft | null>(draft);
  const [name, setName] = useState(draft?.name ?? '');
  const [channel, setChannel] = useState<LoggedChannel>(draft?.channel ?? 'message');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (draft && draft !== shown) {
    setShown(draft);
    setName(draft.name);
    setChannel(draft.channel);
    setError(null);
  }

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await recordPostcardSend(postcard.id, { recipientName: name, channel }, actorId);
      onLogged();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={!!draft}
      onClose={onClose}
      onClosed={onClosed}
      title={t('postcards.history.log')}
      scroll
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button title={t('postcards.history.logSave')} icon="checkmark" onPress={() => void save()} loading={saving} fullWidth testID="postcard-log-save" />
          <Button title={t('postcards.history.logSkip')} variant="ghost" onPress={onClose} fullWidth testID="postcard-log-skip" />
        </View>
      }
      testID="postcard-log-sheet">
      <View style={{ gap: spacing.md }}>
        <Text variant="footnote" tone="secondary">
          {t(shown?.afterShare ? 'postcards.history.logShareIntro' : 'postcards.history.logIntro')}
        </Text>
        <TextField
          label={t('postcards.history.logName')}
          value={name}
          onChangeText={setName}
          placeholder={t('postcards.history.logNamePlaceholder')}
          helper={t('postcards.history.logNameHelper')}
          autoCapitalize="words"
          maxLength={RECIPIENT_NAME_LENGTH}
          testID="postcard-log-name"
        />
        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="semibold">
            {t('postcards.history.logChannel')}
          </Text>
          <SegmentedControl
            options={[
              { value: 'message', label: t('postcards.history.logMessage') },
              { value: 'share', label: t('postcards.history.logShare') },
              { value: 'print', label: t('postcards.history.logPrint') },
            ]}
            value={channel}
            onChange={setChannel}
            accessibilityLabel={t('postcards.history.logChannel')}
            testID="postcard-log-channel"
          />
        </View>
        {error ? <Notice icon="alert-circle-outline" tone="danger" lines={[error]} testID="postcard-log-error" /> : null}
      </View>
    </Sheet>
  );
}
