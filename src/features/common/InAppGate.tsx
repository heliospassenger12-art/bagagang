import { useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { t } from '@/i18n';
import { copyEntryLink, openedInApp, openOutside } from '@/services/webApp';
import { Button, KineticTitle, Rays, Text, useBarColor, useSafeInsets, useToast } from '@/ui';
import { brand } from '@/ui/brand';

/**
 * Site ouvert dans le mini-navigateur de TikTok, Instagram… (`openedInApp`) : on propose de continuer dans le vrai, avant
 * d'y créer quoi que ce soit. Ne revient plus une fois un voyage créé là. Nulle part ailleurs, et jamais dans l'app.
 */
export function InAppGate() {
  const [where] = useState(openedInApp);
  const [staying, setStaying] = useState(false);
  const trips = useRows('trips', () => true, []);
  if (!where || staying || trips.length > 0) return null;
  return <Gate where={where} onStay={() => setStaying(true)} />;
}

function Gate({ where, onStay }: { where: NonNullable<ReturnType<typeof openedInApp>>; onStay: () => void }) {
  const insets = useSafeInsets();
  const toast = useToast();
  const { width, height } = useWindowDimensions();
  const { app, system } = where;
  const scene = Math.min(width, height * 0.42);
  useBarColor(brand.colors.soleil, true);

  const copy = async () => {
    const done = await copyEntryLink();
    toast.show(t(done ? 'common.inApp.copied' : 'common.inApp.copyFailed'), { tone: done ? 'success' : 'danger' });
  };

  return (
    <View style={styles.root} accessibilityViewIsModal testID="in-app-gate">
      <View style={[styles.scene, { height: scene + insets.top }]}>
        <View style={styles.rays}>
          <Rays size={Math.max(width, scene) * 1.7} color={brand.colors.creme} strength={0.9} />
        </View>
        <Image source={require('@/assets/images/start/organize-gens.webp')} resizeMode="contain" style={{ width: scene * 0.86, height: scene * 0.94 }} />
      </View>
      <ScrollView style={styles.card} contentContainerStyle={[styles.words, { paddingBottom: insets.bottom + 20 }]}>
        <KineticTitle size={30} color={brand.colors.nuit} align="center">
          {t(`common.inApp.${system}.title`)}
        </KineticTitle>
        <Text align="center" style={styles.ink}>
          {t('common.inApp.why', { app })}
        </Text>
        <Button title={t(`common.inApp.${system}.open`)} variant="accent" size="lg" icon="open-outline" onPress={() => openOutside(where)} fullWidth testID="in-app-open" />
        <Text variant="footnote" align="center" style={styles.ink}>
          {t('common.inApp.help', { app })}
        </Text>
        <Button title={t('common.inApp.copy')} variant="tonal" icon="copy-outline" onPress={() => void copy()} fullWidth testID="in-app-copy" />
        <Button title={t('common.inApp.stay')} variant="ghost" size="sm" onPress={onStay} testID="in-app-stay" />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: brand.colors.soleil },
  scene: { alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  rays: { position: 'absolute', alignSelf: 'center' },
  card: { flex: 1, backgroundColor: brand.colors.creme, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  words: { padding: 24, gap: 16, alignItems: 'center' },
  ink: { color: brand.colors.nuit },
});
