// Routes « /ideas » : le monde, un pays, une ville.
import { Stack } from 'expo-router/stack';

import { useTheme } from '@/ui';

export default function IdeasLayout() {
  const theme = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />;
}
