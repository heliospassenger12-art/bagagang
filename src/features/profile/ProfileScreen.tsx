import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import {
  extrasHaveErrors,
  hasProfileExtras,
  profileInputOf,
  validateProfile,
  type ProfileInput,
} from '@/domain/profile';
import type { User } from '@/domain/types';
import { useProfileAlerts } from '@/features/account/useProfileAlerts';
import { AvatarBanner } from '@/features/avatar/AvatarBanner';
import { errorMessage } from '@/features/common/errorMessage';
import { MyPaypalRow } from '@/features/payments';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { saveMyProfile, setTravelDefaults } from '@/services/profile';
import { Button, Card, EmptyState, Icon, ListRow, Screen, ScreenHeader, SwitchRow, useTheme, useToast } from '@/ui';

import { ProfileFields } from './ProfileFields';
import { ProfileTastes } from './ProfileTastes';
import { profileErrorTexts, type ProfileErrorTexts } from './profileErrors';
import { useMyProfile } from './useMyProfile';

/**
 * « Mon profil » (Réglages) : la fiche de l'identité affichée. Prénom, nom, devise, téléphone,
 * e-mail s'enregistrent avec le bouton ; lien vers « Mes papiers » ; les goûts s'enregistrent à chaque toucher.
 */
export function ProfileScreen() {
  const me = useCurrentUser();
  if (!me) {
    return (
      <Screen header={<ScreenHeader look="account" title={t('profile.title')} back />}>
        <EmptyState sticker="selfie" title={t('profile.title')} />
      </Screen>
    );
  }
  // `key` : le formulaire repart de zéro quand on change d'identité.
  return <ProfileContent key={me.id} me={me} />;
}

function ProfileContent({ me }: { me: User }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const profile = useMyProfile(me.id);
  const [values, setValues] = useState<ProfileInput>(() => profileInputOf(me, profile));
  const [errors, setErrors] = useState<ProfileErrorTexts>({});
  const { email: emailMissing } = useProfileAlerts();
  // E-mail à ajouter (pastille rouge) : le champ est visible tout de suite.
  const [optionsOpen, setOptionsOpen] = useState(() => emailMissing || hasProfileExtras(values));
  const [saving, setSaving] = useState(false);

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

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader look="account" title={t('profile.title')} back />}
      footer={<Button title={t('profile.save')} onPress={() => void save()} loading={saving} size="lg" fullWidth testID="profile-save" />}
      testID="profile-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <AvatarBanner me={me} onPress={() => router.push('/avatar')} testID="profile-avatar" />

        <ProfileFields
          value={values}
          onChange={change}
          errors={errors}
          optionsOpen={optionsOpen}
          onOptionsOpenChange={setOptionsOpen}
          emailMissing={emailMissing}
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

        <Card padding="none">
          <ListRow
            title={t('profile.papers')}
            subtitle={t('profile.papersHint')}
            left={<Icon name="id-card" tone="primary" />}
            onPress={() => router.push('/papers')}
            chevron
            testID="profile-papers"
          />
        </Card>

        <ProfileTastes me={me} />
      </View>
    </Screen>
  );
}
