import React, { useState } from 'react';
import { 
  Modal, View, Text, StyleSheet, TouchableOpacity, 
  TextInput, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator
} from 'react-native';
import { X, Star, Calendar, AlertTriangle, Check, Eye } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';
import Markdown from 'react-native-markdown-display';

import { Colors, Spacing, Radius, FontSize, FontWeight, IconSize, Shadow } from '@/constants/theme';
import { cursorPointer } from '@/utils/webStyles';
import { useLanguage } from '@/context/LanguageContext';
import { useSocial } from '@/context/SocialContext';
import { useWatchlist } from '@/context/WatchlistContext';
import { Movie, MovieLog } from '@/types';
import StarRating from '@/components/common/StarRating';

interface LogModalProps {
  visible: boolean;
  movie: Movie | null;
  onClose: () => void;
  existingLog?: MovieLog;
}

export default function LogModal({ visible, onClose, movie, existingLog }: LogModalProps) {
  const { t } = useLanguage();

  React.useEffect(() => {
    if (visible && Platform.OS === 'web') {
      (document.activeElement as HTMLElement)?.blur();
    }
  }, [visible]);

  const { addLog, addReview } = useSocial();
  const [rating, setRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState('');
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Simplified date handling for cross-platform
  const today = new Date().toISOString().split('T')[0];
  const [watchedDate, setWatchedDate] = useState(today);

  React.useEffect(() => {
    if (visible) {
      if (existingLog) {
        setRating(existingLog.rating || 0);
        setReviewText(existingLog.review_text || '');
        setIsSpoiler(existingLog.is_spoiler || false);
        if (existingLog.watched_at) {
          setWatchedDate(existingLog.watched_at.split('T')[0]);
        } else {
          setWatchedDate(today);
        }
      } else {
        setRating(0);
        setReviewText('');
        setIsSpoiler(false);
        setWatchedDate(today);
      }
    }
  }, [visible, existingLog, today]);

  const { setRating: setLocalRating, registerMovieLog, registerMovieReview } = useWatchlist();

  if (!movie) return null;

  const handleSave = async () => {
    if (rating === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return; 
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      const success = await addLog({
        movie_id: movie.id,
        media_type: movie.media_type || 'movie',
        movie_title: 'title' in movie ? movie.title : movie.name,
        poster_path: movie.poster_path || undefined,
        watched_at: watchedDate,
        rating: rating,
        review_text: reviewText.trim() || undefined,
        is_spoiler: isSpoiler,
        genre_ids: (() => {
          if ('genre_ids' in movie && Array.isArray(movie.genre_ids)) {
            return movie.genre_ids;
          }
          if ('genres' in movie && Array.isArray(movie.genres)) {
            return movie.genres.map((g: any) => g.id);
          }
          return undefined;
        })(),
      });

      if (success) {
        registerMovieLog(movie.id);
        // Save to professional reviews table if there is content
        if (reviewText.trim()) {
          registerMovieReview(movie.id);
          await addReview({
            movie_id: movie.id,
            media_type: movie.media_type || 'movie',
            content: reviewText.trim(),
            rating: rating,
            is_spoiler: isSpoiler,
          });
        }

        // Juga update rating di watchlist lokal agar sinkron
        setLocalRating(movie.id, rating);
        
        // Reset & Close
        setRating(0);
        setReviewText('');
        setIsSpoiler(false);
        onClose();
      } else {
        // Fallback alert because Toast might be hidden behind Modal
        Alert.alert(t('errorTitle'), t('logSaveFailedConnection'));
      }
    } catch (err) {
      const error = err as Error;
      console.error("Log Save Error:", error);
      Alert.alert(t('errorTitle'), error.message || t('genericError'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView 
        style={s.overlay} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.container}>
          {/* Header */}
          <View style={s.header}>
            <TouchableOpacity style={[s.closeBtn, cursorPointer]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close modal">
              <X size={IconSize.lg} color={Colors.white} />
            </TouchableOpacity>
            <Text role="heading" aria-level={2} style={s.title} maxFontSizeMultiplier={1.3}>
              {movie.media_type === 'tv' ? t('logShow') : t('logMovie')}
            </Text>
            <TouchableOpacity 
              style={[s.saveBtn, (rating === 0 || isLoading) && s.saveBtnDisabled, cursorPointer]} 
              onPress={handleSave}
              disabled={rating === 0 || isLoading}
              accessibilityRole="button"
              accessibilityLabel="Save review"
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={s.saveText} maxFontSizeMultiplier={1.3}>{t('save')}</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
            <Star size={IconSize.lg} color={Colors.primaryText} fill={Colors.primary} />
            <Text style={s.movieTitle} maxFontSizeMultiplier={1.3}>
              {'title' in movie ? movie.title : 'name' in movie ? movie.name : ''}
            </Text>
            <Text style={s.movieYear} maxFontSizeMultiplier={1.3}>
              {('release_date' in movie ? movie.release_date : 'first_air_date' in movie ? movie.first_air_date : '')?.split('-')[0]}
            </Text>

            {/* Date Picker (Simplified) */}
            <View style={s.section}>
              <View style={s.labelRow}>
                <Calendar size={IconSize.sm} color={Colors.text.secondary} />
                <Text style={s.label} maxFontSizeMultiplier={1.3}>{t('watchedOn')}</Text>
              </View>
              <View style={s.dateOptions}>
                <TouchableOpacity 
                  style={[s.dateBtn, watchedDate === today && s.dateBtnActive, cursorPointer]}
                  onPress={() => setWatchedDate(today)}
                >
                  <Text style={[s.dateBtnText, watchedDate === today && s.dateBtnTextActive]}>{t('today')}</Text>
                </TouchableOpacity>
                <TextInput
 accessibilityLabel={t('watchedOn')}
                  style={s.dateInput}
                  value={watchedDate}
                  onChangeText={setWatchedDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={Colors.text.secondary}
                />
              </View>
            </View>

            <View style={s.section}>
              <Text style={s.label} maxFontSizeMultiplier={1.3}>{t('yourRating')} <Text style={s.required}>*</Text></Text>
              <View style={s.starsContainer}>
                <StarRating 
                  rating={rating / 2} 
                  size={40} 
                  interactive={true} 
                  onRatingChange={(newRating) => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRating(newRating * 2);
                  }}
                />
              </View>
              <Text style={s.ratingHint} maxFontSizeMultiplier={1.3}>
                {rating > 0 ? t('starsOutOf5').replace('{n}', String(rating / 2)) : t('ratingHintDefault')}
              </Text>
            </View>

            {/* Review Input */}
            <View style={s.section}>
              <View style={s.labelRow}>
                <Text style={s.label} maxFontSizeMultiplier={1.3}>{t('reviewOptional')}</Text>
                <TouchableOpacity 
                  style={[s.previewToggle, cursorPointer]} 
                  onPress={() => setShowPreview(!showPreview)}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle markdown preview"
                >
                  <Eye size={14} color={showPreview ? Colors.primary : Colors.text.secondary} />
                  <Text style={[s.previewToggleTxt, showPreview && s.previewToggleTxtActive]}>{t('preview')}</Text>
                </TouchableOpacity>
              </View>
              
              {showPreview ? (
                <View style={s.previewArea}>
                  {reviewText.trim() ? (
                    <Markdown style={markdownStyles}>{reviewText}</Markdown>
                  ) : (
                    <Text style={s.previewPholder}>{t('previewPlaceholder')}</Text>
                  )}
                </View>
              ) : (
                <TextInput
 accessibilityLabel={t('reviewPlaceholder')}
                  style={s.textArea}
                  placeholder={t('reviewPlaceholder')}
                  placeholderTextColor={Colors.overlay.light30}
                  multiline
                  textAlignVertical="top"
                  value={reviewText}
                  onChangeText={setReviewText}
                  maxFontSizeMultiplier={1.3}
                />
              )}
            </View>

            {/* Spoiler Toggle */}
            <View style={s.spoilerSection}>
              <TouchableOpacity 
                style={s.spoilerBtn} 
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSpoiler }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIsSpoiler(!isSpoiler);
                }}
              >
                <View style={[s.checkbox, isSpoiler && s.checkboxActive]}>
                  {isSpoiler && <Check size={IconSize.xs} color={Colors.dark} strokeWidth={3} />}
                </View>
                <AlertTriangle size={IconSize.sm} color={isSpoiler ? Colors.primary : Colors.text.secondary} />
                <Text style={[s.spoilerText, isSpoiler && s.spoilerTextActive]} maxFontSizeMultiplier={1.3}>
                  {t('containsSpoiler')}
                </Text>
              </TouchableOpacity>
              <Text style={s.spoilerDesc} maxFontSizeMultiplier={1.3}>
                {t('spoilerDesc')}
              </Text>
            </View>

            <View style={s.bottomSpacer} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay.dark85,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    height: '85%',
    ...Shadow.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    borderColor: Colors.overlay.light5,
  },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.white },
  closeBtn: { padding: 4 },
  saveBtn: { 
    backgroundColor: Colors.accent, 
    paddingHorizontal: 20, 
    paddingVertical: 10, 
    borderRadius: Radius.full 
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.sm },
  
  content: { padding: Spacing.xl },
  movieTitle: { fontSize: 24, fontWeight: FontWeight.black, color: Colors.white, marginBottom: 2 },
  movieYear: { fontSize: FontSize.base, color: Colors.text.secondary, marginBottom: Spacing.xl },
  
  section: { marginBottom: Spacing.xl },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text.primary, marginBottom: 10 },
  
  dateOptions: { flexDirection: 'row', gap: 10 },
  dateBtn: { 
    flex: 1, 
    backgroundColor: Colors.overlay.light5, 
    borderRadius: Radius.md, 
    alignItems: 'center', 
    justifyContent: 'center',
    height: 44,
  },
  dateBtnActive: { backgroundColor: Colors.overlay.light15, borderWidth: 1, borderColor: Colors.overlay.light30 },
  dateBtnText: { color: Colors.text.secondary, fontWeight: FontWeight.bold },
  dateBtnTextActive: { color: Colors.white },
  dateInput: { 
    flex: 1, 
    backgroundColor: Colors.overlay.light5, 
    borderRadius: Radius.md, 
    height: 44, 
    color: Colors.white, 
    paddingHorizontal: 16,
    textAlign: 'center',
  },

  starsContainer: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingHint: { textAlign: 'center', color: Colors.text.secondary, fontSize: FontSize.sm, marginTop: 4 },

  textArea: {
    backgroundColor: Colors.overlay.light3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.overlay.light8,
    padding: Spacing.lg,
    color: Colors.white,
    fontSize: FontSize.base,
    minHeight: 120,
  },

  spoilerSection: { marginTop: 4 },
  spoilerBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: Colors.overlay.light20, alignItems: 'center', justifyContent: 'center' },
  spoilerText: { flex: 1, color: Colors.text.secondary, fontSize: FontSize.sm, fontWeight: FontWeight.bold },
  spoilerTextActive: { color: Colors.accent },
  checkboxActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  spoilerDesc: { fontSize: FontSize.xs, color: Colors.overlay.light40, lineHeight: 16, marginLeft: 32 },

  previewToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  previewToggleTxt: { fontSize: FontSize.xs, color: Colors.text.secondary, fontWeight: FontWeight.bold },
  previewToggleTxtActive: { color: Colors.primaryText },
  previewArea: {
    backgroundColor: Colors.overlay.light3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.overlay.light8,
    padding: Spacing.lg,
    minHeight: 120,
  },
  previewPholder: { color: Colors.overlay.light30, fontSize: FontSize.sm, fontStyle: 'italic' },
  required: { color: Colors.primaryText },
  bottomSpacer: { height: 40 },
});

const markdownStyles = {
  body: { color: Colors.white, fontSize: FontSize.base },
  heading1: { color: Colors.primaryText, fontWeight: FontWeight.black, marginVertical: 10 },
  heading2: { color: Colors.white, fontWeight: FontWeight.bold, marginVertical: 8 },
  code_inline: { backgroundColor: Colors.overlay.light10, padding: 4, borderRadius: 4, color: Colors.primaryText },
  blockquote: { borderLeftWidth: 4, borderLeftColor: Colors.primary, paddingLeft: 12, marginVertical: 10 },
};
