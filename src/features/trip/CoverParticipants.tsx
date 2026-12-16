import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import type { Trip, User } from '@/domain/types';
import { CallSheet } from '@/features/calls';
import { t } from '@/i18n';
import { Avatar, Icon, PressableScale, Text, useTheme } from '@/ui';

export interface CoverParticipantsProps {
  trip: Trip;
  members: readonly User[];
  /** Identité affichée (« Je suis… »). */
  me: User;
  /** Personne qui tient le téléphone (« moi »). */
  deviceUserId: string | null;
}

/**
 * Participants posés sur la photo du voyage, sous les dates : une pastille par personne
 * (avatar + prénom), puis « + » pour inviter. Toucher quelqu'un d'autre ouvre « Appeler <prénom> ».
 * Gérer la liste (retirer, renommer) se fait avec le crayon en haut.
 */
export function CoverParticipants({ trip, members, me, deviceUserId }: CoverParticipantsProps) {
  const { colors, spacing, radius } = useTheme();
  // La personne reste en mémoire pendant que la feuille se ferme (animation de sortie).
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
              <Avatar name={user.name} color={user.color} size={28} />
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
      {calling ? (
        // `key` : la feuille repart de zéro pour chaque personne et chaque identité.
        <CallSheet key={`${me.id}-${calling.id}`} visible={open} onClose={() => setOpen(false)} viewer={me} person={calling} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  add: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
