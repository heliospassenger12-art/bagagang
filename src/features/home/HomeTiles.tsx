import { router } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { installGuide, isInstalledSite, onIphone } from '@/services/webApp';
import { homeColors, StickerTile, StickerTiles, type StickerTileProps } from '@/ui';

import { InstallSheet } from './InstallSheet';
import { useResumeTrips } from './useResumeTrips';

export interface HomeTilesProps {
  hasTrips: boolean;
  /** L'exemple, seulement avant le premier voyage. */
  onExample: (() => void) | null;
  loadingExample: boolean;
}

/** Le reste de l'accueil, en grandes tuiles comme dans Explorer : installer l'appli (ou reprendre ses voyages), rejoindre un ami, l'exemple, les tops, le globe. */
export function HomeTiles({ hasTrips, onExample, loadingExample }: HomeTilesProps) {
  const [guide] = useState(installGuide);
  const [installing, setInstalling] = useState(false);
  // L'icône d'un iPhone, encore vide : les voyages sont peut-être restés dans Safari.
  const [icon] = useState(() => onIphone() && isInstalledSite());
  const resume = useResumeTrips();
  const tiles: StickerTileProps[] = [
    ...(guide
      ? [
          {
            label: t('home.install.title'),
            hint: t(guide === 'iphone' && !hasTrips ? 'home.install.hintBefore' : 'home.install.hint'),
            colors: homeColors.install,
            children: <AppIcon />,
            onPress: () => setInstalling(true),
            testID: 'open-install',
          },
        ]
      : []),
    ...(icon && !hasTrips
      ? [
          {
            label: resume.title,
            hint: t('home.resume.hint'),
            colors: homeColors.install,
            sticker: 'trunk' as const,
            onPress: resume.start,
            disabled: resume.busy,
            testID: 'open-resume',
          },
        ]
      : []),
    {
      label: t('account.join.entry'),
      accessibilityLabel: t('account.join.entryA11y'),
      colors: homeColors.join,
      sticker: 'crew',
      onPress: () => router.push('/join'),
      testID: 'open-join',
    },
    ...(onExample
      ? [
          {
            label: t('home.example'),
            accessibilityLabel: `${t('home.example')}. ${t('home.exampleHint')}`,
            colors: homeColors.example,
            sticker: 'scooter' as const,
            onPress: onExample,
            disabled: loadingExample,
            testID: 'load-demo',
          },
        ]
      : []),
    {
      label: t('tops.entry'),
      accessibilityLabel: `${t('tops.entry')}. ${t('tops.entryHint')}`,
      colors: homeColors.tops,
      sticker: 'sunsetIsle',
      onPress: () => router.push('/tops'),
      testID: 'open-tops',
    },
    {
      label: t('globe.title'),
      accessibilityLabel: t('globe.entryA11y'),
      colors: homeColors.globe,
      sticker: 'worldGlobe',
      onPress: () => router.push('/globe'),
      testID: 'open-globe',
    },
  ];
  return (
    <>
      <StickerTiles>
        {tiles.map((tile, index) => (
          <StickerTile key={tile.testID} {...tile} tall={!hasTrips} wide={index === 0 && tiles.length % 2 === 1} />
        ))}
      </StickerTiles>
      {guide ? <InstallSheet guide={guide} visible={installing} onClose={() => setInstalling(false)} /> : null}
      {icon ? resume.sheet : null}
    </>
  );
}

/** L'icône de l'app, telle qu'elle sera sur l'écran d'accueil du téléphone. */
function AppIcon() {
  return (
    <View style={styles.middle}>
      <Image source={require('@/assets/images/icon.png')} style={styles.icon} accessible={false} accessibilityIgnoresInvertColors />
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 88, height: 88, borderRadius: 20, transform: [{ rotate: '5deg' }] },
});
