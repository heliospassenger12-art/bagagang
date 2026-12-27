// Routes « /inspiration » : « Où partir ? » (envies, destinations une par une, mes idées de voyage).
import { Stack } from 'expo-router/stack';

import { useTheme } from '@/ui';

export default function InspirationLayout() {
  const theme = useTheme();
  return <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: theme.colors.background } }} />;
}
