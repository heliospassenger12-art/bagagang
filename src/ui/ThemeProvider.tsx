import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSession } from '@/data/session';

import { useBaseBarColor } from './barColor';
import { useSystemContrast } from './moreContrast';
import { contrastDarkTheme, contrastLightTheme, darkTheme, lightTheme, type Theme } from './theme';

const ThemeContext = createContext<Theme>(lightTheme);

export interface AppThemeProviderProps {
  children: ReactNode;
}

/**
 * Fournit le thème à toute l'app. Par défaut on suit le réglage du téléphone
 * (clair / sombre) ; la préférence choisie dans les réglages d'Escale
 * (`themePreference`) passe devant.
 */
export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const systemScheme = useColorScheme();
  const preference = useSession((state) => state.themePreference);
  const scheme = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const systemContrast = useSystemContrast();
  const more = useSession((state) => state.moreContrast === true) || systemContrast;
  const theme = scheme === 'dark' ? (more ? contrastDarkTheme : darkTheme) : more ? contrastLightTheme : lightTheme;
  useBaseBarColor(theme.colors.background);

  return (
    <ThemeContext.Provider value={theme}>
      {/* L'heure et la batterie doivent rester lisibles quand le thème choisi diffère de celui du téléphone. */}
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {children}
    </ThemeContext.Provider>
  );
}

/** Thème courant. Sans `AppThemeProvider` au-dessus, renvoie le thème clair. */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/**
 * Convertit notre thème au format attendu par la navigation (Expo Router) :
 * `<ThemeProvider value={navigationTheme(theme)}>`. Évite un flash blanc
 * entre deux écrans en mode sombre.
 */
export function navigationTheme(theme: Theme): NavigationTheme {
  const base = theme.dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: theme.dark,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.accent,
    },
  };
}
