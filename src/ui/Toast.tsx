import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';

import { Icon, type IconName } from './Icon';
import { motion } from './motion';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { useSafeInsets } from './useSafeInsets';

export type ToastTone = 'default' | 'success' | 'danger';

export interface ToastOptions {
  tone?: ToastTone;
  icon?: IconName;
  /** Un bouton dans le bandeau (« Annuler ») : il reste alors plus longtemps. */
  action?: { label: string; onPress: () => void };
}

export interface ToastApi {
  /** Affiche un court message en haut de l'écran pendant quelques secondes. */
  show: (message: string, options?: ToastOptions) => void;
}

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
  icon?: IconName;
  action?: ToastOptions['action'];
}

// Sans `ToastProvider` au-dessus (test, aperçu isolé), `show` ne fait rien au lieu de planter.
const NOOP_API: ToastApi = { show: () => undefined };
const ToastContext = createContext<ToastApi>(NOOP_API);

const VISIBLE_MS = 2800;
const WITH_ACTION_MS = 8000;
const HIDE_MS = 180;
/** Hauteur de la barre d'un écran (`ScreenHeader`) : le bandeau se pose dessous, jamais sur la flèche « Retour ». */
const HEADER = 48;

export interface ToastProviderProps {
  children: ReactNode;
}

/**
 * À placer une fois, tout en haut de l'app. Affiche les bandeaux de
 * confirmation (« Copié », « Élément partagé »…) demandés avec `useToast()`.
 */
export function ToastProvider({ children }: ToastProviderProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const progress = useSharedValue(0);
  const counter = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const hide = useCallback(() => {
    clearTimers();
    progress.set(withTiming(0, { duration: HIDE_MS, easing: motion.easeOut }));
    // On retire le bandeau une fois l'animation de sortie terminée.
    timers.current.push(setTimeout(() => setToast(null), HIDE_MS + 20));
  }, [clearTimers, progress]);

  const show = useCallback(
    (message: string, options?: ToastOptions) => {
      clearTimers();
      counter.current += 1;
      setToast({ id: counter.current, message, tone: options?.tone ?? 'default', icon: options?.icon, action: options?.action });
      progress.set(0);
      progress.set(withTiming(1, { duration: motion.slow, easing: motion.easeOut }));
      timers.current.push(setTimeout(hide, options?.action ? WITH_ACTION_MS : VISIBLE_MS));
      if (Platform.OS !== 'web') {
        try {
          // VoiceOver lit le message même si l'utilisateur ne regarde pas le haut de l'écran.
          AccessibilityInfo.announceForAccessibility(message);
        } catch {
          // lecteur d'écran indisponible : sans gravité
        }
      }
    },
    [clearTimers, hide, progress],
  );

  const api = useMemo<ToastApi>(() => ({ show }), [show]);

  const bannerStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (progress.get() - 1) * 16 }],
  }));

  const palette =
    toast?.tone === 'success'
      ? { background: colors.success, foreground: colors.onSuccess, icon: 'checkmark-circle' as IconName }
      : toast?.tone === 'danger'
        ? { background: colors.danger, foreground: colors.onDanger, icon: 'alert-circle' as IconName }
        : { background: colors.inverseSurface, foreground: colors.onInverseSurface, icon: undefined };
  const iconName = toast?.icon ?? palette.icon;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast ? (
        <View style={[styles.layer, { top: insets.top + HEADER + spacing.sm, paddingHorizontal: spacing.lg }]}>
          <Animated.View style={[styles.wrapper, bannerStyle]}>
            <View key={toast.id} style={[styles.banner, theme.shadow.lg, { backgroundColor: palette.background, borderRadius: radius.lg }]}>
              <Pressable
                onPress={hide}
                accessibilityRole="alert"
                accessibilityLabel={toast.message}
                accessibilityHint={t('common.ui.dismissMessage')}
                accessibilityLiveRegion="polite"
                style={[styles.words, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm }]}>
                {iconName ? <Icon name={iconName} size={20} color={palette.foreground} /> : null}
                <Text variant="subhead" weight="semibold" numberOfLines={3} style={[styles.message, { color: palette.foreground }]}>
                  {toast.message}
                </Text>
              </Pressable>
              {toast.action ? (
                <Pressable
                  onPress={() => {
                    hide();
                    toast.action?.onPress();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={toast.action.label}
                  style={[styles.action, { paddingHorizontal: spacing.lg }]}
                  testID="toast-action">
                  <Text variant="subhead" weight="bold" style={{ color: palette.foreground, textDecorationLine: 'underline' }}>
                    {toast.action.label}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

/** `const toast = useToast(); toast.show('Copié', { tone: 'success' });` */
export function useToast(): ToastApi {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  // `box-none` : seule la bannière capte le toucher, le reste de l'écran reste utilisable.
  layer: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100, pointerEvents: 'box-none' },
  wrapper: { maxWidth: 480, alignSelf: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  words: { flexDirection: 'row', alignItems: 'center', minHeight: 44, flexShrink: 1 },
  action: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  message: { flexShrink: 1 },
});
