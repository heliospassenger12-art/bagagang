import { StyleSheet, View } from 'react-native';

import { inviteDetails, type InviteCard } from '@/domain/inviteCard';
import { TripCoverImage } from '@/features/trip/TripCoverImage';
import { t, tn } from '@/i18n';
import { BrandTitle, homeColors, Text, useTheme } from '@/ui';

/** « Camille vous invite ! » : l'image du voyage, son nom et ses dates, comme sur l'accueil. La première chose qu'un invité doit voir. */
export function InvitedCard({ card, people }: { card: InviteCard; /** Participants, une fois le vrai voyage lu. */ people?: number }) {
  const { spacing, radius, shadow, colors } = useTheme();
  const band = homeColors.join;
  return (
    <View style={{ gap: spacing.md }} testID="join-invited">
      <BrandTitle size={26} color={colors.text}>
        {card.from ? t('account.join.invitedBy', { name: card.from }) : t('account.join.invited')}
      </BrandTitle>
      <View style={[shadow.md, { borderRadius: radius.xl, backgroundColor: band.fill }]}>
        <View style={[styles.cover, { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>
          <TripCoverImage trip={{ coverKey: 'city', destination: card.place, type: 'city' }} style={styles.image} />
        </View>
        <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
          <BrandTitle size={22} color={band.ink} numberOfLines={2}>
            {card.trip}
          </BrandTitle>
          <Text variant="subhead" weight="semibold" style={{ color: band.ink }}>
            {[inviteDetails(card), people ? tn('account.join.participants', people) : ''].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { height: 132, overflow: 'hidden' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
});
