import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MESSAGE_NOTE_LENGTH, RECIPIENT_NAME_LENGTH, cleanRecipientNumber, recipientFirstName } from '@/domain/postcardDelivery';
import type { ID, Postcard, Trip } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { Notice } from '@/features/share/Notice';
import { t } from '@/i18n';
import { pickContact, type ContactPhone } from '@/services/contacts';
import { serviceErrorCode } from '@/services/errors';
import { haptics } from '@/services/haptics';
import { canSendMessages, sendPostcardByMessage } from '@/services/postcardDelivery';
import { recordPostcardSend } from '@/services/postcards';
import { Button, Icon, SegmentedControl, SelectRow, Sheet, Text, TextField, useTheme } from '@/ui';

import { fileLabels } from './deliveryLabels';
import type { PostcardRenders } from './usePostcardRenders';
import { routeLabel } from '@/domain/roadTrip';

export interface SendMessageSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Appelé une fois la feuille réellement disparue (pour enchaîner sur une autre). */
  onClosed?: () => void;
  postcard: Postcard;
  trip: Trip;
  /** Identité affichée : le service revérifie que c'est bien l'auteur de la carte. */
  actorId: ID;
  /** Images finales de la carte (état, et fabrication de l'image « recto + verso »). */
  renders: PostcardRenders;
  /** « Partager autrement » : la fiche referme cette feuille puis ouvre le partage du téléphone. */
  onUseShare: (recipientName: string) => void;
}

/** Destinataire en cours de saisie. Le numéro ne quitte jamais cet écran : il n'est pas enregistré. */
interface Recipient {
  mode: 'none' | 'contact' | 'typed';
  /** Nom du contact choisi dans le répertoire. */
  contactName: string;
  /** Numéros du contact choisi. */
  phones: ContactPhone[];
  /** Numéro retenu (contact) ou saisi à la main. */
  phone: string;
  /** Prénom gardé dans l'historique. */
  name: string;
}

const NO_RECIPIENT: Recipient = { mode: 'none', contactName: '', phones: [], phone: '', name: '' };

type MessageImage = 'both' | 'front';

/** Ce qui s'est passé au dernier essai, affiché DANS la feuille (un toast serait caché derrière elle). */
type Result =
  | { kind: 'sent'; name: string }
  | { kind: 'cancelled' }
  | { kind: 'unknown'; name: string }
  | { kind: 'unavailable' }
  | { kind: 'error' }
  | { kind: 'no-image'; both: boolean }
  | { kind: 'refused'; message: string };

function defaultNote(trip: Trip): string {
  const destination = routeLabel(trip.destination || '').split(',')[0].trim();
  return destination ? t('postcards.send.defaultNote', { destination }) : t('postcards.send.defaultNoteNoPlace');
}

/**
 * Envoi d'une carte par message : on choisit un contact du répertoire ou on tape un numéro, on
 * ajuste le petit mot, puis la fenêtre Messages du téléphone s'ouvre toute prête. C'est la personne
 * qui appuie sur « Envoyer » ; Escale ne garde que le prénom, le moyen et la date.
 */
