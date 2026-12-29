import { Image } from 'expo-image';
import { memo } from 'react';
import { Image as RNImage, Text as RNText, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BOOK_COLORS, BOOK_PAGE, type BookElement, type BookPage } from '@/domain/tripBook';
import type { ID } from '@/domain/types';
import { brand, Rays } from '@/ui';
import { STICKER_PICTURES } from '@/ui/stickers';

export interface BookPageViewProps {
  page: BookPage;
  width: number;
  photos: ReadonlyMap<ID, string>;
  cover: ImageSourcePropType;
}

/** Une page du livre, en petit : la même mise en page que le PDF (`tripBook.ts`). */
export const BookPageView = memo(function BookPageView({ page, width, photos, cover }: BookPageViewProps) {
  const scale = width / BOOK_PAGE.width;
  return (
    <View style={{ width, height: BOOK_PAGE.height * scale, backgroundColor: page.background, overflow: 'hidden' }}>
      {page.elements.map((element, index) => (
        <Element key={index} element={element} scale={scale} photos={photos} cover={cover} />
      ))}
    </View>
  );
});

function Element({ element, scale, photos, cover }: { element: BookElement; scale: number } & Pick<BookPageViewProps, 'photos' | 'cover'>) {
  const place: ViewStyle = {
    position: 'absolute',
    left: element.x * scale,
    top: element.y * scale,
    width: element.w * scale,
    height: element.h * scale,
    transform: element.tilt ? [{ rotate: `${element.tilt}deg` }] : undefined,
  };
  switch (element.kind) {
    case 'rect':
      return <View style={[place, { backgroundColor: element.color, opacity: element.opacity ?? 1, borderRadius: (element.radius ?? 0) * scale }]} />;
    case 'rays':
      return (
        <View style={place}>
          <Rays size={element.w * scale} color={element.color} strength={element.strength} />
        </View>
      );
    case 'code':
      return (
        <View style={place}>
          <Svg width="100%" height="100%" viewBox={`0 0 ${element.cells} ${element.cells}`}>
            <Path d={element.path} fill={element.color} />
          </Svg>
        </View>
      );
    case 'text':
      return (
        <View style={place}>
          <RNText
            allowFontScaling={false}
            numberOfLines={element.lines}
            style={{ fontFamily: brand.fontFamily, fontSize: element.size * scale, lineHeight: element.size * 1.2 * scale, color: element.color, textAlign: element.align }}>
            {element.text}
          </RNText>
        </View>
      );
    case 'photo':
      return (
        <View style={[place, { backgroundColor: BOOK_COLORS.cream }]}>
          <Image source={{ uri: photos.get(element.mediaId) }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        </View>
      );
    default:
      return (
        <View style={[place, { overflow: 'hidden' }]}>
          <RNImage
            source={element.kind === 'cover' ? cover : STICKER_PICTURES[element.sticker]}
            resizeMode={element.kind === 'cover' ? 'cover' : 'contain'}
            style={{ width: '100%', height: '100%' }}
          />
        </View>
      );
  }
}
