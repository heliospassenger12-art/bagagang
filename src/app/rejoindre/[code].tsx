// Lien d'invitation « bagagang://rejoindre/CODE » : ouvre « Rejoindre un voyage » avec le code.
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function InviteLink() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <Redirect href={{ pathname: '/join', params: { code: typeof code === 'string' ? code : '' } }} />;
}
