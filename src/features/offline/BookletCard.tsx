import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import {
  printTripBooklet,
  shareTripBooklet,
  type BookletOutcome,
  type BookletScope,
} from '@/services/tripBooklet';
import { Button, Card, Icon, SegmentedControl, Text, useTheme, type SegmentedOption } from '@/ui';

import { bookletLabels } from './bookletLabels';

export interface BookletCardProps {
  tripId: ID;
  /** Identité affichée : le carnet ne contient que ce qu'elle voit. */
  viewerId: ID;
  /** Prénom à citer quand on regarde l'app à la place de quelqu'un d'autre ; absent = soi-même. */
  viewerNameIfOther?: string;
}

interface Status {
  tone: 'success' | 'danger' | 'secondary';
  text: string;
}

type Action = 'share' | 'print';

/** Phrase à afficher après une tentative ; `null` quand il n'y a rien à dire (fenêtre refermée). */
function statusFor(outcome: BookletOutcome): Status | null {
  switch (outcome.status) {
    case 'shared':
      return { tone: 'success', text: t('offline.booklet.shared') };
    case 'printed':
      return { tone: 'success', text: t('offline.booklet.printed') };
    case 'opened':
      return { tone: 'secondary', text: t('offline.booklet.openedInBrowser') };
    case 'unavailable':
      return {
        tone: 'danger',
        text: t(Platform.OS === 'web' ? 'offline.booklet.blocked' : 'offline.booklet.unavailable'),
      };
    case 'error':
      return { tone: 'danger', text: t('offline.booklet.failed') };
    default:
      return null;
  }
}

/**
 * Carte « Carnet de voyage (PDF) » : choix du contenu (tout ce que je vois / seulement le groupe),
 * puis partage ou impression. Le PDF est fabriqué sur le téléphone, sans réseau.
 */
export function BookletCard({ tripId, viewerId, viewerNameIfOther }: BookletCardProps) {
  const { colors, spacing, radius } = useTheme();
  const [scope, setScope] = useState<BookletScope>('mine');
  const [running, setRunning] = useState<Action | null>(null);
  const [status, setStatus] = useState<Status | null>(null);

  const options: SegmentedOption<BookletScope>[] = [
    { value: 'mine', label: t('offline.booklet.scopeMine'), icon: 'lock-closed-outline' },
    { value: 'group', label: t('offline.booklet.scopeGroup'), icon: 'people-outline' },
  ];

  let scopeHint = t('offline.booklet.scopeGroupHint');
  if (scope === 'mine') {
    scopeHint = viewerNameIfOther
      ? t('offline.booklet.scopeMineHintAs', { name: viewerNameIfOther })
      : t('offline.booklet.scopeMineHint');
  }

  const run = async (action: Action) => {
    if (running) return;
    setRunning(action);
    setStatus({ tone: 'secondary', text: t('offline.booklet.preparing') });
    try {
      const make = action === 'share' ? shareTripBooklet : printTripBooklet;
      const outcome = await make(tripId, viewerId, { scope, labels: bookletLabels() });
      const next = statusFor(outcome);
      if (next?.tone === 'danger') haptics.warning();
      else if (next) haptics.success();
      setStatus(next);
    } catch (failure) {
      // Voyage supprimé ou identité retirée du voyage entre-temps.
      haptics.error();
      setStatus({ tone: 'danger', text: errorMessage(failure) });
    } finally {
      setRunning(null);
    }
  };

  return (
    <Card testID="offline-booklet">
      <View style={[styles.head, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
          <Icon name="book-outline" size={24} tone="accent" />
        </View>
        <Text variant="title2" accessibilityRole="header" style={styles.flex}>
          {t('offline.booklet.title')}
        </Text>
      </View>
      <Text variant="callout" tone="secondary" style={{ marginTop: spacing.md }}>
        {t('offline.booklet.body')}
      </Text>

      <SegmentedControl
        options={options}
        value={scope}
        onChange={(value) => {
          setScope(value);
          setStatus(null);
        }}
        accessibilityLabel={t('offline.booklet.scopeLabel')}
        style={{ marginTop: spacing.lg }}
        testID="booklet-scope"
      />
      <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.sm }} testID="booklet-scope-hint">
        {scopeHint}
      </Text>

      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        <Button
          title={t('offline.booklet.share')}
          accessibilityLabel={t('offline.booklet.shareA11y')}
          icon="share-outline"
          onPress={() => void run('share')}
          loading={running === 'share'}
          disabled={running === 'print'}
          fullWidth
          testID="booklet-share"
        />
        <Button
          title={t('offline.booklet.print')}
          icon="print-outline"
          variant="secondary"
          onPress={() => void run('print')}
          loading={running === 'print'}
          disabled={running === 'share'}
          fullWidth
          testID="booklet-print"
        />
      </View>
      <Text variant="footnote" tone="tertiary" style={{ marginTop: spacing.sm }}>
        {t('offline.booklet.shareHint')}
      </Text>
      {status ? (
        <Text
          variant="footnote"
          tone={status.tone}
          accessibilityLiveRegion="polite"
          accessibilityRole={status.tone === 'danger' ? 'alert' : undefined}
          style={{ marginTop: spacing.md }}
          testID="booklet-status">
          {status.text}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
