import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { postmarkWavesPath, starPath } from '@/domain/postcardShapes';
import type { PostcardPostmark } from '@/domain/postcards';

import { fitSingleLine, postcardFontStyle } from './fonts';

export interface PostmarkViewProps {
  postmark: PostcardPostmark;
  /** Taille de la zone du cachet, en points : le rond prend toute la hauteur, les vagues le reste. */
  width: number;
  height: number;
  fontsReady: boolean;
}

/** Cachet de la poste : un double rond avec le lieu et la date, suivi de lignes ondulées. */
export const PostmarkView = memo(function PostmarkView({ postmark, width, height, fontsReady }: PostmarkViewProps) {
  const radius = height / 2;
  const stroke = Math.max(0.6, height * 0.022);
  const wavesLeft = height * 0.96;
  const wavesWidth = Math.max(0, width - wavesLeft);
  const wavesHeight = height * 0.56;
  const place = postmark.place.trim().toUpperCase();
  const date = postmark.date.trim();
  const inner = radius * 1.36;
  const placeSize = place ? fitSingleLine(place, 'bebas', inner, radius * 0.34, 0.06) : 0;
  const dateSize = date ? fitSingleLine(date, 'elite', inner * 1.08, radius * 0.4) : 0;

  return (
    <View style={[styles.inert, { width, height, opacity: 0.78, transform: [{ rotate: '-7deg' }] }]}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Circle cx={radius} cy={radius} r={radius - stroke} stroke={postmark.color} strokeWidth={stroke} fill="none" />
        <Circle cx={radius} cy={radius} r={radius * 0.8} stroke={postmark.color} strokeWidth={stroke * 0.5} fill="none" />
        <Path d={starPath(radius, radius * 1.58, radius * 0.11, radius * 0.045)} fill={postmark.color} />
        {wavesWidth > 0 ? (
          <Path
            d={postmarkWavesPath(wavesWidth, wavesHeight)}
            stroke={postmark.color}
            strokeWidth={stroke * 0.8}
            strokeLinecap="round"
            fill="none"
            transform={`translate(${wavesLeft} ${(height - wavesHeight) / 2})`}
          />
        ) : null}
      </Svg>
      <View style={[styles.texts, { width: height, height, paddingBottom: radius * 0.2 }]}>
        {place !== '' ? (
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[postcardFontStyle('bebas', placeSize, fontsReady), { color: postmark.color, letterSpacing: placeSize * 0.06, textAlign: 'center' }]}>
            {place}
          </Text>
        ) : null}
        {date !== '' ? (
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[postcardFontStyle('elite', dateSize, fontsReady), { color: postmark.color, textAlign: 'center' }]}>
            {date}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  inert: { pointerEvents: 'none' },
  texts: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
});
