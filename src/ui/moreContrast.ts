import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Le réglage « Augmenter le contraste » du téléphone (iPhone, ou texte très contrasté sur Android). */
export function useSystemContrast(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    const tell = (value: boolean) => {
      if (alive) setOn(value);
    };
    const asked = Platform.OS === 'ios' ? AccessibilityInfo.isDarkerSystemColorsEnabled?.() : AccessibilityInfo.isHighTextContrastEnabled?.();
    asked?.then(tell).catch(() => undefined);
    const watch = Platform.OS === 'ios' ? AccessibilityInfo.addEventListener('darkerSystemColorsChanged', tell) : AccessibilityInfo.addEventListener('highTextContrastChanged', tell);
    return () => {
      alive = false;
      watch?.remove?.();
    };
  }, []);
  return on;
}
