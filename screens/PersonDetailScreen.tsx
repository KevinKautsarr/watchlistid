import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SafeImage from '@/components/common/SafeImage';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

import { ChevronLeft, Calendar, Globe, TrendingUp } from 'lucide-react-native';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow, TMDB_IMAGE_SIZES } from '@/constants/theme';
import { usePersonDetails } from '@/hooks/useMovies';
import PosterCard from '@/components/common/PosterCard';
import { useLanguage } from '@/context/LanguageContext';
import { useWatchlist } from '@/context/WatchlistContext';
import { MediaItem } from '@/types';
import { PersonDetailSkeleton } from '@/components/common/DetailSkeleton';

const PersonDetailScreen: React.FC = (): React.JSX.Element => {
  const params = useLocalSearchParams();
  const id = params.id || params.personId;
  const { t } = useLanguage();
  const { isHydrated } = useWatchlist();
  const { data, isLoading } = usePersonDetails(Number(id));
  const person = data?.person;
  const credits = data?.credits?.cast || [];
  
  const [expandedBio, setExpandedBio] = useState(false);

  if (!isHydrated || isLoading || !person) {
    return <PersonDetailSkeleton />;
  }

  const knownFor = credits
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 10);

  const filmography = [...credits].sort((a, b) => {
    const dateA = a.release_date ? new Date(a.release_date).getTime() : 0;
    const dateB = b.release_date ? new Date(b.release_date).getTime() : 0;
    return dateB - dateA;
  });

  const backdropUri = knownFor[0]?.backdrop_path 
    ? `${TMDB_IMAGE_SIZES.backdrop}${knownFor[0].backdrop_path}` 
    : null;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar barStyle="light-content" />
      
      <TouchableOpacity hitSlop={{ top: 2, bottom: 2, left: 2, right: 2 }} 
        style={styles.backBtn} 
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.back();
        }}
      >
        <ChevronLeft size={24} color={Colors.white} strokeWidth={2.5} />
      </TouchableOpacity>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <SafeImage 
            uri={backdropUri} 
            fallbackType="generic"
            style={StyleSheet.absoluteFill} 
            contentFit="cover" 
            cachePolicy="memory-disk"
            transition={200}
            priority="low"
          />
          <LinearGradient
            colors={['transparent', 'transparent', Colors.background]}
            locations={[0, 0.4, 1]}
            style={styles.backdropOverlay}
          />
          <View style={styles.profileFloat}>
            <SafeImage 
              uri={person.profile_path ? `${TMDB_IMAGE_SIZES.small}${person.profile_path}` : null} 
              fallbackType="user"
              style={styles.profileImg} 
              contentFit="cover" 
              cachePolicy="memory-disk"
              transition={200}
              priority="low"
            />
          </View>
        </View>

        <View style={styles.contentWrap}>
          <Text style={styles.nameText} maxFontSizeMultiplier={1.3}>{person.name}</Text>
          <Text style={styles.departmentText} maxFontSizeMultiplier={1.3}>{person.known_for_department}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Calendar size={18} color={Colors.primaryText} strokeWidth={2} style={styles.statIcon} />
              <Text style={styles.statValue} maxFontSizeMultiplier={1.3}>{person.birthday ? person.birthday.substring(0,4) : 'N/A'}</Text>
              <Text style={styles.statLabel} maxFontSizeMultiplier={1.3}>{t('born')}</Text>
            </View>
            <View style={styles.statCard}>
              <Globe size={18} color={Colors.primaryText} strokeWidth={2} style={styles.statIcon} />
              <Text style={styles.statValue} numberOfLines={1} maxFontSizeMultiplier={1.3}>{person.place_of_birth?.split(',').pop()?.trim() ?? 'N/A'}</Text>
              <Text style={styles.statLabel} maxFontSizeMultiplier={1.3}>{t('birthplace')}</Text>
            </View>
            <View style={styles.statCard}>
              <TrendingUp size={18} color={Colors.primaryText} strokeWidth={2} style={styles.statIcon} />
              <Text style={styles.statValue} maxFontSizeMultiplier={1.3}>{person.popularity?.toFixed(0)}</Text>
              <Text style={styles.statLabel} maxFontSizeMultiplier={1.3}>{t('popularity')}</Text>
            </View>
          </View>

          {person.biography ? (
            <View style={styles.section}>
              <Text role="heading" aria-level={2} style={styles.sectionTitle} maxFontSizeMultiplier={1.3}>{t('biography')}</Text>
              <Text style={styles.bioText} numberOfLines={expandedBio ? undefined : 3} maxFontSizeMultiplier={1.3}>
                {person.biography}
              </Text>
              {person.biography.length > 150 && (
                <TouchableOpacity onPress={() => setExpandedBio(!expandedBio)}>
                  <Text style={styles.readMore} maxFontSizeMultiplier={1.3}>{expandedBio ? t('less') : t('readMore')}</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}

          {knownFor.length > 0 && (
            <View style={styles.sectionNoPadding}>
              <Text style={styles.sectionTitleHorizontal} maxFontSizeMultiplier={1.3}>{t('knownFor')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {knownFor.map(item => (
                  <PosterCard 
                    key={item.id} 
                    movie={item} 
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({ 
                        pathname: '/movie/[id]', 
                        params: { id: item.id.toString(), type: item.media_type || 'movie' } 
                      });
                    }} 
                  />
                ))}
              </ScrollView>
            </View>
          )}

          {filmography.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitleWithMargin} maxFontSizeMultiplier={1.3}>{t('filmography')}</Text>
              {filmography.map((item, index) => {
                const title = item.title || ('name' in item ? (item as { name?: string }).name : 'Title');
                const character = 'character' in item ? (item as { character?: string }).character : null;
                return (
                  <TouchableOpacity 
                    key={`${item.id}-${index}`} 
                    style={styles.filmRow}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({ 
                        pathname: '/movie/[id]', 
                        params: { id: item.id.toString(), type: item.media_type || 'movie' } 
                      });
                    }}
                  >
                    <Text style={styles.filmYear} maxFontSizeMultiplier={1.3}>{item.release_date ? item.release_date.substring(0,4) : '—'}</Text>
                    <View style={styles.filmMeta}>
                      <Text style={styles.filmTitle} maxFontSizeMultiplier={1.3}>{title}</Text>
                      {character ? <Text style={styles.filmRole} maxFontSizeMultiplier={1.3}>{character}</Text> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          
          <View style={styles.bottomSpacer} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  backBtn: {
    position: 'absolute', top: 10, left: 16, zIndex: 10,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.overlay.dark,
    justifyContent: 'center', alignItems: 'center'
  },
  heroWrap: { width: '100%', height: 280, position: 'relative' },
  backdropOverlay: { ...StyleSheet.absoluteFillObject },
  profileFloat: {
    position: 'absolute', bottom: -50, left: 20,
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 3, borderColor: Colors.background,
    backgroundColor: Colors.surface, overflow: 'hidden'
  },
  profileImg: { width: '100%', height: '100%' },
  contentWrap: { paddingTop: 66 },
  nameText: { paddingHorizontal: Spacing.xl, fontSize: 32, fontWeight: FontWeight.black, color: Colors.white },
  departmentText: { paddingHorizontal: Spacing.xl, fontSize: FontSize.sm, color: Colors.primaryText, marginTop: 4 },
  statsRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, marginTop: Spacing.lg, gap: 10 },
  statCard: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', ...Shadow.md },
  statValue: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.white },
  statLabel: { fontSize: FontSize.xs, color: Colors.primaryText, marginTop: 2, fontWeight: FontWeight.bold },
  section: { paddingHorizontal: Spacing.xl, paddingTop: 24, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingBottom: 24 },
  sectionNoPadding: { paddingTop: 24, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingBottom: 24 },
  sectionTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.white, marginBottom: 12 },
  bioText: { fontSize: FontSize.base, color: 'rgba(255,255,255,0.85)', lineHeight: 24 },
  readMore: { color: Colors.primaryText, fontSize: FontSize.md, fontWeight: FontWeight.semibold, marginTop: 8 },
  hScroll: { paddingHorizontal: Spacing.xl, gap: Spacing.md },
  filmRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  filmYear: { width: 50, fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  filmMeta: { flex: 1 },
  filmTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  filmRole: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  loadingText: { color: Colors.white },
  backdropPlaceholder: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.dark },
  statIcon: { marginBottom: 4 },
  sectionTitleHorizontal: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.white, marginBottom: Spacing.lg, paddingHorizontal: Spacing.xl },
  sectionTitleWithMargin: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.white, marginBottom: Spacing.lg },
  bottomSpacer: { height: 100 },
});

export default PersonDetailScreen;
