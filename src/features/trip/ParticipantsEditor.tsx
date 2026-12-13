import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { MAX_USER_NAME_LENGTH } from '@/services/users';
import { Button, Chip, Icon, Text, TextField, useTheme } from '@/ui';

import {
  addParticipant,
  removeParticipant,
  suggestedTravelers,
  type ParticipantDraft,
} from './tripFormModel';

export interface ParticipantsEditorProps {
  participants: readonly ParticipantDraft[];
  onChange: (participants: ParticipantDraft[]) => void;
  /** Utilisateurs connus de l'app (pour réutiliser un voyageur simulé existant). */
  knownUsers: readonly User[];
  /** Identité affichée : sa pastille porte la mention « (moi) ». */
  currentUserId: ID;
  /** Participants qu'on ne peut pas retirer (créateur du voyage, soi-même). */
  lockedUserIds: readonly ID[];
  /** Phrase d'explication affichée sous les pastilles (ex. participants liés à des dépenses). */
  hint?: string;
}

/**
 * Liste des participants du formulaire : pastilles à retirer d'un geste,
 * champ pour ajouter un voyageur simulé par son prénom.
 */
export function ParticipantsEditor({
  participants,
  onChange,
  knownUsers,
  currentUserId,
  lockedUserIds,
  hint,
}: ParticipantsEditorProps) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const { colors, spacing, radius } = theme;
  const suggestions = suggestedTravelers(participants, knownUsers);

  const add = (rawName: string) => {
    const result = addParticipant(participants, rawName, knownUsers);
    if (result.ok) {
      onChange(result.participants);
      setName('');
      setError(undefined);
    } else if (result.reason === 'empty') {
      setError(t('trip.form.errors.participantEmpty'));
    } else {
      setError(t('trip.form.errors.participantDuplicate', { name: rawName.trim() }));
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Text variant="subhead" weight="medium" tone="secondary">
        {t('trip.form.participants')}
      </Text>

      <View style={[styles.chips, { gap: spacing.sm }]}>
        {participants.map((draft) => {
          const locked = draft.userId !== null && lockedUserIds.includes(draft.userId);
          const label = draft.userId === currentUserId ? t('trip.identity.meSuffix', { name: draft.name }) : draft.name;
          return locked ? (
            <Chip
              key={draft.key}
              label={label}
              selected
              icon="person"
              accessibilityLabel={t('trip.form.lockedParticipant', { name: draft.name })}
              testID={`participant-${draft.name}`}
            />
          ) : (
            <Chip
              key={draft.key}
              label={label}
              icon="close"
              onPress={() => onChange(removeParticipant(participants, draft.key, lockedUserIds))}
              accessibilityLabel={t('trip.form.removeParticipant', { name: draft.name })}
              testID={`participant-${draft.name}`}
            />
          );
        })}
      </View>
      {hint ? (
        <Text variant="footnote" tone="secondary">
          {hint}
        </Text>
      ) : null}

      <View style={[styles.addRow, { gap: spacing.sm }]}>
        <TextField
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (error) setError(undefined);
          }}
          placeholder={t('trip.form.addParticipantPlaceholder')}
          accessibilityLabel={t('trip.form.addParticipant')}
          label={t('trip.form.addParticipant')}
          error={error}
          maxLength={MAX_USER_NAME_LENGTH}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          // Valider au clavier ajoute le voyageur sans fermer le clavier : pratique pour en saisir plusieurs.
          submitBehavior="submit"
          onSubmitEditing={() => add(name)}
          containerStyle={styles.addField}
          testID="participant-name"
        />
        <Button
          title={t('trip.form.addParticipantAction')}
          onPress={() => add(name)}
          variant="tonal"
          icon="add"
          style={styles.addButton}
          testID="participant-add"
        />
      </View>

      {suggestions.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text variant="footnote" tone="secondary">
            {t('trip.form.suggestions')}
          </Text>
          <View style={[styles.chips, { gap: spacing.sm }]}>
            {suggestions.map((user) => (
              <Chip
                key={user.id}
                label={user.name}
                icon="add"
                onPress={() => add(user.name)}
                accessibilityLabel={t('trip.form.addKnown', { name: user.name })}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View style={[styles.info, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm }]}>
        <Icon name="information-circle-outline" size={18} tone="secondary" />
        <Text variant="footnote" tone="secondary" style={styles.infoText}>
          {t('trip.form.participantsInfo')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  addRow: { flexDirection: 'row', alignItems: 'flex-start' },
  addField: { flex: 1 },
  // Le bouton s'aligne sur le champ (48 pt), sous le libellé (≈ 26 pt).
  addButton: { marginTop: 26, alignSelf: 'flex-start' },
  info: { flexDirection: 'row', alignItems: 'flex-start' },
  infoText: { flex: 1 },
});
