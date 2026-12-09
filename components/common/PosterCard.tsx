import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import SafeImage from '@/components/common/SafeImage';
import WebHitArea from '@/components/common/WebHitArea';
import { hasRating } from '@/components/common/RatingBadge';
import { Star, Bookmark, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow, TMDB_IMAGE_SIZES } from '@/constants/theme';
import { MediaItem } from '@/types';
import { useWatchlist } from '@/context/WatchlistContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLoginPrompt } from '@/hooks/useLoginPrompt';

interface PosterCardProps {
  movie:       MediaItem;
  width?:      number;
  showRank?:   boolean;
  rank?:       number;
  showBorder?: boolean;
  textColor?:  string;
  onPress?:    () => void;
}

const PosterCard: React.FC<PosterCardProps> = React.memo(({ 
  movie, 
  width = 110, 
  showRank, 
  rank, 
  showBorder, 
  textColor,
  onPress 
}) => {
  const { getMovieStatus, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showLoginPrompt } = useLoginPrompt();
  const status = getMovieStatus(movie.id);

  const isMovie = 'title' in movie;
  const mediaType: 'movie' | 'tv' = movie.media_type ?? (isMovie ? 'movie' : 'tv');
  const displayTitle = (isMovie ? movie.title : movie.name) || '';
  const year = (isMovie ? movie.release_date : movie.first_air_date)?.split('-')[0];
  const typeLabel = (mediaType === 'movie' ? t('mediaTypeFilm') : t('mediaTypeSeries')).toUpperCase();
  const metaLine = year ? `${typeLabel} · ${year}` : typeLabel;

  const toggleWatchlist = React.useCallback(() => {
    if (!user) {
      showLoginPrompt();
      return;
    }
    if (status === 'plan_to_watch') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      removeFromWatchlist(movie.id);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addToWatchlist({ ...movie, media_type: mediaType } as MediaItem);
    }
  }, [user, status, movie, mediaType, addToWatchlist, removeFromWatchlist, showLoginPrompt]);

  const containerStyle = React.useMemo(() => [
    styles.container, 
    { width },
    showBorder && styles.goldBorder
  ], [width, showBorder]);

  const textColorStyle = React.useMemo(() => (textColor ? { color: textColor } : {}), [textColor]);
  const textColorOpacityStyle = React.useMemo(() => (textColor ? { color: textColor, opacity: 0.7 } : {}), [textColor]);

  const STATUS_LABEL: Record<string, string> = {
    plan_to_watch: t('inWatchlist'),
    watched: t('watched'),
    reviewed: t('reviewed'),
  };

  // Top-right control: a one-tap save button until the title is saved or watched.
  const renderStatusControl = () => {
    if (status === 'not_added' || status === 'plan_to_watch') {
      const saved = status === 'plan_to_watch';
      return (
        <TouchableOpacity
          onPress={toggleWatchlist}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={[styles.statusBadge, saved ? styles.saveBtnActive : styles.saveBtn]}
          accessibilityRole="button"
          accessibilityLabel={`${saved ? t('removeFromWatchlistLabel') : t('addToWatchlist')}: ${displayTitle}`}
        >
          <WebHitArea slop={10} />
          <Bookmark
            size={13}
            color={Colors.white}
            fill={saved ? Colors.white : 'none'}
            strokeWidth={2}
          />
        </TouchableOpacity>
      );
    }

    // watched / reviewed: informational only, so a stray tap can't undo history.
    const reviewed = status === 'reviewed';
    return (
      <View
        style={[styles.statusBadge, { backgroundColor: reviewed ? Colors.warning : Colors.primaryDark }]}
        accessibilityElementsHidden
      >
        {reviewed ? (
          <Star size={13} color={Colors.white} fill={Colors.white} strokeWidth={2} />
        ) : (
          <Check size={13} color={Colors.white} strokeWidth={3} />
        )}
      </View>
    );
  };

  const renderStatusChip = () => {
    if (status === 'not_added') return null;
    return (
      <View style={styles.statusChip} pointerEvents="none">
        <Text style={styles.statusChipText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {STATUS_LABEL[status]}
        </Text>
      </View>
    );
  };

  return (
    <TouchableOpacity 
      activeOpacity={0.8} 
      style={containerStyle} 
      onPress={onPress}
    >
      <View style={[styles.posterWrap, { height: width * 1.5, borderRadius: Radius.lg }]}>
        <SafeImage
          uri={movie.poster_path ? `${Platform.OS === 'web' ? TMDB_IMAGE_SIZES.small : TMDB_IMAGE_SIZES.medium}${movie.poster_path}` : null}
          fallbackType="movie"
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
          priority="low"
          accessibilityLabel={`${('title' in movie ? movie.title : movie.name) || 'Media'} poster`}
        />
        {showRank && rank != null && (
          <View style={styles.rankBadge}>
            <Text style={styles.rankText} maxFontSizeMultiplier={1.3}>{rank}</Text>
          </View>
        )}
        {renderStatusChip()}
        {renderStatusControl()}
      </View>
      <View style={styles.infoRow}>
        {hasRating(movie.vote_average) ? (
          <>
            <Star size={12} color={Colors.ratingGold} fill={Colors.ratingGold} strokeWidth={0} />
            <Text style={[styles.ratingText, textColorStyle]} maxFontSizeMultiplier={1.3}>
              {movie.vote_average.toFixed(1)}
            </Text>
          </>
        ) : (
          <Text style={[styles.ratingText, styles.unratedText, textColorOpacityStyle]} maxFontSizeMultiplier={1.3}>
            {t('notRated')}
          </Text>
        )}
      </View>
      <Text style={[styles.meta, textColorOpacityStyle]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {metaLine}
      </Text>
      <Text style={[styles.title, textColorStyle]} numberOfLines={2} maxFontSizeMultiplier={1.3}>
        {displayTitle}
      </Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    marginRight: Spacing.md,
  },
  goldBorder: {
    padding: 2,
    borderWidth: 1.5,
    borderColor: Colors.ratingGold,
    borderRadius: Radius.lg + 2,
  },
  posterWrap: {
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  rankBadge: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: Colors.overlay.dark,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
  },
  rankText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  statusBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.sm,
    zIndex: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  ratingGold: {
    color: Colors.ratingGold,
    fontSize: FontSize.md,
  },
  ratingText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.text.primary,
  },
  unratedText: {
    fontWeight: FontWeight.medium,
    color: Colors.text.secondary,
  },
  title: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    color: Colors.text.primary,
    marginTop: 2,
    lineHeight: 18,
  },
  meta: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    fontWeight: FontWeight.semibold,
    letterSpacing: 0.6,
    marginTop: Spacing.xs,
  },
  saveBtn: {
    backgroundColor: Colors.overlay.dark60,
    borderWidth: 1,
    borderColor: Colors.overlay.light30,
  },
  saveBtnActive: {
    backgroundColor: Colors.infoDeep,
  },
  statusChip: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    maxWidth: '80%',
    backgroundColor: Colors.overlay.dark85,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  statusChipText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
});

PosterCard.displayName = 'PosterCard';

export default PosterCard;
