/**
 * « Donner mon avis » : un message ANONYME (ni nom, ni e-mail, ni identifiant) déposé dans la table
 * `feedback` de Supabase. Personne ne peut le relire depuis l'app ; le propriétaire du projet le lit
 * dans le tableau de bord Supabase. Sans réseau, l'avis attend sur le téléphone et part plus tard.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { newId } from '@/data/ids';
import { syncState, type FeedbackDraft } from '@/data/syncState';

import { ServiceError } from './errors';
import { isBackendConfigured, supabaseClient } from './sync/client';

export type FeedbackMood = NonNullable<FeedbackDraft['mood']>;
export const FEEDBACK_MAX_LENGTH = 2000;

type Sender = (draft: FeedbackDraft) => Promise<'sent' | 'retry'>;

/** Dépôt dans Supabase. Un avis déjà arrivé (même identifiant) compte comme envoyé. */
const supabaseSender: Sender = async (draft) => {
  const client = supabaseClient();
  if (!client) return 'retry';
  try {
    const { error, status } = await client.from('feedback').insert({
      id: draft.id,
      mood: draft.mood,
      message: draft.message,
      app_version: draft.appVersion,
      platform: draft.platform,
    });
    if (!error || error.code === '23505') return 'sent';
    // Refusé par la base (texte trop long…) : inutile de réessayer.
    if (error.code || (status >= 400 && status < 500)) return 'sent';
    return 'retry';
  } catch {
    return 'retry';
  }
};

let sender: Sender = supabaseSender;

/** Tests : remplace l'envoi vers Supabase. */
export function setFeedbackSenderForTests(next: Sender | null): void {
  sender = next ?? supabaseSender;
}

/** Vrai si les avis peuvent partir (réglages Supabase présents). */
export function isFeedbackAvailable(): boolean {
  return isBackendConfigured();
}

/**
 * Envoie un avis. Renvoie `'sent'`, ou `'queued'` s'il attend le réseau.
 * `invalid` si le message est vide ou trop long.
 */
export async function sendFeedback(input: { mood: FeedbackMood | null; message: string }): Promise<'sent' | 'queued'> {
  const message = input.message.trim();
  if (!message || message.length > FEEDBACK_MAX_LENGTH) throw new ServiceError('invalid', 'feedback');
  const draft: FeedbackDraft = {
    id: newId(),
    mood: input.mood,
    message,
    appVersion: String(Constants.expoConfig?.version ?? '').slice(0, 40),
    platform: Platform.OS.slice(0, 20),
  };
  syncState.set({ pendingFeedback: [...syncState.get().pendingFeedback, draft] });
  await flushFeedback();
  return syncState.get().pendingFeedback.some((item) => item.id === draft.id) ? 'queued' : 'sent';
}

/** Envoie les avis en attente (au démarrage, au retour du réseau). */
export async function flushFeedback(): Promise<void> {
  for (const draft of syncState.get().pendingFeedback) {
    if ((await sender(draft)) === 'retry') return;
    syncState.set({ pendingFeedback: syncState.get().pendingFeedback.filter((item) => item.id !== draft.id) });
  }
}
