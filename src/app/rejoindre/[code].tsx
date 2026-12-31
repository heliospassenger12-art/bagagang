// Lien d'invitation « …/rejoindre/CODE » : garde le code, l'annonce du voyage et, s'il est chiffré, sa clé (accueil et
// connexion peuvent passer avant), puis ouvre « Rejoindre un voyage ».
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { isBrokenInvite, joinHref, noteBrokenInvite, rememberInvite } from '@/features/account/rememberInvite';

export default function InviteLink() {
  const { code, k, i } = useLocalSearchParams<{ code?: string; k?: string; i?: string }>();
  // Sur le site, clé et annonce sont après le « # » : elles ont été lues au chargement (`inviteKey.ts`).
  const tail = [typeof i === 'string' && `i=${i}`, typeof k === 'string' && `k=${k}`].filter(Boolean).join('&');
  const input = typeof code === 'string' ? `rejoindre/${code}${tail ? `?${tail}` : ''}` : '';
  // Abîmé (code illisible, clé coupée) : c'est dit tout de suite, sans demander d'e-mail pour rien.
  const broken = isBrokenInvite(input);
  useEffect(() => {
    if (broken) noteBrokenInvite(true);
    else rememberInvite(input);
  }, [input, broken]);
  return <Redirect href={joinHref(broken || typeof code !== 'string' ? null : code)} />;
}
