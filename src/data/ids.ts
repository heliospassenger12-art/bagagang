import * as Crypto from 'expo-crypto';

import type { BaseEntity, ID } from '@/domain/types';

import { nowIso } from './db';

/** Identifiant unique (UUID v4), compatible avec une clé primaire Postgres. */
export function newId(): ID {
  try {
    const id = Crypto.randomUUID();
    if (id) return id;
  } catch {
    // module natif indisponible (tests, web ancien) : on retombe sur la version JS
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Champs communs d'une nouvelle ligne : `{ id, createdAt, updatedAt }`. */
export function newEntity(): BaseEntity {
  const now = nowIso();
  return { id: newId(), createdAt: now, updatedAt: now };
}
