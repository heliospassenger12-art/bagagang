// Lien d'invitation « …/rejoindre/CODE » : garde le code et, pour un voyage chiffré, la clé (accueil et
// connexion peuvent passer avant), puis ouvre « Rejoindre un voyage ».
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { rememberInvite } from '@/features/account/rememberInvite';

export default function InviteLink() {
  const { code, k } = useLocalSearchParams<{ code?: string; k?: string }>();
  const input = typeof code === 'string' ? `rejoindre/${code}${typeof k === 'string' ? `?k=${k}` : ''}` : '';
  useEffect(() => rememberInvite(input), [input]);
  return <Redirect href={{ pathname: '/join', params: { code: typeof code === 'string' ? code : '' } }} />;
}
