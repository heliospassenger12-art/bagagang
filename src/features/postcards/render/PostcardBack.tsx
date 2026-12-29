import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { ADDRESS_ROWS, backZones, type BackZoneId, type ZoneRect } from '@/domain/postcardBack';
import { strokePath } from '@/domain/postcardEdit';
import { BACK_PAPER_STYLES, CARD_MATERIALS, CARD_WHITE, withAlpha } from '@/domain/postcardPalette';
import { fiberPath } from '@/domain/postcardShapes';
import { cardSize, type PostcardDesign } from '@/domain/postcards';
import { t } from '@/i18n';
import { a11yState, useTheme } from '@/ui';

import { patternBox } from './CardBackground';
import { CARD_CLIP } from './webFixes';
import { fitSingleLine, postcardFontStyle, usePostcardFonts, writingSize } from './fonts';
import type { PostcardRenderMode } from './PhotoSlotView';
import { PostmarkView } from './PostmarkView';
import { StampView } from './StampView';

export interface PostcardBackProps {
  design: PostcardDesign;
  /** Largeur de la carte en points. */
  width: number;
  /** `final` : image à imprimer ; `preview` (défaut) ; `edit` : repères, zones touchables. */
  mode?: PostcardRenderMode;
  rounded?: boolean;
  /** Filtre du timbre-photo approché par un voile (petites vignettes). */
  fast?: boolean;
  /** Zone mise en avant dans l'éditeur. */
  selectedZone?: BackZoneId | null;
  onZonePress?: (zone: BackZoneId) => void;
  testID?: string;
}

/** Ordre des zones touchables : la dernière est au-dessus (le timbre passe devant le cachet). */
const ZONE_ORDER: readonly BackZoneId[] = ['message', 'address', 'signature', 'postmark', 'airmail', 'stamp'];

/**
 * Verso d'une carte postale : message, formule et signature à gauche (ou en bas en portrait),
 * timbre, cachet, étiquette « PAR AVION » et adresse à droite. Dessiné uniquement à partir du
 * `design` et d'une largeur, comme le recto.
 */
