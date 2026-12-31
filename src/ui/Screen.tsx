import { isValidElement, type ReactNode, type RefObject } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { Edge } from 'react-native-safe-area-context';

import { HeaderEdges } from './bandContext';
import { KEYBOARD_DISMISS } from './keyboard';
import { hairline } from './theme';
import { useTheme } from './ThemeProvider';
import { useSafeInsets } from './useSafeInsets';

export type ScreenEdge = Edge;

export interface ScreenProps {
  children?: ReactNode;
  /** Contenu défilant (par défaut `false`). Laisser `false` si l'écran contient déjà une liste. */
  scroll?: boolean;
  /** Change avec le volet affiché : le défilement repart du haut (l'en-tête, lui, ne bouge pas). */
  scrollKey?: string;
  /** Pour faire défiler depuis l'écran (montrer ce qu'on vient de déplier). */
  scrollRef?: RefObject<ScrollViewInstance | null>;
  /** Marge gauche/droite de 16 pt autour du contenu (par défaut `true`). */
  padded?: boolean;
  /**
   * Bords où l'on évite l'encoche et la barre du bas (par défaut `['top', 'bottom']`).
   * Dans un écran à onglets, passer `['top']` : la barre d'onglets gère déjà le bas.
   */
  edges?: readonly ScreenEdge[];
  /** Remonte le contenu quand le clavier s'ouvre (écrans avec champs de saisie). */
  keyboardAvoiding?: boolean;
  /** En-tête fixe au-dessus du contenu (souvent un `ScreenHeader`), toujours avec marge latérale. `large` : il défile avec la page. */
  header?: ReactNode;
  /** Zone collée en bas de l'écran (bouton principal, barre de saisie). */
  footer?: ReactNode;
  /**
   * Éléments flottants posés par-dessus le contenu, en général un `Fab`.
   * Indispensable avec `scroll` : placé parmi les enfants, le bouton défilerait avec le contenu.
   */
  floating?: ReactNode;
  /** Style de la zone de contenu. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Cadre commun de tous les écrans : fond du thème, marges de sécurité de
 * l'iPhone, défilement et clavier. Les écrans masquent l'en-tête natif et
 * placent un `ScreenHeader` dans `header` (fixe) ou en premier enfant (défile).
 */
export function Screen({
  children,
  scroll = false,
  scrollKey,
  scrollRef,
  padded = true,
  edges = ['top', 'bottom'],
  keyboardAvoiding = false,
  header,
  footer,
  floating,
  contentContainerStyle,
  style,
  testID,
}: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeInsets();
  const { colors, spacing } = theme;

  const top = edges.includes('top') ? insets.top : 0;
  const bottom = edges.includes('bottom') ? insets.bottom : 0;
  const left = edges.includes('left') ? insets.left : 0;
  const right = edges.includes('right') ? insets.right : 0;
  const horizontal = padded ? spacing.lg : 0;

  // Un grand en-tête prend de la place : il part avec la page quand on descend.
  const rolls = scroll && isValidElement<{ large?: boolean }>(header) && header.props.large === true;
  const headed = (inside: number) => (
    <HeaderEdges.Provider value={{ top, side: spacing.lg }}>
      <View style={{ paddingHorizontal: spacing.lg, marginHorizontal: -inside }}>{header}</View>
    </HeaderEdges.Provider>
  );

  // Avec un pied de page, c'est lui qui porte la marge du bas.
  const contentPadding: ViewStyle = {
    paddingHorizontal: horizontal,
    // Un peu d'air sous le bandeau en couleur.
    paddingTop: rolls ? top : header ? spacing.md : 0,
    paddingBottom: footer ? spacing.lg : bottom + (scroll ? spacing.xl : 0),
  };

  const body = scroll ? (
    <ScrollView
      key={scrollKey}
      ref={scrollRef}
      style={styles.flex}
      contentContainerStyle={[styles.scrollContent, contentPadding, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={KEYBOARD_DISMISS}
      showsVerticalScrollIndicator={false}>
      {rolls ? <View style={{ marginBottom: spacing.md }}>{headed(horizontal)}</View> : null}
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentPadding, contentContainerStyle]}>{children}</View>
  );

  const content = (
    <>
      {header && !rolls ? headed(0) : null}
      {body}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: Math.max(bottom, spacing.md),
            },
          ]}>
          {footer}
        </View>
      ) : null}
    </>
  );

  return (
    <View
      testID={testID}
      style={[
        styles.flex,
        { backgroundColor: colors.background, paddingTop: rolls ? 0 : top, paddingLeft: left, paddingRight: right },
        style,
      ]}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
      {floating}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  footer: { borderTopWidth: hairline },
});
