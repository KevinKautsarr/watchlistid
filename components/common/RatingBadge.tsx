import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Star } from 'lucide-react-native';
import { Colors, Spacing, FontSize, FontWeight } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';

interface RatingBadgeProps {
  rating:  number;
  size?:   'sm' | 'md' | 'lg';
  style?:  ViewStyle;
}

/** TMDB reports 0 for titles nobody has rated yet (often unreleased ones). */
export const hasRating = (rating?: number | null): rating is number =>
  typeof rating === 'number' && rating > 0;

const RatingBadge: React.FC<RatingBadgeProps> = ({
  rating,
  size = 'md',
  style
}) => {
  const { t } = useLanguage();
  const iconSize = size === 'sm' ? 10 : size === 'md' ? 12 : 14;
  const sizeStyle = [size === 'sm' && styles.textSmall, size === 'lg' && styles.textLarge];

  if (!hasRating(rating)) {
    return (
      <View style={[styles.container, style]}>
        <Text style={[styles.unrated, ...sizeStyle]} maxFontSizeMultiplier={1.3}>
          {t('notRated')}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Star size={iconSize} color={Colors.ratingGold} fill={Colors.ratingGold} strokeWidth={0} />
      <Text style={[styles.rating, ...sizeStyle]} maxFontSizeMultiplier={1.3}>
        {rating.toFixed(1)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  rating: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.text.primary,
  },
  unrated: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.text.secondary,
  },
  textSmall: {
    fontSize: FontSize.xs,
  },
  textLarge: {
    fontSize: FontSize.xl,
  },
});

export default RatingBadge;
