import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Animated, View, TouchableOpacity, Platform, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { MediaItem } from '@/types';
import PosterCard from '@/components/common/PosterCard';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useLanguage } from '@/context/LanguageContext';
import { Colors } from '@/constants/theme';
import { cursorPointer } from '@/utils/webStyles';

interface MediaRowProps {
  data: MediaItem[];
  type?: 'movie' | 'tv';
  cardWidth: number;
  pad: number;
  onPress: (id: number, t: 'movie' | 'tv') => void;
}

export const MediaRow: React.FC<MediaRowProps> = ({ data, type = 'movie', cardWidth, pad, onPress }) => {
  const reducedMotion = useReducedMotion();
  const { isLarge } = useBreakpoint();
  const { t } = useLanguage();
  const scrollRef = useRef<ScrollView>(null);
  const [scrollX, setScrollX] = useState(0);
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  // Arrow controls are a pointer affordance: desktop web only. Touch users swipe.
  const showArrows = Platform.OS === 'web' && isLarge;
  const canPrev = scrollX > 8;
  const canNext = scrollX + viewW < contentW - 8;

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollX(e.nativeEvent.contentOffset.x);
  }, []);

  const scrollByPage = useCallback((dir: -1 | 1) => {
    const target = Math.max(0, Math.min(contentW - viewW, scrollX + dir * viewW * 0.85));
    scrollRef.current?.scrollTo({ x: target, animated: !reducedMotion });
  }, [contentW, viewW, scrollX, reducedMotion]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(15)).current;

  useEffect(() => {
    if (data.length === 0) return;

    if (reducedMotion) {
      fadeAnim.setValue(1);
      slideAnim.setValue(0);
      return;
    }

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [data.length, reducedMotion]);

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={onScroll}
        onLayout={(e) => setViewW(e.nativeEvent.layout.width)}
        onContentSizeChange={(w) => setContentW(w)}
        contentContainerStyle={{ paddingLeft: pad, paddingRight: pad, paddingBottom: 4, gap: 10 }}
      >
        {data.map((item) => {
          // Safe type extraction
          const itemType = (item as any).media_type || (item as any).mediaType || type;
          return (
            <PosterCard 
              key={item.id} 
              movie={item} 
              width={cardWidth}
              onPress={() => onPress(item.id, itemType as 'movie' | 'tv')} 
            />
          );
        })}
      </ScrollView>
      {showArrows && canPrev && (
        <TouchableOpacity
          onPress={() => scrollByPage(-1)}
          activeOpacity={0.8}
          style={[styles.arrow, { left: 6, top: cardWidth * 0.75 - 22 }, cursorPointer]}
          accessibilityRole="button"
          accessibilityLabel={t('scrollPrev')}
        >
          <ChevronLeft size={22} color={Colors.white} />
        </TouchableOpacity>
      )}
      {showArrows && canNext && (
        <TouchableOpacity
          onPress={() => scrollByPage(1)}
          activeOpacity={0.8}
          style={[styles.arrow, { right: 6, top: cardWidth * 0.75 - 22 }, cursorPointer]}
          accessibilityRole="button"
          accessibilityLabel={t('scrollNext')}
        >
          <ChevronRight size={22} color={Colors.white} />
        </TouchableOpacity>
      )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  arrow: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.overlay.dark70,
    borderWidth: 1,
    borderColor: Colors.overlay.light20,
    zIndex: 5,
  },
});
