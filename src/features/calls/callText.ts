/**
 * Textes et icônes des moyens d'appel, au même endroit pour la feuille « Appeler » et ses messages.
 */
import type { PhoneProblem } from '@/domain/phone';
import { t, type TKey } from '@/i18n';
import { CALLS_AVAILABLE, type CallMethod } from '@/services/calls';
import type { IconName } from '@/ui';

interface MethodText {
  icon: IconName;
  title: TKey;
  hint: TKey;
  /** Message affiché si l'app ne s'ouvre pas. */
  failed: TKey;
  testID: string;
}

export const CALL_METHOD_TEXT: Record<CallMethod, MethodText> = {
  'facetime-video': {
    icon: 'videocam-outline',
    title: 'calls.methods.facetimeVideo',
    hint: 'calls.methods.facetimeVideoHint',
    failed: 'calls.failed.facetime',
    testID: 'call-facetime-video',
  },
  'facetime-audio': {
    icon: 'mic-outline',
    title: 'calls.methods.facetimeAudio',
    hint: 'calls.methods.facetimeAudioHint',
    failed: 'calls.failed.facetime',
    testID: 'call-facetime-audio',
  },
  phone: {
    icon: 'call-outline',
    title: 'calls.methods.phone',
    hint: 'calls.methods.phoneHint',
    failed: 'calls.failed.phone',
    testID: 'call-phone',
  },
  whatsapp: {
    icon: 'logo-whatsapp',
    title: 'calls.methods.whatsapp',
    hint: 'calls.methods.whatsappHint',
    failed: 'calls.failed.whatsapp',
    testID: 'call-whatsapp',
  },
  sms: {
    icon: 'chatbubble-ellipses-outline',
    title: 'calls.methods.sms',
    hint: 'calls.methods.smsHint',
    failed: 'calls.failed.sms',
    testID: 'call-sms',
  },
};

/** Phrase à afficher quand un moyen d'appel n'a rien ouvert. */
export function callFailedMessage(method: CallMethod): string {
  // Dans un navigateur, ce n'est pas une panne : aucune app d'appel n'existe.
  return CALLS_AVAILABLE ? t(CALL_METHOD_TEXT[method].failed) : t('calls.failed.web');
}

const PROBLEM_KEYS: Record<PhoneProblem, TKey> = {
  empty: 'calls.form.errors.empty',
  'too-short': 'calls.form.errors.tooShort',
  'too-long': 'calls.form.errors.tooLong',
};

/** Phrase expliquant pourquoi un numéro saisi est refusé. */
export function phoneProblemMessage(problem: PhoneProblem): string {
  return t(PROBLEM_KEYS[problem]);
}
