import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUser } from '@/data/hooks';
import { formatPhone, isInternationalPhone } from '@/domain/phone';
import type { ID, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { callTraveler, offeredCallMethods, quickCallMethods, type CallMethod } from '@/services/calls';
import { haptics } from '@/services/haptics';
import { Avatar, Button, Icon, IconButton, MoreOptions, Sheet, Text, useTheme } from '@/ui';

import { CallMethodRow } from './CallMethodRow';
import { CallPersonRow } from './CallPersonRow';
import { callFailedMessage } from './callText';
import { GroupCallSoonRow } from './GroupCallSoonRow';
import { PhoneForm } from './PhoneForm';
import { useVisiblePhone } from './useVisiblePhone';

export interface CallSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Identité affichée : c'est elle qui appelle. */
  viewer: User;
  /** Personne à appeler. Absente : la feuille commence par « Qui appeler ? ». */
  person?: User;
  /** Voyageurs proposés à l'étape « Qui appeler ? » (sans l'identité affichée). */
  people?: User[];
}

type Step = 'pick' | 'call' | 'edit';

interface Feedback {
  tone: 'danger' | 'success';
  text: string;
}

/**
 * Feuille « Appeler <prénom> » : numéro, deux gros boutons « Vocal » et « Vidéo », puis les autres
 * moyens rangés (téléphone, WhatsApp, message),
 * ajout ou modification du numéro. Une seule feuille pour les trois étapes : iOS n'aime pas
 * qu'on en ouvre une pendant qu'une autre se ferme. Les messages s'affichent DANS la feuille
 * (un toast passerait dessous).
 */
