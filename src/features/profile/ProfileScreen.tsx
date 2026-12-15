import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import {
  extrasHaveErrors,
  hasProfileExtras,
  profileInputOf,
  profileThemes,
  validateProfile,
  type ProfileInput,
} from '@/domain/profile';
import type { InterestTheme, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { MyPaypalRow } from '@/features/payments';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { saveMyProfile, setTravelDefaults, toggleFavoriteTheme } from '@/services/profile';
import { Button, Card, EmptyState, Screen, ScreenHeader, SwitchRow, Text, useTheme, useToast } from '@/ui';

import { FavoriteThemesGrid } from './FavoriteThemesGrid';
import { ProfileFields } from './ProfileFields';
import { profileErrorTexts, type ProfileErrorTexts } from './profileErrors';
import { useMyProfile } from './useMyProfile';

/**
 * « Mon profil » (Réglages) : la fiche de l'identité affichée. Prénom, nom, devise, téléphone,
 * e-mail s'enregistrent avec le bouton ; les goûts s'enregistrent à chaque toucher.
 */
export function ProfileScreen() {
  const me = useCurrentUser();
  if (!me) {
    return (
      <Screen header={<ScreenHeader title={t('profile.title')} back />}>
        <EmptyState icon="person-outline" title={t('profile.title')} />
      </Screen>
    );
  }
  // `key` : le formulaire repart de zéro quand on change d'identité (« Je suis… »).
  return <ProfileContent key={me.id} me={me} />;
}

function ProfileContent({ me }: { me: User }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const profile = useMyProfile(me.id);
  const [values, setValues] = useState<ProfileInput>(() => profileInputOf(me, profile));
  const [errors, setErrors] = useState<ProfileErrorTexts>({});
  const [optionsOpen, setOptionsOpen] = useState(() => hasProfileExtras(values));
  const [saving, setSaving] = useState(false);
  const themes = profileThemes(profile);

  const change = (next: ProfileInput) => {
    setValues(next);
    if (errors.name || errors.phone || errors.email) setErrors({});
  };

  const save = async () => {
    if (saving) return;
    const found = validateProfile(values);
    setErrors(profileErrorTexts(found));
    if (Object.keys(found).length > 0) {
      if (extrasHaveErrors(found)) setOptionsOpen(true);
      haptics.warning();
      toast.show(t('profile.errors.summary'), { tone: 'danger' });
      return;
    }
    setSaving(true);
    try {
      await saveMyProfile(me.id, values, me.id);
      haptics.success();
      toast.show(t('profile.saved'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('profile.errors.forbidden') }), { tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const setAirportAccess = async (on: boolean) => {
    haptics.selection();
    try {
      await setTravelDefaults(me.id, { airportAccessOff: !on }, me.id);
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('profile.errors.forbidden') }), { tone: 'danger' });
    }
  };

  const toggle = async (theme: InterestTheme) => {
    haptics.selection();
    try {
      await toggleFavoriteTheme(me.id, theme, me.id);
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('profile.errors.forbidden') }), { tone: 'danger' });
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={t('profile.title')} back />}
      footer={<Button title={t('profile.save')} onPress={() => void save()} loading={saving} size="lg" fullWidth testID="profile-save" />}
      testID="profile-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <ProfileFields
          value={values}
          onChange={change}
          errors={errors}
          optionsOpen={optionsOpen}
          onOptionsOpenChange={setOptionsOpen}
        />

        <Card padding="none">
          <MyPaypalRow user={me} asOther={false} />
        </Card>

        <Card padding="none">
          <SwitchRow
            label={t('airport.settingLabel')}
            description={t('airport.settingHint')}
            icon="car-outline"
            value={!profile?.airportAccessOff}
            onValueChange={(on) => void setAirportAccess(on)}
            testID="profile-airport-access"
          />
        </Card>

        <View style={{ gap: spacing.sm }}>
          <View style={styles.titleRow}>
            <Text variant="title2" accessibilityRole="header">
              {t('profile.tastes')}
            </Text>
            <Text variant="footnote" tone="secondary" testID="profile-themes-count">
              {tn('profile.tastesCount', themes.length)}
            </Text>
          </View>
          <Text variant="footnote" tone="secondary">
            {t('profile.tastesHint')}
          </Text>
          <FavoriteThemesGrid selected={themes} onToggle={(theme) => void toggle(theme)} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
});
