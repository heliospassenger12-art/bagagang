import { Tabs } from "expo-router/js-tabs";
import type { ColorValue } from "react-native";

import { TripIdProvider, useTripIdParam } from "@/data/hooks";
import { useMessageSound, useUnreadCount } from "@/features/chat/useUnreadCount";
import { t } from "@/i18n";
import { hairline, Icon, useSafeInsets, useTheme, type IconName } from "@/ui";

/** Icône d'onglet : pleine quand l'onglet est actif, en contour sinon (habitude iOS). */
function tabIcon(active: IconName, inactive: IconName) {
  function TabIcon({
    color,
    focused,
  }: {
    color: ColorValue;
    focused: boolean;
  }) {
    // La barre d'onglets fournit toujours une couleur du thème (texte) ; le reste est une sécurité de typage.
    return (
      <Icon
        name={focused ? active : inactive}
        size={24}
        color={typeof color === "string" ? color : undefined}
      />
    );
  }
  return TabIcon;
}

/**
 * Les cinq onglets d'un voyage : Voyage (`index`), Programme (`planning`), Explorer (`discover`),
 * Dépenses (`expenses`), Groupe (`chat`). Tout le reste s'ouvre depuis la page Voyage.
 */
export default function TripTabsLayout() {
  const theme = useTheme();
  const insets = useSafeInsets();
  const tripId = useTripIdParam();
  const { colors } = theme;

  // Pastille de messages non lus sur l'onglet Groupe.
  const unread = useUnreadCount(tripId);
  useMessageSound(unread);

  return (
    // Un onglet ouvert depuis la barre ne reçoit pas le `tripId` du routeur : on le lui transmet ici.
    <TripIdProvider>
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
            height: 64 + insets.bottom,
          },
          tabBarItemStyle: { paddingTop: 7 },
          tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontWeight: "600" },
          tabBarBadgeStyle: {
            backgroundColor: colors.accent,
            color: colors.onAccent,
          },
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("trip.tabs.overview"),
            tabBarIcon: tabIcon("airplane", "airplane-outline"),
          }}
        />
        <Tabs.Screen
          name="planning"
          options={{
            title: t("trip.tabs.program"),
            tabBarIcon: tabIcon("calendar", "calendar-outline"),
          }}
        />
        <Tabs.Screen
          name="discover"
          options={{
            title: t("trip.tabs.explore"),
            tabBarIcon: tabIcon("compass", "compass-outline"),
          }}
        />
        <Tabs.Screen
          name="expenses"
          options={{
            title: t("trip.tabs.expenses"),
            tabBarIcon: tabIcon("wallet", "wallet-outline"),
          }}
        />
        <Tabs.Screen
          name="chat"
          options={{
            title: t("trip.tabs.group"),
            tabBarIcon: tabIcon("chatbubbles", "chatbubbles-outline"),
            tabBarBadge:
              unread > 0 ? (unread > 99 ? "99+" : unread) : undefined,
          }}
        />
      </Tabs>
    </TripIdProvider>
  );
}
