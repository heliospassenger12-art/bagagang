// Routes « /trails » : les quatre genres, leurs listes, puis un itinéraire.
import { Stack } from 'expo-router/stack';

import { useTheme } from '@/ui';

export default function TrailsLayout() {
  const theme = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />;
}
