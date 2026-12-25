// Routes « /tops » : les catégories, puis la liste d'une catégorie.
import { Stack } from 'expo-router/stack';

import { useTheme } from '@/ui';

export default function TopsLayout() {
  const theme = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />;
}
