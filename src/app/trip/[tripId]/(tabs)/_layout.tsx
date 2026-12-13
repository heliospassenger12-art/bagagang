import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import { useRows } from '@/data/db';
import { useTripIdParam } from '@/data/hooks';
import { useCurrentUserId } from '@/data/session';
import { unreadCount } from '@/domain/chat';
import { t } from '@/i18n';
import { hairline, Icon, useSafeInsets, useTheme, type IconName } from '@/ui';

/** Icône d'onglet : pleine quand l'onglet est actif, en contour sinon (habitude iOS). */
function tabIcon(active: IconName, inactive: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    // La barre d'onglets fournit toujours une couleur du thème (texte) ; le reste est une sécurité de typage.
    return <Icon name={focused ? active : inactive} size={24} color={typeof color === 'string' ? color : undefined} />;
  }
  return TabIcon;
}

/**
 * Les cinq onglets d'un voyage. Chaque fichier voisin (`index`, `lists`,
 * `expenses`, `albums`, `chat`) est le contenu d'un onglet.
 */
export default function TripTabsLayout() {
  const theme = useTheme();
  const insets = useSafeInsets();
  const tripId = useTripIdParam();
  const currentUserId = useCurrentUserId();
  const { colors } = theme;

  // Pastille de messages non lus sur l'onglet Chat.
  const messages = useRows('messages', (message) => message.tripId === tripId, [tripId]);
  const unread = currentUserId ? unreadCount(messages, currentUserId) : 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: hairline,
          // Hauteur confortable + marge de la barre du bas de l'iPhone (la barre gère elle-même cette marge).
          height: 58 + insets.bottom,
        },
        tabBarItemStyle: { paddingTop: 7 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: t('trip.tabs.overview'), tabBarIcon: tabIcon('airplane', 'airplane-outline') }}
      />
      <Tabs.Screen
        name="lists"
        options={{ title: t('trip.tabs.lists'), tabBarIcon: tabIcon('checkbox', 'checkbox-outline') }}
      />
      <Tabs.Screen
        name="expenses"
        options={{ title: t('trip.tabs.expenses'), tabBarIcon: tabIcon('wallet', 'wallet-outline') }}
      />
      <Tabs.Screen
        name="albums"
        options={{ title: t('trip.tabs.albums'), tabBarIcon: tabIcon('images', 'images-outline') }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t('trip.tabs.chat'),
          tabBarIcon: tabIcon('chatbubbles', 'chatbubbles-outline'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
        }}
      />
    </Tabs>
  );
}