export const PostcardBack = memo(function PostcardBack({
  design,
  width,
  mode = 'preview',
  rounded,
  fast = false,
  selectedZone = null,
  onZonePress,
  testID,
}: PostcardBackProps) {
  const theme = useTheme();
  const fontsReady = usePostcardFonts();
  const card = cardSize(design.orientation, width);
  const { back } = design;
  const paper = BACK_PAPER_STYLES[back.paper] ?? BACK_PAPER_STYLES.white;
  const zones = useMemo(() => backZones(design.orientation), [design.orientation]);
  const { vw, vh } = patternBox(design.orientation);
  const fibers = useMemo(() => (paper.fiber ? fiberPath(vw, vh, 7) : ''), [paper.fiber, vw, vh]);
  const editing = mode === 'edit';
  const isRounded = rounded ?? mode !== 'final';
  const hairline = Math.max(0.5, card.unit * 0.004);

  const place = (zone: ZoneRect): ViewStyle => ({
    position: 'absolute',
    left: zone.x * card.width,
    top: zone.y * card.height,
    width: zone.w * card.width,
    height: zone.h * card.height,
  });

  // --- Message -----------------------------------------------------------------
  const messageSize = useMemo(() => writingSize(design), [design]) * card.unit;
  const messageFont = postcardFontStyle(back.font, messageSize, fontsReady);
  const lineHeight = messageFont.lineHeight ?? messageSize * 1.2;
  const messageHeight = zones.message.h * card.height;
  const messageWidth = zones.message.w * card.width;
  const closing = back.closing.trim();
  const signatureText = back.signatureText.trim();
  const signatureFont = postcardFontStyle(back.font, messageSize * 1.18, fontsReady);
  const reserved = (closing ? lineHeight : 0) + (signatureText ? (signatureFont.lineHeight ?? lineHeight) : 0);
  const messageLines = Math.max(1, Math.floor((messageHeight - reserved) / lineHeight));
  const endAlign = back.align === 'center' ? 'center' : 'right';
  const hint = withAlpha(back.ink, 0.4);

  let rules = '';
  if (paper.rule === 'lines') {
    for (let y = lineHeight; y < messageHeight + 0.5; y += lineHeight) rules += `M 0 ${y.toFixed(2)} H ${messageWidth.toFixed(2)} `;
  }
  let grid = '';
  if (paper.rule === 'grid') {
    const step = 9;
    for (let x = step; x < vw; x += step) grid += `M ${x} 0 V ${vh} `;
    for (let y = step; y < vh; y += step) grid += `M 0 ${y} H ${vw} `;
  }

  // --- Signature dessinée ---------------------------------------------------------
  const signatureWidth = zones.signature.w * card.width;
  const signatureHeight = zones.signature.h * card.height;
  const strokes = back.signature.strokes;

  // --- Adresse --------------------------------------------------------------------
  const rowHeight = (zones.address.h * card.height) / ADDRESS_ROWS;
  const addressWidth = zones.address.w * card.width;
  const addressRows = [back.recipient.name, ...back.recipient.lines];
  const addressSize = Math.min(back.size * card.unit * 0.95, rowHeight * 0.62);
  const emptyAddress = addressRows.every((row) => row.trim() === '');

  // --- Étiquette « PAR AVION » ------------------------------------------------------
  const airmailWidth = zones.airmail.w * card.width;
  const airmailHeight = zones.airmail.h * card.height;
  const airmailText = t('postcards.render.airmail');
  const airmailSize = fitSingleLine(airmailText, 'bebas', airmailWidth * 0.84, airmailHeight * 0.74, 0.1);

  const stampSlot = back.stamp.mode === 'photo' ? (design.front.photos[back.stamp.photoSlot] ?? null) : null;
  const visibleZones = ZONE_ORDER.filter((zone) => (zone === 'postmark' ? back.postmark.enabled : zone === 'airmail' ? back.airmail : true));

  return (
    <View
      testID={testID}
      style={[styles.card, { width: card.width, height: card.height, backgroundColor: paper.base, borderRadius: isRounded ? card.unit * 0.028 : 0 }]}>
      {fibers !== '' || grid !== '' ? (
        <Svg width="100%" height="100%" viewBox={`0 0 ${vw} ${vh}`} preserveAspectRatio="none" style={[StyleSheet.absoluteFill, styles.inert]}>
          {fibers !== '' && paper.fiber ? (
            <Path d={fibers} stroke={paper.fiber} strokeWidth={0.5} strokeLinecap="round" fill="none" opacity={0.7} />
          ) : null}
          {grid !== '' ? <Path d={grid.trim()} stroke={paper.ruleColor} strokeWidth={0.5} fill="none" /> : null}
        </Svg>
      ) : null}

      {/* Trait de séparation entre le message et l'adresse. */}
      <View
        style={[
          styles.inert,
          {
            position: 'absolute',
            left: zones.divider.x1 * card.width,
            top: zones.divider.y1 * card.height,
            width: Math.max(hairline, (zones.divider.x2 - zones.divider.x1) * card.width),
            height: Math.max(hairline, (zones.divider.y2 - zones.divider.y1) * card.height),
            backgroundColor: paper.line,
          },
        ]}
      />

      {/* Message, formule de fin et signature en texte. */}
      <View style={[place(zones.message), styles.clip, styles.inert]}>
        {rules !== '' ? (
          <Svg width={messageWidth} height={messageHeight} style={StyleSheet.absoluteFill}>
            <Path d={rules.trim()} stroke={paper.ruleColor} strokeWidth={Math.max(0.5, card.unit * 0.005)} fill="none" />
          </Svg>
        ) : null}
        {back.message.trim() !== '' ? (
          <Text allowFontScaling={false} numberOfLines={messageLines} style={[messageFont, { color: back.ink, textAlign: back.align }]}>
            {back.message}
          </Text>
        ) : editing ? (
          <Text allowFontScaling={false} numberOfLines={2} style={[messageFont, { color: hint, textAlign: back.align }]}>
            {t('postcards.render.messageHint')}
          </Text>
        ) : null}
        {closing !== '' ? (
          <Text allowFontScaling={false} numberOfLines={1} style={[messageFont, { color: back.ink, textAlign: endAlign }]}>
            {closing}
          </Text>
        ) : null}
        {signatureText !== '' ? (
          <Text allowFontScaling={false} numberOfLines={1} style={[signatureFont, { color: back.ink, textAlign: endAlign }]}>
            {signatureText}
          </Text>
        ) : null}
      </View>

      {/* Signature dessinée au doigt. */}
      <View style={[place(zones.signature), styles.inert]}>
        {strokes.length > 0 ? (
          <Svg width={signatureWidth} height={signatureHeight}>
            {strokes.map((stroke, index) => (
              <Path
                key={index}
                d={strokePath(stroke, signatureWidth, signatureHeight)}
                stroke={back.signature.color}
                strokeWidth={Math.max(0.6, back.signature.width * card.unit)}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </Svg>
        ) : editing ? (
          <View style={[styles.signHint, { borderColor: hint, borderRadius: card.unit * 0.02, borderWidth: hairline * 2 }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[postcardFontStyle('caveat', card.unit * 0.05, fontsReady), { color: hint }]}>
              {t('postcards.render.signatureHint')}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Adresse du destinataire : cinq lignes imprimées, le nom sur la première. */}
      <View style={[place(zones.address), styles.inert]}>
        {Array.from({ length: ADDRESS_ROWS }, (_, row) => {
          const value = (addressRows[row] ?? '').trim();
          const shown = value !== '' ? value : editing && emptyAddress && row === 0 ? t('postcards.render.recipientHint') : '';
          const size = shown ? Math.min(addressSize, fitSingleLine(shown, back.font, addressWidth * 0.98, rowHeight)) : addressSize;
          return (
            <View key={row} style={[styles.addressRow, { height: rowHeight, borderBottomWidth: hairline, borderBottomColor: paper.line }]}>
              {shown !== '' ? (
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[postcardFontStyle(back.font, size, fontsReady), { color: value !== '' ? back.ink : hint }]}>
                  {shown}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {back.airmail ? (
        <View
          style={[
            place(zones.airmail),
            styles.inert,
            styles.center,
            {
              backgroundColor: CARD_MATERIALS.airmail,
              borderRadius: airmailHeight * 0.14,
              borderTopWidth: airmailHeight * 0.1,
              borderBottomWidth: airmailHeight * 0.1,
              borderColor: CARD_MATERIALS.airmailAccent,
            },
          ]}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[postcardFontStyle('bebas', airmailSize, fontsReady), { color: CARD_WHITE, letterSpacing: airmailSize * 0.1 }]}>
            {airmailText}
          </Text>
        </View>
      ) : null}

      <View style={[place(zones.stamp), styles.inert]}>
        <StampView
          stamp={back.stamp}
          width={zones.stamp.w * card.width}
          photoSlot={stampSlot}
          lineColor={paper.line}
          fontsReady={fontsReady}
          fast={fast}
        />
      </View>

      {back.postmark.enabled ? (
        <View style={[place(zones.postmark), styles.inert]}>
          <PostmarkView
            postmark={back.postmark}
            width={zones.postmark.w * card.width}
            height={zones.postmark.h * card.height}
            fontsReady={fontsReady}
          />
        </View>
      ) : null}

      {/* Zones touchables de l'éditeur (transparentes), posées par-dessus le dessin. */}
      {onZonePress
        ? visibleZones.map((zone) => {
            const selected = editing && selectedZone === zone;
            return (
              <Pressable
                key={zone}
                style={[
                  place(zones[zone]),
                  selected ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.colors.primary, borderRadius: 6 } : null,
                ]}
                onPress={() => onZonePress(zone)}
                accessibilityRole="button"
                accessibilityLabel={t(`postcards.render.zones.${zone}`)}
                {...a11yState({ selected })}
                testID={testID ? `${testID}-zone-${zone}` : undefined}
              />
            );
          })
        : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: CARD_CLIP,
  inert: { pointerEvents: 'none' },
  clip: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  signHint: { flex: 1, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' },
  addressRow: { justifyContent: 'flex-end' },
});
