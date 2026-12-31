import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';

import { OnBand } from './bandContext';
import { BrandTitle } from './BrandText';
import { IconButton } from './IconButton';
import { motion } from './motion';
import { hairline } from './theme';
import { useTheme } from './ThemeProvider';
import { useBackCloses } from './useBackCloses';
import { useFreshTouch } from './useFreshTouch';
import { useSafeInsets } from './useSafeInsets';

export interface SheetProps {
  visible: boolean;
  /** Appelé quand l'utilisateur veut fermer (voile, croix, bouton retour Android). À vous de passer `visible` à `false`. */
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  /** Zone fixe sous le titre, au-dessus du contenu qui défile (barre de recherche). */
  top?: ReactNode;
  /** Toujours à sa plus grande hauteur : elle ne saute pas quand son contenu change (résultats d'une recherche). */
  tall?: boolean;
  /** Contenu défilant, pour les contenus qui peuvent dépasser la hauteur disponible. */
  scroll?: boolean;
  /** Zone fixe en bas de la feuille (bouton de validation). */
  footer?: ReactNode;
  /** Marge latérale de 16 pt autour du contenu (par défaut `true`). */
  padded?: boolean;
  /**
   * Appelé une fois la feuille réellement disparue. À utiliser pour enchaîner
   * sur une autre feuille ou une alerte : iOS refuse d'en ouvrir une pendant
   * qu'une autre se ferme.
   */
  onClosed?: () => void;
  testID?: string;
}

const OPEN_MS = 280;
const CLOSE_MS = 200;

/**
 * Feuille qui monte du bas de l'écran (choix, formulaire court).
 * Laisser le composant toujours présent dans l'écran et piloter `visible` :
 * c'est ce qui permet l'animation de fermeture.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  top,
  tall = false,
  scroll = false,
  footer,
  padded = true,
  onClosed,
  testID,
}: SheetProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeInsets();
  const { height: windowHeight } = useWindowDimensions();

  // `mounted` reste vrai un court instant après `visible = false`, le temps de l'animation de sortie.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  useBackCloses(visible, onClose);
  useFreshTouch(visible);
  const progress = useSharedValue(0);
  const panelHeight = useSharedValue(windowHeight);

  // On garde la dernière version de `onClosed` sans relancer l'animation quand elle change.
  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);
  const closedPending = useRef(false);
  const fireClosed = useCallback(() => {
    if (!closedPending.current) return;
    closedPending.current = false;
    onClosedRef.current?.();
  }, []);

  // Vrai entre l'ouverture et la fin de la fermeture : évite de « fermer » une feuille jamais ouverte.
  const wasOpened = useRef(false);
  useEffect(() => {
    if (visible) {
      // Sur iPhone, le clavier déjà ouvert resterait PAR-DESSUS la feuille et la cacherait :
      // on le range d'abord. Un champ placé dans la feuille (autoFocus) le rouvrira pour lui.
      Keyboard.dismiss();
      wasOpened.current = true;
      closedPending.current = false;
      progress.set(withTiming(1, { duration: OPEN_MS, easing: motion.easeSheet }));
      return undefined;
    }
    if (!wasOpened.current) return undefined;
    progress.set(withTiming(0, { duration: CLOSE_MS, easing: motion.easeOut }));
    let fallback: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      wasOpened.current = false;
      closedPending.current = true;
      setMounted(false);
      // iOS prévient par `onDismiss` quand la fenêtre a vraiment disparu ; ce délai sert de
      // filet de sécurité et de signal sur Android et le web.
      fallback = setTimeout(fireClosed, Platform.OS === 'ios' ? 600 : 40);
    }, CLOSE_MS + 10);
    return () => {
      clearTimeout(timer);
      if (fallback) clearTimeout(fallback);
    };
  }, [visible, progress, fireClosed]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * panelHeight.get() }],
  }));

  const onPanelLayout = (event: LayoutChangeEvent) => {
    panelHeight.set(event.nativeEvent.layout.height);
  };

  // 90 % de l'écran au maximum, sans jamais passer sous l'encoche.
  const maxHeight = Math.min(windowHeight * 0.9, windowHeight - insets.top - spacing.sm);
  const horizontal = padded ? spacing.lg : 0;
  const bottomSpace = Math.max(insets.bottom, spacing.lg);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onDismiss={fireClosed}>
      {/* Une feuille ouverte depuis un bandeau en couleur n'est plus sur le bandeau. */}
      <OnBand.Provider value={false}>
      <View style={styles.root} testID={testID}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          />
        </Animated.View>
        <KeyboardAvoidingView behavior="padding" style={styles.avoider}>
          <Animated.View
            onLayout={onPanelLayout}
            accessibilityViewIsModal
            style={[
              styles.panel,
              {
                maxHeight,
                height: tall ? maxHeight : undefined,
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                borderColor: colors.border,
                borderTopWidth: theme.dark ? hairline : 0,
              },
              panelStyle,
            ]}>
            <View style={[styles.grabber, { backgroundColor: colors.border, marginTop: spacing.sm }]} />
            {title ? (
              <View
                style={[
                  styles.header,
                  { paddingLeft: spacing.lg, paddingRight: spacing.md, paddingTop: spacing.sm, gap: spacing.md },
                ]}>
                <BrandTitle size={23} color={colors.text} numberOfLines={2} style={styles.title}>
                  {title}
                </BrandTitle>
                <IconButton icon="close" size="sm" filled onPress={onClose} accessibilityLabel={t('common.close')} />
              </View>
            ) : null}
            {top ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>{top}</View> : null}
            {scroll ? (
              <ScrollView
                style={[styles.scroll, tall && styles.fill]}
                contentContainerStyle={{
                  paddingHorizontal: horizontal,
                  paddingTop: spacing.md,
                  paddingBottom: footer ? spacing.md : bottomSpace,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                {children}
              </ScrollView>
            ) : (
              <View
                style={[
                  styles.content,
                  {
                    paddingHorizontal: horizontal,
                    paddingTop: spacing.md,
                    paddingBottom: footer ? spacing.md : bottomSpace,
                  },
                ]}>
                {children}
              </View>
            )}
            {footer ? (
              <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottomSpace }}>
                {footer}
              </View>
            ) : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
      </OnBand.Provider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // `box-none` : un toucher à côté de la feuille traverse cette zone et atteint le voile (qui ferme).
  avoider: { flex: 1, justifyContent: 'flex-end', pointerEvents: 'box-none' },
  panel: { flexShrink: 1, overflow: 'hidden' },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3 },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  fill: { flexGrow: 1 },
  content: { flexShrink: 1 },
});
