import { useState } from 'react';
import { Platform, View } from 'react-native';

import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Button, Text, useTheme } from '@/ui';

export interface MapAppButtonsProps {
  appleUrl: string | null;
  googleUrl: string | null;
  /** Bouton mis en avant. Par défaut : Plans sur iPhone, Google Maps ailleurs. */
  primary?: 'apple' | 'google';
  /** Le lien s'est ouvert : la feuille peut se refermer. */
  onOpened: () => void;
  /** Préfixe des testID (`<prefix>-apple`, `<prefix>-google`). */
  testID: string;
}

/**
 * Les deux boutons « Ouvrir dans Plans » / « Ouvrir dans Google Maps ».
 * Si rien ne s'ouvre, l'explication s'affiche ICI : un toast passerait sous la feuille.
 */
export function MapAppButtons({ appleUrl, googleUrl, primary, onOpened, testID }: MapAppButtonsProps) {
  const { spacing } = useTheme();
  const [failed, setFailed] = useState(false);
  const first = primary ?? (Platform.OS === 'ios' ? 'apple' : 'google');

  const open = async (url: string | null) => {
    setFailed(false);
    if (await openMapLink(url)) {
      haptics.light();
      onOpened();
    } else {
      haptics.warning();
      setFailed(true);
    }
  };

  const apple = (
    <Button
      key="apple"
      title={t('itinerary.links.apple')}
      icon="map-outline"
      variant={first === 'apple' ? 'primary' : 'secondary'}
      onPress={() => void open(appleUrl)}
      disabled={!appleUrl}
      fullWidth
      testID={`${testID}-apple`}
    />
  );
  const google = (
    <Button
      key="google"
      title={t('itinerary.links.google')}
      icon="navigate-outline"
      variant={first === 'google' ? 'primary' : 'secondary'}
      onPress={() => void open(googleUrl)}
      disabled={!googleUrl}
      fullWidth
      testID={`${testID}-google`}
    />
  );

  return (
    <View style={{ gap: spacing.sm }}>
      {first === 'apple' ? [apple, google] : [google, apple]}
      {failed ? (
        <Text variant="footnote" tone="danger" accessibilityRole="alert" testID={`${testID}-failed`}>
          {t('itinerary.links.failed')}
        </Text>
      ) : null}
    </View>
  );
}
