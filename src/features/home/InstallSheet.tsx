import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { hasLuggage } from '@/services/luggage';
import { isPlainSafari, type InstallGuide } from '@/services/webApp';
import { Sheet, Text, useTheme } from '@/ui';

import { LuggageInfo } from './LuggageInfo';
import { PackTrips } from './PackTrips';

export interface InstallSheetProps {
  guide: InstallGuide;
  visible: boolean;
  onClose: () => void;
  onClosed?: () => void;
}

/** Site ouvert dans le navigateur d'un téléphone : comment poser BagaGang sur l'écran d'accueil, et y emporter ses voyages. */
export function InstallSheet({ guide, visible, onClose, onClosed }: InstallSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} onClosed={onClosed} title={t('home.install.title')} scroll testID="install-sheet">
      <Steps guide={guide} />
    </Sheet>
  );
}

function Steps({ guide }: { guide: InstallGuide }) {
  const { colors, spacing } = useTheme();
  // Sur Android, l'appli installée retrouve ce que le navigateur a gardé : seul l'iPhone lui donne une mémoire à part.
  const [carrying] = useState(() => guide === 'iphone' && hasLuggage());
  const [safari] = useState(() => guide === 'iphone' && isPlainSafari());
  const steps: ReactNode[] = [
    ...(carrying ? [<PackTrips key="pack" />] : []),
    t(`home.install.${guide}.one`),
    t(`home.install.${guide}.two`),
    t(carrying ? 'home.install.resume' : 'home.install.open'),
  ];
  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
      {safari ? <Text testID="install-warning">{t('home.install.safari')}</Text> : null}
      {steps.map((step, index) => (
        <View key={index} style={[styles.step, { gap: spacing.md }]}>
          <View style={[styles.number, { backgroundColor: colors.primary }]}>
            <Text variant="headline" style={{ color: colors.onPrimary }}>
              {index + 1}
            </Text>
          </View>
          {typeof step === 'string' ? <Text style={styles.words}>{step}</Text> : <View style={styles.words}>{step}</View>}
        </View>
      ))}
      {carrying ? <LuggageInfo /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center' },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
});
