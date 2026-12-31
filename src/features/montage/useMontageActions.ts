import { useState } from 'react';

import type { TripContext } from '@/data/hooks';
import { titleCardText } from '@/domain/montage';
import type { Montage } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { goBackOr } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import {
  deleteMontage,
  importResultVideo,
  openCapCut,
  openCapCutStore,
  saveMontageVideoToPhotos,
  savePreparedMedia,
  sendMontageToPhotos,
  shareMontageVideo,
  type SendToPhotosOptions,
  type SendToPhotosOutcome,
} from '@/services/montage';
import { copyCaption } from '@/services/share';
import { MAX_KEPT_BYTES } from '@/services/webFiles';
import { confirm, useToast } from '@/ui';

import { montagesPath } from './montagePaths';
import { dePrefix } from './montageText';

/** Ce qui est en cours sur la fiche : une seule action à la fois. */
export type MontageBusy = 'send' | 'import' | 'share' | 'save' | null;

/** Pourquoi CapCut ne s'est pas ouvert : app absente, ou refus du téléphone. */
export type CapCutIssue = 'none' | 'not-opened';

export interface MontageActions {
  busy: MontageBusy;
  /** Avancement de l'envoi vers Photos (`null` : pas d'envoi en cours, ou préparation). */
  progress: { done: number; total: number } | null;
  /** Résultat du dernier envoi fait depuis cet écran (pour l'expliquer sous le bouton). */
  sendOutcome: SendToPhotosOutcome | null;
  capcutIssue: CapCutIssue;
  /** Étape a : range la sélection dans l'app Photos (sur le site : prépare les médias, `sendOutcome` passe à « ready »). */
  sendToPhotos: (options?: SendToPhotosOptions) => void;
  /** Site : ouvre la feuille de partage avec les médias préparés. */
  openSheet: () => void;
  /** Étape b : tente d'ouvrir CapCut. */
  openCapCutApp: () => void;
  openStore: () => void;
  copyTitleText: () => void;
  /** Étape c : choisit la vidéo exportée par CapCut (ou la remplace). */
  importVideo: () => void;
  shareVideo: () => void;
  saveVideo: () => void;
  remove: () => void;
}

/**
 * Actions de la fiche d'un montage. Chaque écriture passe par le service avec l'identité affichée :
 * c'est lui qui revérifie les droits. Ici, on ne fait que traduire les résultats en messages.
 */
