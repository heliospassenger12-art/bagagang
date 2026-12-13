/**
 * Déroulé du partage : préparer les fichiers, copier la légende, ouvrir la
 * feuille de partage (un média à la fois) ou enregistrer dans Photos.
 *
 * Rien ne se déclenche tout seul : `shareNext` et `saveAll` ne sont appelées
 * que par un bouton, et revérifient `ready` (accord des auteurs donné) même si
 * le bouton était censé être désactivé.
 */
import { useRef, useState } from 'react';

import type { SocialFormatId } from '@/domain/social';
import type { ID, MediaItem } from '@/domain/types';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { saveUrisToPhotoLibrary } from '@/services/media';
import { copyCaption, prepareForShare, shareFile, type PreparedShare } from '@/services/share';
import { useToast } from '@/ui';

import { mediaLabel } from './shareText';

export interface ShareProgress {
  kind: 'preparing' | 'saving';
  done: number;
  total: number;
}

export interface CarouselResult {
  saved: number;
  captionCopied: boolean;
}

export interface ShareFlowOptions {
  /** Médias à partager, déjà filtrés par les règles de diffusion. */
  items: readonly MediaItem[];
  formatId: SocialFormatId;
  caption: string;
  /** `false` tant que l'accord des auteurs n'est pas confirmé. */
  ready: boolean;
  /** Appelé quand un carrousel vient d'être enregistré dans Photos. */
  onCarouselSaved: (result: CarouselResult) => void;
  /** Appelé quand le « un par un » passe au média suivant (pour l'afficher en grand). */
  onStepChange?: (mediaId: ID) => void;
}

export interface ShareFlow {
  busy: 'share' | 'save' | null;
  progress: ShareProgress | null;
  /** Position du prochain média à partager (0 = le premier). */
  step: number;
  shareNext: () => Promise<void>;
  saveAll: () => Promise<void>;
  restart: () => void;
}

/** Erreur de préparation qui retient quel média a posé problème. */
class PrepareError extends Error {
  constructor(
    readonly index: number,
    readonly fileMissing: boolean,
  ) {
    super('share/prepare-failed');
  }
}

export function useShareFlow({
  items,
  formatId,
  caption,
  ready,
  onCarouselSaved,
  onStepChange,
}: ShareFlowOptions): ShareFlow {
  const toast = useToast();
  const [busy, setBusy] = useState<ShareFlow['busy']>(null);
  const [progress, setProgress] = useState<ShareProgress | null>(null);

  // L'étape est liée à la liste exacte des médias : si la sélection change
  // (retrait, autre identité), on repart du premier sans effet de bord.
  const itemsKey = items.map((item) => item.id).join(',');
  const [stepState, setStepState] = useState({ key: itemsKey, index: 0 });
  const step = stepState.key === itemsKey ? Math.min(stepState.index, Math.max(0, items.length - 1)) : 0;

  // Verrou immédiat contre le double toucher (l'état React arrive un instant plus tard).
  const lock = useRef(false);
  // Fichiers déjà préparés pour le format courant : on ne recadre pas deux fois.
  const cache = useRef<{ formatId: SocialFormatId; files: Map<ID, PreparedShare> }>({
    formatId,
    files: new Map(),
  });

  const prepareAll = async (): Promise<PreparedShare[]> => {
    if (cache.current.formatId !== formatId) cache.current = { formatId, files: new Map() };
    const files = cache.current.files;
    const total = items.length;
    const prepared: PreparedShare[] = [];
    for (let index = 0; index < total; index += 1) {
      const media = items[index];
      setProgress({ kind: 'preparing', done: index + 1, total });
      let file = files.get(media.id);
      if (!file) {
        try {
          file = await prepareForShare(media, formatId, index);
        } catch (error) {
          const fileMissing = error instanceof Error && error.message === 'share/file-missing';
          throw new PrepareError(index, fileMissing);
        }
        files.set(media.id, file);
      }
      prepared.push(file);
    }
    return prepared;
  };

  const reportPrepareError = (error: unknown) => {
    haptics.error();
    if (error instanceof PrepareError && error.fileMissing && items[error.index]) {
      const label = mediaLabel(items[error.index], error.index, items.length);
      toast.show(t('share.outcome.fileMissing', { label }), { tone: 'danger' });
    } else {
      toast.show(t('share.outcome.prepareFailed'), { tone: 'danger' });
    }
  };

  const run = async (kind: 'share' | 'save', work: () => Promise<void>) => {
    if (!ready || lock.current || items.length === 0) return;
    lock.current = true;
    setBusy(kind);
    try {
      await work();
    } catch (error) {
      reportPrepareError(error);
    } finally {
      lock.current = false;
      setBusy(null);
      setProgress(null);
    }
  };

  const shareNext = () =>
    run('share', async () => {
      const total = items.length;
      const index = step;
      const prepared = await prepareAll();
      setProgress(null);
      // Les réseaux ignorent le texte joint à un fichier : on copie la légende
      // AVANT d'ouvrir la feuille, il n'y aura plus qu'à la coller.
      const copied = await copyCaption(caption);
      const outcome = await shareFile(prepared[index], { dialogTitle: t('share.title') });

      if (outcome.status === 'unavailable') {
        toast.show(t(copied ? 'share.outcome.unavailableCopied' : 'share.outcome.unavailable'), { tone: 'danger' });
        return;
      }
      if (outcome.status === 'error') {
        haptics.error();
        toast.show(t('share.outcome.error'), { tone: 'danger' });
        return;
      }
      // `shared` : la feuille s'est refermée (iOS ne dit pas si c'est publié).
      const isLast = index + 1 >= total;
      const nextIndex = isLast ? 0 : index + 1;
      setStepState({ key: itemsKey, index: nextIndex });
      if (total > 1) onStepChange?.(items[nextIndex].id);
      if (total > 1 && isLast) {
        toast.show(t('share.outcome.allShared', { count: total }), { tone: 'success' });
      } else if (copied) {
        toast.show(t('share.outcome.captionCopied'), { tone: 'success', icon: 'clipboard-outline' });
      }
    });

  const saveAll = () =>
    run('save', async () => {
      const prepared = await prepareAll();
      const result = await saveUrisToPhotoLibrary(
        prepared.map((file) => file.uri),
        (done, total) => setProgress({ kind: 'saving', done, total }),
      );
      if (result.status === 'denied') {
        toast.show(t('share.save.denied'), { tone: 'danger' });
        return;
      }
      if (result.status === 'unavailable') {
        toast.show(t('share.save.unavailable'), { tone: 'danger' });
        return;
      }
      if (result.failed > 0) {
        haptics.warning();
        toast.show(t('share.save.partial', { saved: result.saved, failed: result.failed }), { tone: 'danger' });
        return;
      }
      haptics.success();
      if (items.length > 1) {
        // Carrousel : la légende est copiée en même temps (c'est écrit sous le bouton).
        const captionCopied = await copyCaption(caption);
        onCarouselSaved({ saved: result.saved, captionCopied });
      } else {
        toast.show(tn('share.save.ok', result.saved), { tone: 'success' });
      }
    });

  const restart = () => {
    setStepState({ key: itemsKey, index: 0 });
    if (items[0]) onStepChange?.(items[0].id);
  };

  return { busy, progress, step, shareNext, saveAll, restart };
}
