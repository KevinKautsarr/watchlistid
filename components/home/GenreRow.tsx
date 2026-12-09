import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, TMDB_IMAGE_SIZES } from '@/constants/theme';
import { cursorPointer } from '@/utils/webStyles';

interface GenreRowProps {
  genres: ReadonlyArray<{
    id: number;
    nameKey: string;
    image: string;
  }>;
  onPress: (id: number) => void;
  pad: number;
  t: any;
  /** Width of a regular Home poster — genre cards match it so widths align. */
  cardWidth: number;
}

export const GenreRow: React.FC<GenreRowProps> = ({ genres, onPress, pad, t, cardWidth }) => {
  return (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false} 
      contentContainerStyle={{ paddingLeft: pad, paddingRight: pad, paddingBottom: 4, gap: 10 }}
    >
      {genres.map(g => {
        // Match the regular Home poster width; height is half a poster's height
        // (poster image is cardWidth * 1.5, so half = cardWidth * 0.75).
        const gW = cardWidth;
        const gH = Math.round(gW * 0.75);
        return (
          <TouchableOpacity 
            key={g.id} 
            style={[{ width: gW, height: gH, borderRadius: Radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, cursorPointer]} 
            activeOpacity={0.82} 
            onPress={() => onPress(g.id)}
          >
            <Image 
              source={{ uri: `${TMDB_IMAGE_SIZES.thumb}${g.image}` }} 
              style={StyleSheet.absoluteFill} 
              contentFit="cover" 
              cachePolicy="memory-disk"
              transition={200}
              priority="low"
            />
            <LinearGradient 
              // Even scrim: the label sits mid-card, so it needs darkening there too
              // (a white-to-dark ramp left light posters like Comedy unreadable).
              colors={[Colors.overlay.dark50, Colors.overlay.dark70]} 
              style={StyleSheet.absoluteFill} 
            />
            <Text style={styles.genreName} maxFontSizeMultiplier={1.3}>{t(g.nameKey)}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  genreName: { 
    fontSize: 14, 
    fontWeight: '900', 
    color: Colors.white, 
    letterSpacing: 0.4,
    textShadowColor: Colors.overlay.dark60,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