export function SendMessageSheet({ visible, onClose, onClosed, postcard, trip, actorId, renders, onUseShare }: SendMessageSheetProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const [recipient, setRecipient] = useState<Recipient>(NO_RECIPIENT);
  const [note, setNote] = useState(() => defaultNote(trip));
  const [image, setImage] = useState<MessageImage>('both');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [contactNote, setContactNote] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [picking, setPicking] = useState(false);
  const [sending, setSending] = useState(false);
  // `null` : on ne sait pas encore si ce téléphone peut ouvrir Messages.
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    void canSendMessages().then((value) => {
      if (!cancelled) setAvailable(value);
    });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  /** Feuille refermée : la prochaine ouverture repart d'un formulaire vide (aucun numéro ne traîne). */
  const reset = () => {
    setRecipient(NO_RECIPIENT);
    setNote(defaultNote(trip));
    setImage('both');
    setPhoneError(null);
    setContactNote(null);
    setResult(null);
    onClosed?.();
  };

  const typeNumber = (name = '') => {
    setRecipient({ ...NO_RECIPIENT, mode: 'typed', name });
    setPhoneError(null);
    setResult(null);
  };

  const chooseContact = async () => {
    if (picking) return;
    setPicking(true);
    setContactNote(null);
    setPhoneError(null);
    setResult(null);
    const outcome = await pickContact();
    setPicking(false);
    if (outcome.status === 'cancelled') return;
    if (outcome.status === 'denied' || outcome.status === 'unavailable') {
      // Pas de répertoire : on passe à la saisie du numéro, en disant pourquoi.
      typeNumber(recipient.name);
      setContactNote(t(outcome.status === 'denied' ? 'postcards.send.contactDenied' : 'postcards.send.contactUnavailable'));
      return;
    }
    const { contact } = outcome;
    const name = recipientFirstName(contact.name);
    if (contact.phones.length === 0) {
      typeNumber(name);
      setContactNote(t('postcards.send.contactNoPhone', { name: contact.name || t('postcards.send.contactNoName') }));
      return;
    }
    setRecipient({
      mode: 'contact',
      contactName: contact.name || t('postcards.send.contactNoName'),
      phones: contact.phones,
      // Un seul numéro : il est retenu d'office. Plusieurs : la personne choisit.
      phone: contact.phones.length === 1 ? contact.phones[0].number : '',
      name,
    });
  };

  const send = async () => {
    if (sending) return;
    setResult(null);
    if (recipient.mode === 'none' || recipient.phone.trim() === '') {
      // Contact à plusieurs numéros : il reste à en choisir un.
      setPhoneError(t(recipient.mode === 'contact' ? 'postcards.send.numberMissing' : 'postcards.send.phoneMissing'));
      return;
    }
    if (!cleanRecipientNumber(recipient.phone)) {
      setPhoneError(t('postcards.send.phoneInvalid'));
      return;
    }
    setPhoneError(null);
    setSending(true);
    try {
      const combinedUri = image === 'both' ? await renders.captureCombined() : null;
      const outcome = await sendPostcardByMessage(
        postcard.id,
        { phone: recipient.phone, recipientName: recipient.name, note, image, combinedUri, labels: fileLabels() },
        actorId,
      );
      if (outcome.status === 'sent') {
        haptics.success();
        setResult({ kind: 'sent', name: recipient.name.trim() });
      } else if (outcome.status === 'unknown') {
        setResult({ kind: 'unknown', name: recipient.name.trim() });
      } else if (outcome.status === 'no-image') {
        setResult({ kind: 'no-image', both: image === 'both' });
      } else {
        setResult({ kind: outcome.status });
      }
    } catch (error) {
      // Le service refuse un numéro qui n'en est pas un ; les autres refus (droits) sont expliqués tels quels.
      if (serviceErrorCode(error) === 'invalid') setPhoneError(t('postcards.send.phoneInvalid'));
      else setResult({ kind: 'refused', message: errorMessage(error) });
    } finally {
      setSending(false);
    }
  };

  /** Android ne dit pas si le message est parti : la personne répond « oui », on le note. */
  const confirmSent = async (name: string) => {
    try {
      await recordPostcardSend(postcard.id, { recipientName: name, channel: 'message' }, actorId);
      haptics.success();
      setResult({ kind: 'sent', name });
    } catch (error) {
      setResult({ kind: 'refused', message: errorMessage(error) });
    }
  };

  const sendAnother = () => {
    setRecipient(NO_RECIPIENT);
    setPhoneError(null);
    setContactNote(null);
    setResult(null);
  };

  const done = result?.kind === 'sent';
  const asking = result?.kind === 'unknown';
  const imagesWaiting = renders.status === 'preparing' || renders.status === 'failed';
  // Dans un navigateur, l'explication « sur le téléphone » suffit : inutile d'ajouter « pas de messages ».
  const showUnavailable = available === false && renders.status !== 'unsupported' && result?.kind !== 'unavailable';

  const shareButton = (
    <Button
      title={t('postcards.send.useShare')}
      icon="share-outline"
      variant="tonal"
      onPress={() => onUseShare(recipient.name.trim())}
      testID="postcard-send-use-share"
    />
  );

  // Le résultat du dernier essai est affiché dans le pied de la feuille, juste au-dessus du bouton :
  // il reste visible même quand le formulaire a défilé.
  const footer =
    done || asking ? undefined : (
      <View style={{ gap: spacing.sm }}>
        {phoneError && !result ? (
          <Text variant="footnote" tone="danger" testID="postcard-send-phone-error">
            {phoneError}
          </Text>
        ) : null}
        {result?.kind === 'cancelled' ? (
          <Notice icon="close-circle-outline" lines={[t('postcards.send.cancelled')]} testID="postcard-send-cancelled" />
        ) : null}
        {result?.kind === 'no-image' ? (
          <Notice
            icon="warning-outline"
            tone="warning"
            lines={[t(result.both ? 'postcards.send.bothFailed' : 'postcards.images.notReady')]}
            testID="postcard-send-no-image"
          />
        ) : null}
        {result?.kind === 'refused' ? (
          <Notice icon="alert-circle-outline" tone="danger" lines={[result.message]} testID="postcard-send-refused" />
        ) : null}
        {result?.kind === 'unavailable' || result?.kind === 'error' ? (
          <>
            <Notice
              icon="warning-outline"
              tone={result.kind === 'error' ? 'danger' : 'warning'}
              title={t(result.kind === 'error' ? 'postcards.send.errorTitle' : 'postcards.send.unavailableTitle')}
              lines={[t(result.kind === 'error' ? 'postcards.send.error' : 'postcards.send.unavailable')]}
              testID={`postcard-send-${result.kind}`}
            />
            {shareButton}
          </>
        ) : null}
        <Button
          title={t('postcards.send.open')}
          icon="chatbubble-ellipses-outline"
          onPress={() => void send()}
          loading={sending}
          disabled={imagesWaiting}
          fullWidth
          testID="postcard-send-open"
        />
      </View>
    );

  return (
    <Sheet visible={visible} onClose={onClose} onClosed={reset} title={t('postcards.send.title')} scroll footer={footer} testID="postcard-send-sheet">
      {done ? (
        <View style={[styles.center, { gap: spacing.md, paddingVertical: spacing.lg }]} testID="postcard-send-sent">
          <Icon name="checkmark-circle" size={56} tone="success" />
          <Text variant="title2" align="center">
            {t('postcards.send.sentTitle')}
          </Text>
          <Text variant="body" tone="secondary" align="center">
            {result.name ? t('postcards.send.sentTo', { name: result.name }) : t('postcards.send.sent')}
          </Text>
          <Button title={t('postcards.send.sendAnother')} icon="person-add-outline" onPress={sendAnother} fullWidth testID="postcard-send-another" />
          <Button title={t('postcards.send.done')} variant="secondary" onPress={onClose} fullWidth testID="postcard-send-done" />
        </View>
      ) : asking ? (
        <View style={{ gap: spacing.md, paddingVertical: spacing.sm }} testID="postcard-send-unknown">
          <Notice icon="help-circle-outline" tone="primary" title={t('postcards.send.unknownTitle')} lines={[t('postcards.send.unknown')]} />
          <Button
            title={t('postcards.send.unknownYes')}
            icon="checkmark"
            onPress={() => void confirmSent(result.name)}
            fullWidth
            testID="postcard-send-unknown-yes"
          />
          <Button
            title={t('postcards.send.unknownNo')}
            variant="secondary"
            onPress={() => setResult({ kind: 'cancelled' })}
            fullWidth
            testID="postcard-send-unknown-no"
          />
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <Text variant="footnote" tone="secondary">
            {t('postcards.send.intro')}
          </Text>

          {renders.status === 'unsupported' ? (
            <Notice
              icon="phone-portrait-outline"
              tone="primary"
              title={t('postcards.images.unsupportedTitle')}
              lines={[t('postcards.images.unsupported')]}
              testID="postcard-send-unsupported"
            />
          ) : null}
          {renders.status === 'preparing' ? (
            <Notice icon="hourglass-outline" lines={[t('postcards.images.wait')]} testID="postcard-send-wait" />
          ) : null}
          {renders.status === 'failed' ? (
            <View style={{ gap: spacing.sm }}>
              <Notice
                icon="warning-outline"
                tone="warning"
                lines={[t(renders.fontsMissing ? 'postcards.images.fontsMissing' : 'postcards.images.failed')]}
                testID="postcard-send-failed"
              />
              <Button title={t('postcards.images.retry')} icon="refresh" variant="tonal" onPress={renders.retry} testID="postcard-send-retry" />
            </View>
          ) : null}
          {showUnavailable ? (
            <View style={{ gap: spacing.sm }}>
              <Notice
                icon="warning-outline"
                tone="warning"
                title={t('postcards.send.unavailableTitle')}
                lines={[t('postcards.send.unavailable')]}
                testID="postcard-send-unavailable"
              />
              {shareButton}
            </View>
          ) : null}

          {/* Destinataire */}
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold">
              {t('postcards.send.recipient')}
            </Text>
            {recipient.mode === 'none' ? (
              <>
                <Button
                  title={t('postcards.send.pickContact')}
                  icon="people-outline"
                  variant="tonal"
                  onPress={() => void chooseContact()}
                  loading={picking}
                  fullWidth
                  testID="postcard-send-pick-contact"
                />
                <Button
                  title={t('postcards.send.typeNumber')}
                  icon="keypad-outline"
                  variant="secondary"
                  onPress={() => typeNumber()}
                  fullWidth
                  testID="postcard-send-type-number"
                />
              </>
            ) : null}

            {contactNote ? <Notice icon="information-circle-outline" tone="warning" lines={[contactNote]} testID="postcard-send-contact-note" /> : null}

            {recipient.mode === 'contact' ? (
              <View
                style={[styles.contact, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}
                testID="postcard-send-contact">
                <View style={[styles.contactHead, { gap: spacing.sm, paddingLeft: spacing.md, paddingRight: spacing.xs, paddingVertical: spacing.sm }]}>
                  <Icon name="person-circle-outline" size={28} tone="secondary" />
                  <View style={styles.grow}>
                    <Text variant="body" weight="semibold" numberOfLines={1}>
                      {recipient.contactName}
                    </Text>
                    <Text variant="footnote" tone="secondary" numberOfLines={2}>
                      {recipient.phones.length === 1 ? recipient.phones[0].number : t('postcards.send.chooseNumber')}
                    </Text>
                  </View>
                  <Button
                    title={t('postcards.send.changeRecipient')}
                    variant="ghost"
                    size="sm"
                    onPress={sendAnother}
                    accessibilityLabel={t('postcards.send.changeRecipientLabel')}
                    testID="postcard-send-change"
                  />
                </View>
                {recipient.phones.length > 1
                  ? recipient.phones.map((phone, index) => (
                      <SelectRow
                        key={`${phone.number}-${index}`}
                        title={phone.number}
                        subtitle={phone.label || undefined}
                        selected={recipient.phone === phone.number}
                        onPress={() => {
                          setRecipient((current) => ({ ...current, phone: phone.number }));
                          setPhoneError(null);
                        }}
                        testID={`postcard-send-number-${index}`}
                      />
                    ))
                  : null}
              </View>
            ) : null}

            {recipient.mode === 'typed' ? (
              <>
                <TextField
                  label={t('postcards.send.phone')}
                  value={recipient.phone}
                  onChangeText={(phone) => {
                    setRecipient((current) => ({ ...current, phone }));
                    setPhoneError(null);
                  }}
                  placeholder={t('postcards.send.phonePlaceholder')}
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  error={phoneError ?? undefined}
                  maxLength={30}
                  testID="postcard-send-phone"
                />
                <Button
                  title={t('postcards.send.pickContact')}
                  icon="people-outline"
                  variant="ghost"
                  size="sm"
                  onPress={() => void chooseContact()}
                  loading={picking}
                  testID="postcard-send-pick-contact-again"
                />
              </>
            ) : null}

            {recipient.mode !== 'none' ? (
              <TextField
                label={t('postcards.send.name')}
                value={recipient.name}
                onChangeText={(name) => setRecipient((current) => ({ ...current, name }))}
                placeholder={t('postcards.send.namePlaceholder')}
                helper={t('postcards.send.nameHelper')}
                autoCapitalize="words"
                maxLength={RECIPIENT_NAME_LENGTH}
                testID="postcard-send-name"
              />
            ) : null}
          </View>

          <TextField
            label={t('postcards.send.note')}
            value={note}
            onChangeText={setNote}
            helper={t('postcards.send.noteHelper')}
            multiline
            maxLength={MESSAGE_NOTE_LENGTH}
            testID="postcard-send-note"
          />

          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold">
              {t('postcards.send.image')}
            </Text>
            <SegmentedControl
              options={[
                { value: 'both', label: t('postcards.send.imageBoth') },
                { value: 'front', label: t('postcards.send.imageFront') },
              ]}
              value={image}
              onChange={setImage}
              accessibilityLabel={t('postcards.send.image')}
              testID="postcard-send-image"
            />
            <Text variant="footnote" tone="secondary">
              {t(image === 'both' ? 'postcards.send.imageBothHint' : 'postcards.send.imageFrontHint')}
            </Text>
          </View>

        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  grow: { flex: 1 },
  contact: { overflow: 'hidden' },
  contactHead: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
});
