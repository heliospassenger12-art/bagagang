import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import type { Trip, User } from '@/domain/types';
import { callFailedMessage } from '@/features/calls';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { callTraveler, quickCallMethods, type CallMethod } from '@/services/calls';
import { haptics } from '@/services/haptics';
import { ActionSheet, Avatar, Icon, PressableScale, Text, useTheme, useToast } from '@/ui';

export interface CoverParticipantsProps {
  trip: Trip;
  members: readonly User[];
  /** Identité affichée. */
  me: User;
  /** Personne qui tient le téléphone (« moi »). */
  deviceUserId: string | null;
}

/**
 * Participants posés sur la photo du voyage, sous les dates : une pastille par personne
 * (avatar + prénom), puis « + » pour inviter. Toucher quelqu'un d'autre propose deux choix, et c'est
 * tout : « Appel vocal » ou « Appel vidéo ». L'appel de groupe reste dans le chat.
 * Gérer la liste (retirer, renommer) se fait avec le crayon en haut.
 */
export function CoverParticipants({ trip, members, me, deviceUserId }: CoverParticipantsProps) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  // La personne reste en mémoire pendant que le menu se ferme (animation de sortie).
  const [calling, setCalling] = useState<User | null>(null);
  const [open, setOpen] = useState(false);

  const roleOf = (user: User) =>
    user.id === trip.createdBy
      ? t('trip.overview.roleCreator')
      : user.id === deviceUserId
        ? t('trip.overview.roleDevice')
        : user.isSimulated
          ? t('trip.overview.roleSimulated')
          : undefined;

  // iPhone : FaceTime audio / vidéo. Android : téléphone / WhatsApp (`quickCallMethods`).
  const quick = quickCallMethods();
  const call = async (method: CallMethod) => {
    if (!calling) return;
    try {
      const result = await callTraveler(calling.id, method, me.id);
      if (result === 'opened') haptics.light();
      else toast.show(callFailedMessage(method), { tone: 'danger' });
    } catch (failure) {
      toast.show(
        errorMessage(failure, {
          forbidden: t('calls.failed.forbidden'),
          invalid: t('calls.number.noneFor', { name: calling.name }),
        }),
        { tone: 'danger' },
      );
    }
  };

  const chip = { backgroundColor: colors.scrim, borderRadius: radius.pill, paddingVertical: 4, paddingLeft: 4, paddingRight: spacing.sm, gap: spacing.xs };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.xs }}
        accessibilityLabel={`${t('trip.overview.participants')} · ${members.length}`}
        testID="trip-participants">
        {members.map((user) => {
          const isMe = user.id === me.id;
          const name = user.id === deviceUserId ? t('trip.identity.meSuffix', { name: user.name }) : user.name;
          const label = [name, roleOf(user), isMe ? t('trip.overview.currentIdentity') : undefined].filter(Boolean).join(', ');
          return (
            <PressableScale
              key={user.id}
              disabled={isMe}
              disabledOpacity={1}
              hitSlop={4}
              onPress={() => {
                setCalling(user);
                setOpen(true);
              }}
              haptic="selection"
              accessibilityRole={isMe ? 'text' : 'button'}
              accessibilityLabel={isMe ? label : `${label}. ${t('calls.open', { name: user.name })}`}
              testID={`participant-${user.name}`}
              style={[styles.chip, chip]}>
              <Avatar name={user.name} color={user.color} avatar={user.avatar} size={28} />
              <Text variant="footnote" weight="semibold" tone="inverse" numberOfLines={1}>
                {user.name}
              </Text>
            </PressableScale>
          );
        })}
        <PressableScale
          onPress={() => router.push(`/trip/${trip.id}/invite`)}
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={t('account.invite.entryA11y')}
          testID="trip-invite"
          hitSlop={4}
          style={[styles.add, { backgroundColor: colors.scrim, borderRadius: radius.pill }]}>
          <Icon name="person-add" size={18} tone="inverse" />
        </PressableScale>
      </ScrollView>
      <ActionSheet
        visible={open}
        onClose={() => setOpen(false)}
        actions={[
          { key: 'voice', label: t('calls.quick.voiceCall'), icon: 'call', onPress: () => void call(quick.voice) },
          { key: 'video', label: t('calls.quick.videoCall'), icon: 'videocam', onPress: () => void call(quick.video) },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  add: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