export function useMontageActions(ctx: TripContext, montage: Montage): MontageActions {
  const { tripId, me, usersById } = ctx;
  const toast = useToast();
  const [busy, setBusy] = useState<MontageBusy>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [sendOutcome, setSendOutcome] = useState<SendToPhotosOutcome | null>(null);
  const [capcutIssue, setCapcutIssue] = useState<CapCutIssue>('none');

  const isOwner = montage.ownerId === me.id;
  const forbidden = { forbidden: t('montage.form.forbidden') };

  /** `options.mediaIds` : sélection libre pour CapCut (sinon celle du montage). */
  const sendToPhotos = async (options?: SendToPhotosOptions) => {
    if (busy) return;
    setBusy('send');
    setProgress(null);
    setSendOutcome(null);
    try {
      const outcome = await sendMontageToPhotos(montage.id, me.id, (done, total) => setProgress({ done, total }), options);
      setSendOutcome(outcome);
      if (outcome.status === 'album') {
        haptics.success();
        toast.show(t('montage.guide.send.doneAlbum', { album: outcome.albumName }), { tone: 'success' });
      } else if (outcome.status === 'library') {
        haptics.success();
        toast.show(t('montage.guide.send.doneLibrary'), { tone: 'success' });
      } else if (outcome.status !== 'ready') {
        // Le détail est écrit sous le bouton (refus, navigateur, rien à envoyer…).
        haptics.warning();
      }
    } catch (error) {
      toast.show(
        errorMessage(error, {
          forbidden: options?.mediaIds ? t('montage.form.mediaForbidden') : t('montage.form.forbidden'),
          'needs-author': t('montage.capcut.consentNeeded'),
        }),
        { tone: 'danger' },
      );
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const openSheet = async () => {
    if (busy || sendOutcome?.status !== 'ready') return;
    try {
      // Aucun `await` avant cet appel : Safari n'ouvre la feuille que juste après un toucher. Pas d'attente à l'écran non plus :
      // d'anciens iPhone ne disent jamais que la feuille s'est refermée.
      const outcome = await savePreparedMedia(montage.id, me.id, sendOutcome);
      setSendOutcome(outcome);
      if (outcome.status === 'sheet') haptics.success();
    } catch (error) {
      toast.show(errorMessage(error, forbidden), { tone: 'danger' });
    }
  };

  const openCapCutApp = async () => {
    const opened = await openCapCut();
    setCapcutIssue(opened ? 'none' : 'not-opened');
    if (!opened) haptics.warning();
  };

  const openStore = async () => {
    const opened = await openCapCutStore();
    if (!opened) toast.show(t('montage.guide.capcut.storeFailed'), { tone: 'danger' });
  };

  const copyTitleText = async () => {
    const copied = await copyCaption(titleCardText(montage));
    if (copied) haptics.light();
    toast.show(copied ? t('montage.guide.capcut.copied') : t('montage.guide.capcut.copyFailed'), {
      tone: copied ? 'success' : 'danger',
      icon: copied ? 'copy-outline' : undefined,
    });
  };

  const importVideo = async () => {
    if (busy) return;
    setBusy('import');
    try {
      // Aucun `await` avant cet appel : dans un navigateur, la fenêtre de choix doit s'ouvrir tout de suite.
      const outcome = await importResultVideo(montage.id, me.id);
      if (outcome.status === 'ok') {
        haptics.success();
        toast.show(t('montage.guide.result.done'), { tone: 'success', icon: 'film-outline' });
      } else if (outcome.status === 'not-video') {
        toast.show(t('montage.guide.result.notVideo'), { tone: 'danger' });
      } else if (outcome.status === 'not-kept') {
        toast.show(t('montage.guide.result.notKept', { max: Math.round(MAX_KEPT_BYTES / 1024 / 1024) }), { tone: 'danger' });
      } else if (outcome.status === 'error') {
        toast.show(t('montage.guide.result.failed'), { tone: 'danger' });
      }
    } catch (error) {
      toast.show(errorMessage(error, forbidden), { tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  /**
   * Sortir de l'app la vidéo de quelqu'un d'autre demande son accord : on pose la question ici,
   * et le service la revérifie. `null` = la personne a renoncé.
   */
  const askConsent = async (): Promise<boolean | null> => {
    if (isOwner) return false;
    const name = usersById[montage.ownerId]?.name ?? '?';
    const agreed = await confirm({
      title: t('montage.detail.consentTitle', { de: dePrefix(name), name }),
      message: t('montage.detail.consentMessage'),
      confirmLabel: t('montage.detail.consentConfirm'),
    });
    return agreed ? true : null;
  };

  const shareVideo = async () => {
    if (busy) return;
    const authorConsent = await askConsent();
    if (authorConsent === null) return;
    setBusy('share');
    try {
      const outcome = await shareMontageVideo(montage.id, me.id, { authorConsent });
      if (outcome.status === 'unavailable') toast.show(t('montage.detail.shareUnavailable'));
      else if (outcome.status === 'error') toast.show(t('montage.detail.shareFailed'), { tone: 'danger' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('montage.detail.shareForbidden') }), { tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const saveVideo = async () => {
    if (busy) return;
    const authorConsent = await askConsent();
    if (authorConsent === null) return;
    setBusy('save');
    try {
      const result = await saveMontageVideoToPhotos(montage.id, me.id, { authorConsent });
      if (result.status === 'ok' && result.saved > 0) {
        haptics.success();
        toast.show(t('montage.detail.saved'), { tone: 'success', icon: 'download-outline' });
      } else if (result.status === 'denied') {
        toast.show(t('montage.detail.saveDenied'), { tone: 'danger' });
      } else if (result.status === 'unavailable') {
        toast.show(t('montage.guide.send.unavailableDevice'));
      } else {
        toast.show(t('montage.detail.saveFailed'), { tone: 'danger' });
      }
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('montage.detail.shareForbidden') }), { tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy) return;
    const confirmed = await confirm({
      title: t('montage.detail.deleteTitle', { title: montage.title }),
      message: t('montage.detail.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      // On quitte d'abord la fiche : elle ne doit pas afficher « indisponible » pendant la suppression.
      goBackOr(montagesPath(tripId));
      await deleteMontage(montage.id, me.id);
      haptics.success();
      toast.show(t('montage.detail.deleted'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error, forbidden), { tone: 'danger' });
    }
  };

  return {
    busy,
    progress,
    sendOutcome,
    capcutIssue,
    sendToPhotos: (options) => void sendToPhotos(options),
    openSheet: () => void openSheet(),
    openCapCutApp: () => void openCapCutApp(),
    openStore: () => void openStore(),
    copyTitleText: () => void copyTitleText(),
    importVideo: () => void importVideo(),
    shareVideo: () => void shareVideo(),
    saveVideo: () => void saveVideo(),
    remove: () => void remove(),
  };
}
