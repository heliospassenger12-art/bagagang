import { useEffect, useMemo, useRef, useState } from 'react';

import { sameContent } from '@/domain/sameContent';
import { bookFileName, type BookPage } from '@/domain/tripBook';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { downloadRecap } from '@/services/recapImage';
import { shareFile } from '@/services/share';
import { dropTripBook, makeTripBook, type TripBookJob } from '@/services/tripBookPdf';
import { useToast } from '@/ui';

export interface BookFile {
  /** Fabrication en cours. */
  progress: { done: number; total: number } | null;
  /** Le fichier est prêt, et à jour. */
  ready: boolean;
  create: () => Promise<void>;
  /** Un deuxième toucher exprès : Safari n'ouvre le partage que juste après un geste. */
  share: () => Promise<void>;
}

/**
 * Un PDF du livre : le fabriquer, le partager, l'oublier dès qu'il ne correspond plus aux pages. Les pages se comparent par
 * leur CONTENU : une relecture du voyage en refait une copie neuve sans que rien n'ait changé.
 */
export function useBookFile(job: Omit<TripBookJob, 'pages'> & { pages: readonly BookPage[] }): BookFile {
  const { pages, cover, title, tripName } = job;
  const toast = useToast();
  const [progress, setProgress] = useState<BookFile['progress']>(null);
  const [made, setMade] = useState<{ uri: string; pages: readonly BookPage[]; cover: number } | null>(null);
  const uri = useMemo(() => (made && made.cover === cover && sameContent(made.pages, pages) ? made.uri : null), [made, cover, pages]);
  useEffect(() => (made ? () => dropTripBook(made.uri) : undefined), [made]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const create = async () => {
    if (progress || pages.length === 0) return;
    setProgress({ done: 0, total: pages.length });
    const file = await makeTripBook(job, (done, total) => {
      if (alive.current) setProgress({ done, total });
    });
    if (!alive.current) {
      if (file) dropTripBook(file);
      return;
    }
    setProgress(null);
    if (!file) {
      toast.show(t('book.failed'), { tone: 'danger' });
      return;
    }
    haptics.success();
    setMade({ uri: file, pages, cover });
  };

  const share = async () => {
    if (!uri) return;
    const fileName = bookFileName(tripName, title);
    const outcome = await shareFile({ uri, mimeType: 'application/pdf', fileName }, { dialogTitle: title });
    if (outcome.status === 'shared') return;
    // Pas de feuille de partage (ordinateur) : le livre va dans les téléchargements.
    if (downloadRecap(uri, fileName)) toast.show(t('book.downloaded'), { tone: 'success' });
    else toast.show(t('book.failed'), { tone: 'danger' });
  };

  return { progress, ready: uri !== null, create, share };
}
