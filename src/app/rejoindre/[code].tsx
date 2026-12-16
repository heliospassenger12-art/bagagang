// Lien d'invitation « …/rejoindre/CODE » : garde le code (accueil et connexion peuvent passer avant),
// puis ouvre « Rejoindre un voyage ».
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { syncState } from '@/data/syncState';
import { parseInviteCode } from '@/domain/sync';

export default function InviteLink() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const parsed = typeof code === 'string' ? parseInviteCode(code) : null;
  useEffect(() => {
    if (parsed) syncState.set({ pendingInviteCode: parsed });
  }, [parsed]);
  return <Redirect href={{ pathname: '/join', params: { code: parsed ?? '' } }} />;
}
