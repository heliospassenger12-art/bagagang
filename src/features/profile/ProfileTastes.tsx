import { StyleSheet, View } from 'react-native';

import { profileThemes } from '@/domain/profile';
import type { InterestTheme, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { toggleFavoriteTheme } from '@/services/profile';
import { Text, useTheme, useToast } from '@/ui';

import { FavoriteThemesGrid } from './FavoriteThemesGrid';
import { useMyProfile } from './useMyProfile';

/** « Mes goûts » de la fiche : repris dans chaque voyage. Enregistrés à chaque toucher. */
export function ProfileTastes({ me, title = true }: { me: User; title?: boolean }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const profile = useMyProfile(me.id);
  const themes = profileThemes(profile);

  const toggle = async (theme: InterestTheme) => {
    haptics.selection();
    try {
      await toggleFavoriteTheme(me.id, theme, me.id);
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('profile.errors.forbidden') }), { tone: 'danger' });
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.titleRow}>
        {title ? (
          <Text variant="title2" accessibilityRole="header">
            {t('profile.tastes')}
          </Text>
        ) : null}
        {themes.length > 0 ? (
          <Text variant="footnote" tone="secondary" testID="profile-themes-count">
            {tn('profile.tastesCount', themes.length)}
          </Text>
        ) : null}
      </View>
      <Text variant="footnote" tone="secondary">
        {t('profile.tastesHint')}
      </Text>
      <FavoriteThemesGrid selected={themes} onToggle={(theme) => void toggle(theme)} />
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
});