export function CallSheet({ visible, onClose, viewer, person, people = [] }: CallSheetProps) {
  const { colors, spacing, radius } = useTheme();
  const [step, setStep] = useState<Step>(person ? 'call' : 'pick');
  const [targetId, setTargetId] = useState<ID | null>(person?.id ?? null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busyMethod, setBusyMethod] = useState<CallMethod | null>(null);

  // À chaque ouverture on repart du début (la feuille reste montée entre deux ouvertures).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setStep(person ? 'call' : 'pick');
      setTargetId(person?.id ?? null);
      setFeedback(null);
      setBusyMethod(null);
    }
  }

  // Lu dans la base : le numéro affiché suit tout de suite un enregistrement.
  const target = useUser(targetId);
  const phone = useVisiblePhone(target, viewer.id);
  // On ne règle que son propre numéro, ou celui d'un voyageur simulé (qui n'a pas de téléphone à lui).
  const canEdit = !!target && (target.id === viewer.id || target.isSimulated);
  const fromPicker = !person;

  const choose = (user: User) => {
    haptics.selection();
    setTargetId(user.id);
    setFeedback(null);
    setStep('call');
  };

  const call = async (method: CallMethod) => {
    if (!target || busyMethod) return;
    setFeedback(null);
    setBusyMethod(method);
    try {
      const result = await callTraveler(target.id, method, viewer.id);
      if (result === 'opened') {
        haptics.light();
        onClose();
      } else {
        haptics.warning();
        setFeedback({ tone: 'danger', text: callFailedMessage(method) });
      }
    } catch (failure) {
      haptics.error();
      setFeedback({
        tone: 'danger',
        text: errorMessage(failure, { forbidden: t('calls.failed.forbidden'), invalid: t('calls.failed.noNumber') }),
      });
    } finally {
      setBusyMethod(null);
    }
  };

  let title = t('calls.picker.title');
  if (target && step === 'call') title = t('calls.sheetTitle', { name: target.name });
  if (target && step === 'edit') title = t('calls.form.titleFor', { name: target.name });

  const feedbackLine = feedback ? (
    <View
      accessibilityRole="alert"
      testID="call-feedback"
      style={[
        styles.feedback,
        {
          gap: spacing.sm,
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: feedback.tone === 'danger' ? colors.dangerSoft : colors.successSoft,
        },
      ]}>
      <Icon
        name={feedback.tone === 'danger' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={20}
        tone={feedback.tone}
      />
      <Text variant="footnote" style={styles.flex}>
        {feedback.text}
      </Text>
    </View>
  ) : null;

  let content = null;
  if (step === 'pick' || !target) {
    content =
      people.length === 0 ? (
        <View style={{ gap: spacing.xs, paddingVertical: spacing.md }} testID="call-pick-empty">
          <Text variant="headline">{t('calls.picker.alone')}</Text>
          <Text variant="subhead" tone="secondary">
            {t('calls.picker.aloneHint')}
          </Text>
        </View>
      ) : (
        <View style={{ marginHorizontal: -spacing.lg }}>
          {people.map((user) => (
            <CallPersonRow key={user.id} person={user} viewerId={viewer.id} onPress={() => choose(user)} />
          ))}
        </View>
      );
  } else if (step === 'edit') {
    content = (
      <View style={{ gap: spacing.md }}>
        <Text variant="footnote" tone="secondary">
          {target.isSimulated && target.id !== viewer.id
            ? t('calls.simulatedNote')
            : t('calls.number.privacy', { name: target.name })}
        </Text>
        <PhoneForm
          key={target.id}
          user={target}
          actorId={viewer.id}
          currentPhone={phone}
          autoFocus
          onBack={() => setStep('call')}
          onDone={(result) => {
            setFeedback({ tone: 'success', text: t(result === 'saved' ? 'calls.form.saved' : 'calls.form.removed') });
            setStep('call');
          }}
        />
      </View>
    );
  } else {
    const quick = quickCallMethods();
    // Les autres moyens, sans répéter les deux gros boutons.
    const others = offeredCallMethods().filter((method) => method !== quick.voice && method !== quick.video);
    // Sur Android, la vidéo passe par WhatsApp, qui demande l'indicatif du pays.
    const videoBlocked = !!phone && quick.video === 'whatsapp' && !isInternationalPhone(phone);
    content = (
      <View style={{ gap: spacing.md }}>
        <View style={[styles.identity, { gap: spacing.md }]}>
          <Avatar name={target.name} color={target.color} avatar={target.avatar} size={56} />
          <View style={styles.flex}>
            <Text variant="caption" tone="secondary">
              {t('calls.number.label')}
            </Text>
            <Text
              variant="title2"
              tone={phone ? 'default' : 'secondary'}
              selectable={!!phone}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              testID="call-number">
              {phone ? formatPhone(phone) : t('calls.number.none')}
            </Text>
          </View>
          {phone && canEdit ? (
            <IconButton
              icon="create-outline"
              tone="primary"
              filled
              onPress={() => {
                setFeedback(null);
                setStep('edit');
              }}
              accessibilityLabel={t('calls.number.edit')}
              testID="call-edit-number"
            />
          ) : null}
        </View>

        {feedbackLine}

        {phone ? (
          <>
            {/* Les deux gestes les plus courants, en gros : appel vocal ou vidéo. */}
            <View style={[styles.quick, { gap: spacing.sm }]}>
              <Button
                title={t('calls.quick.voice')}
                icon="call"
                size="lg"
                loading={busyMethod === quick.voice}
                onPress={() => void call(quick.voice)}
                accessibilityLabel={t('calls.quick.voiceA11y', { name: target.name })}
                style={styles.flex}
                testID="call-quick-voice"
              />
              <Button
                title={t('calls.quick.video')}
                icon="videocam"
                size="lg"
                loading={busyMethod === quick.video}
                disabled={videoBlocked}
                onPress={() => void call(quick.video)}
                accessibilityLabel={t(quick.video === 'whatsapp' ? 'calls.quick.videoWhatsAppA11y' : 'calls.quick.videoA11y', { name: target.name })}
                style={styles.flex}
                testID="call-quick-video"
              />
            </View>
            {videoBlocked ? (
              <Text variant="footnote" tone="secondary">
                {t('calls.methods.whatsappNeedsCode')}
              </Text>
            ) : null}
            {/* Téléphone, WhatsApp, message… rangés : un toucher les déplie. */}
            <MoreOptions title={t('calls.quick.others')} testID="call-others">
              <View style={{ gap: spacing.sm }}>
              {others.map((method) => (
                <CallMethodRow
                  key={method}
                  method={method}
                  busy={busyMethod === method}
                  disabledReason={
                    method === 'whatsapp' && !isInternationalPhone(phone)
                      ? t('calls.methods.whatsappNeedsCode')
                      : undefined
                  }
                  onPress={() => void call(method)}
                />
              ))}
              </View>
            </MoreOptions>
            <Text variant="footnote" tone="secondary">
              {t('calls.number.privacy', { name: target.name })}
            </Text>
          </>
        ) : (
          <View style={{ gap: spacing.md }} testID="call-no-number">
            <Text variant="subhead" tone="secondary">
              {canEdit ? t('calls.number.noneHint') : t('calls.number.noneReadOnly', { name: target.name })}
            </Text>
            {canEdit ? (
              <Button
                title={t('calls.number.add')}
                icon="add"
                onPress={() => {
                  setFeedback(null);
                  setStep('edit');
                }}
                fullWidth
                testID="call-add-number"
              />
            ) : null}
          </View>
        )}

        <GroupCallSoonRow />

        {fromPicker ? (
          <Button
            title={t('calls.picker.back')}
            icon="chevron-back"
            variant="ghost"
            onPress={() => {
              setFeedback(null);
              setStep('pick');
            }}
            fullWidth
            testID="call-back-to-pick"
          />
        ) : null}
      </View>
    );
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={title} scroll testID="call-sheet">
      {content}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  identity: { flexDirection: 'row', alignItems: 'center' },
  quick: { flexDirection: 'row' },
  feedback: { flexDirection: 'row', alignItems: 'center' },
});
