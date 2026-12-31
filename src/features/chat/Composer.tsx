import { useState, type Ref } from 'react';
import { ActivityIndicator, Platform, StyleSheet, TextInput, View } from 'react-native';

import { t } from '@/i18n';
import {
  hairline,
  Icon,
  IconButton,
  PressableScale,
  Text,
  textStyle,
  typography,
  useTheme,
  type TextFieldRef,
} from '@/ui';

export interface ComposerReply {
  /** Titre de la barre : « Réponse à Léa ». */
  title: string;
  /** Extrait du message auquel on répond. */
  snippet: string;
}

export interface ComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onAttach: () => void;
  onVoice: () => void;
  /** Un média est en cours d'import : le bouton « joindre » devient une roue d'attente. */
  importing: boolean;
  /** Message auquel on répond (barre d'aperçu au-dessus du champ), ou `null`. */
  reply: ComposerReply | null;
  onCancelReply: () => void;
  /** Accès au champ de saisie, pour y placer le curseur quand on choisit « Répondre ». */
  inputRef?: Ref<TextFieldRef>;
}

// Le champ grandit avec le texte jusqu'à 5 lignes, puis son contenu défile.
const LINE_HEIGHT = typography.body.lineHeight;
const FIELD_PADDING = 10;
const MIN_FIELD = LINE_HEIGHT + FIELD_PADDING * 2;
const MAX_FIELD = LINE_HEIGHT * 5 + FIELD_PADDING * 2;

/**
 * Barre de saisie du chat : joindre, écrire (plusieurs lignes), dicter
 * (bientôt), envoyer. L'écran la place au-dessus du clavier.
 */
export function Composer({
  value,
  onChangeText,
  onSend,
  onAttach,
  onVoice,
  importing,
  reply,
  onCancelReply,
  inputRef,
}: ComposerProps) {
  const { colors, spacing, radius } = useTheme();
  // Dans un navigateur, la zone de texte ne grandit pas toute seule : on suit la hauteur de son contenu.
  const [webHeight, setWebHeight] = useState(MIN_FIELD);
  const canSend = value.trim().length > 0;

  const changeText = (text: string) => {
    if (text === '') setWebHeight(MIN_FIELD);
    onChangeText(text);
  };

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background, borderTopColor: colors.border }]}
      testID="chat-composer">
      {reply ? (
        <View
          style={[styles.reply, { gap: spacing.sm, paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingTop: spacing.sm }]}
          testID="chat-reply-bar">
          <View style={[styles.replyBar, { backgroundColor: colors.primary }]} />
          <View style={styles.replyTexts}>
            <Text variant="caption" weight="bold" tone="primary" numberOfLines={1}>
              {reply.title}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {reply.snippet}
            </Text>
          </View>
          <IconButton
            icon="close"
            size="sm"
            tone="secondary"
            onPress={onCancelReply}
            accessibilityLabel={t('chat.composer.cancelReply')}
            testID="chat-reply-cancel"
          />
        </View>
      ) : null}

      <View style={[styles.row, { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm }]}>
        {importing ? (
          <View
            style={styles.side}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('chat.composer.importing')}
            testID="chat-importing">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <View style={styles.side}>
            <IconButton
              icon="add-circle-outline"
              size="lg"
              tone="primary"
              onPress={onAttach}
              accessibilityLabel={t('chat.composer.attach')}
              testID="chat-attach"
            />
          </View>
        )}

        <View
          style={[
            styles.field,
            { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl, paddingLeft: spacing.md },
          ]}>
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={changeText}
            multiline
            placeholder={t('chat.composer.placeholder')}
            placeholderTextColor={colors.textTertiary}
            accessibilityLabel={t('chat.composer.inputLabel')}
            onContentSizeChange={(event) => {
              if (Platform.OS === 'web') setWebHeight(event.nativeEvent.contentSize.height);
            }}
            style={[
              styles.input,
              textStyle('body'),
              { color: colors.text },
              Platform.OS === 'web'
                ? { height: Math.min(MAX_FIELD, Math.max(MIN_FIELD, value === '' ? 0 : webHeight)) }
                : { maxHeight: MAX_FIELD },
            ]}
            testID="chat-input"
          />
          {/* Messages vocaux : il faut un serveur pour les stocker. Bouton présent, mais « bientôt ». */}
          {canSend ? null : (
            <PressableScale
              onPress={onVoice}
              accessibilityRole="button"
              accessibilityLabel={t('chat.composer.voice')}
              style={styles.mic}
              testID="chat-voice">
              <Icon name="mic-outline" size={22} tone="tertiary" />
            </PressableScale>
          )}
        </View>

        <View style={styles.side}>
          <PressableScale
            onPress={onSend}
            disabled={!canSend}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t('chat.composer.send')}
            style={[styles.send, { backgroundColor: canSend ? colors.primary : colors.surfaceAlt }]}
            testID="chat-send">
            <Icon name="arrow-up" size={22} color={canSend ? colors.onPrimary : colors.textTertiary} />
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderTopWidth: hairline },
  reply: { flexDirection: 'row', alignItems: 'center' },
  replyBar: { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  replyTexts: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  // Colonnes des boutons : 44 pt, alignées sur la dernière ligne du champ.
  side: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-end', borderWidth: hairline, minHeight: 44 },
  // Largeur 0 + style « solid » : retire le cadre que le navigateur ajoute au champ actif (il a déjà sa bordure).
  input: { flex: 1, minWidth: 0, paddingTop: FIELD_PADDING, paddingBottom: FIELD_PADDING, paddingHorizontal: 0, outlineWidth: 0, outlineStyle: 'solid' },
  mic: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
