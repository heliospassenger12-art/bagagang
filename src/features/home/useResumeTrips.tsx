import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { isLuggage, readCopied, unpackLuggage, type Resumed } from '@/services/luggage';
import { pickCopy } from '@/services/tripsCopy';
import { useToast } from '@/ui';

import { ResumeSheet, type ResumeNeed } from './ResumeSheet';

const toAccount = (account: boolean) => {
  if (account) router.push('/account');
};

/**
 * « Reprendre mes voyages » dans l'icône de l'écran d'accueil : `start` lit tout de suite ce que Safari a copié (il faut être encore
 * DANS le toucher) ; `sheet`, à poser dans l'écran, ne s'ouvre que pour patienter ou s'il manque quelque chose. `after` : les voyages
 * sont là ; `account` si le reste revient en se connectant.
 */
export function useResumeTrips(after: (account: boolean) => void = toAccount) {
  const toast = useToast();
  const [need, setNeed] = useState<ResumeNeed | null>(null);
  // Déjà lu : taper le code ne redemande pas « Coller » à l'iPhone.
  const copied = useRef('');

  const unpack = async (text: string, code?: string) => {
    copied.current = text;
    setNeed('opening');
    const result = await unpackLuggage(text, code).catch((error: unknown): Resumed => {
      console.warn('[luggage] reprise impossible', error);
      return { status: 'nothing' };
    });
    if (result.status !== 'done') return setNeed(result.status);
    haptics.success();
    const said = [result.trips > 0 && tn('home.resume.done', result.trips), result.kept > 0 && tn('home.resume.kept', result.kept)].filter(Boolean);
    if (said.length > 0) toast.show(said.join('. '), { tone: result.trips > 0 ? 'success' : 'default' });
    setNeed(null);
    after(result.account);
  };

  const startFile = async () => {
    if (need === 'opening') return;
    const text = await pickCopy();
    if (text === null) return;
    if (!isLuggage(text)) return toast.show(t('home.copy.bad'), { tone: 'danger' });
    // Jamais le code que l'iPhone a pu recopier : celui de la copie se tape.
    copied.current = text;
    setNeed('needs-code');
  };

  const start = async () => {
    if (need === 'opening') return;
    const text = await readCopied();
    if (text === null) setNeed('refused');
    else await unpack(text);
  };

  return {
    start: () => void start(),
    /** « Reprendre une copie » : choisir le fichier, puis taper son code. */
    startFile: () => void startFile(),
    /** Vrai du premier toucher jusqu'à la fin : la session change avant que tout soit vérifié. */
    busy: need === 'opening',
    sheet: (
      <ResumeSheet
        need={need}
        onClose={() => setNeed(null)}
        onRetry={() => void start()}
        onPaste={(text) => void unpack(text)}
        onCode={(code) => void unpack(copied.current, code)}
      />
    ),
    title: t('home.resume.title'),
  };
}
