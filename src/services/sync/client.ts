/**
 * Connexion à Supabase.
 *
 * Les deux réglages viennent du fichier `.env` à la racine du projet (jamais dans Git) :
 *
 *   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
 *   EXPO_PUBLIC_SUPABASE_KEY=la clé « publishable » (ou « anon »)
 *
 * Cette clé est faite pour être dans l'app : la sécurité vient des règles RLS de la base
 * (`supabase/schema.sql`). La clé « secret » / « service_role » ne doit JAMAIS être ici.
 *
 * Sans ces réglages, l'app marche comme avant, sur ce téléphone seulement.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { sessionStorage } from './sessionStore';

export interface BackendConfig {
  url: string;
  key: string;
}

/** Réglages lus au moment de la construction de l'app (Expo remplace `process.env.EXPO_PUBLIC_…`). */
export function backendConfig(): BackendConfig | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.EXPO_PUBLIC_SUPABASE_KEY?.trim();
  if (!url || !key || !/^https:\/\/\S+$/.test(url)) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

/** Vrai si l'app peut se connecter (réglages présents). */
export function isBackendConfigured(): boolean {
  return backendConfig() !== null;
}

let client: SupabaseClient | null = null;

/** Le client Supabase, créé à la première demande ; `null` sans réglages. */
export function supabaseClient(): SupabaseClient | null {
  if (client) return client;
  const config = backendConfig();
  if (!config) return null;
  client = createClient(config.url, config.key, {
    auth: {
      // Coffre du téléphone (Trousseau iOS / Keystore Android) ; stockage du site dans un navigateur.
      storage: sessionStorage(),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}
