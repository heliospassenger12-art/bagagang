import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { t } from '@/i18n';
import { BrandTitle, Button, PressableScale, Screen, Text, useSafeInsets, useTheme } from '@/ui';

import { StartArt, type StartArtKey } from './StartArt';

type TourPage = Exclude<StartArtKey, 'ideas'>;

const PAGES: readonly TourPage[] = ['organize', 'import', 'swipe', 'program', 'private'];

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** « Découvrir l'app en 1 minute » : cinq pages, une idée par page. Ouvert à la première ouverture et depuis « Mon compte ». */
export function TutorialScreen() {
  const { colors, spacing, radius } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeInsets();
  const reduced = useReducedMotion();
  const scroller = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  // Pages à la hauteur disponible : le contenu se centre au lieu de coller en haut.
  const [pageHeight, setPageHeight] = useState(0);
  const last = page === PAGES.length - 1;
  const artHeight = Math.min(340, Math.round(height * 0.4));

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== page && next >= 0 && next < PAGES.length) setPage(next);
  };

  return (
    <Screen
      padded={false}
      edges={['bottom']}
      footer={
        <Button
          title={t(last ? 'onboarding.tour.done' : 'onboarding.tour.next')}
          variant="accent"
          size="lg"
          fullWidth
          onPress={() => (last ? leave() : scroller.current?.scrollTo({ x: (page + 1) * width, animated: !reduced }))}
          testID="tutorial-next"
        />
      }
      testID="tutorial">
      <View style={[styles.bar, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg }]}>
        <View accessible accessibilityRole="image" accessibilityLabel={t('onboarding.tour.pageA11y', { page: page + 1, total: PAGES.length })} style={[styles.dots, { gap: spacing.xs }]} testID="tutorial-dots">
          {PAGES.map((art, index) => (
            <View key={art} style={{ width: index === page ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: index === page ? colors.primary : colors.border }} />
          ))}
        </View>
        <PressableScale onPress={leave} accessibilityRole="button" style={styles.skip} testID="tutorial-skip">
          <Text variant="callout" weight="semibold" tone="primary">
            {t('onboarding.tour.skip')}
          </Text>
        </PressableScale>
      </View>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.flex}
        onLayout={({ nativeEvent }) => setPageHeight(nativeEvent.layout.height)}>
        {PAGES.map((art, index) => (
          // Une seule page à la fois pour VoiceOver, sinon il lirait les cinq à la suite.
          <View
            key={art}
            accessibilityElementsHidden={index !== page}
            importantForAccessibility={index === page ? 'auto' : 'no-hide-descendants'}
            style={[styles.page, { width, minHeight: pageHeight, paddingHorizontal: spacing.xl, gap: spacing.xl }]}
            testID={`tutorial-page-${art}`}>
            <View style={[styles.art, { borderRadius: radius.xl }]}>
              <StartArt art={art} height={artHeight} />
            </View>
            <View style={{ gap: spacing.sm }}>
              <BrandTitle size={28} color={colors.text}>
                {t(`onboarding.tour.pages.${art}.title`)}
              </BrandTitle>
              <Text tone="secondary">{t(`onboarding.tour.pages.${art}.text`)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dots: { flexDirection: 'row', alignItems: 'center' },
  skip: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  page: { justifyContent: 'center' },
  art: { overflow: 'hidden' },
});
