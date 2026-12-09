import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  Animated,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Search, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Colors, FontSize, FontWeight, IconSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { SearchFilterRow } from './SearchFilterRow';
import { useLoginPrompt } from '@/hooks/useLoginPrompt';
import { cursorPointer } from '@/utils/webStyles';
import WebHitArea from '@/components/common/WebHitArea';

interface SearchHeaderProps {
  activeCat: string | null;
  searchText: string;
  setSearchText: (text: string) => void;
  searchMode: 'media' | 'users';
  setSearchMode: (mode: 'media' | 'users') => void;
  activeFilter: string;
  setActiveFilter: (filter: string) => void;
  inputRef: React.RefObject<TextInput | null>;
  inputScale: Animated.Value;
  onFocus: () => void;
  onBlur: () => void;
  withMargin: boolean;
  contentPadding: number;
  t: (key: any) => string;
  user: any;
  filterChips: { id: string; labelKey: string }[];
  isLoading?: boolean;
}

export const SearchHeader: React.FC<SearchHeaderProps> = ({
  activeCat,
  searchText,
  setSearchText,
  searchMode,
  setSearchMode,
  activeFilter,
  setActiveFilter,
  inputRef,
  inputScale,
  onFocus,
  onBlur,
  withMargin,
  contentPadding,
  t,
  user,
  filterChips,
  isLoading,
}) => {
  const { showLoginPrompt } = useLoginPrompt();

  if (activeCat) return null;

  return (
    <View style={styles.container}>
      {/* Search Wrap */}
      <Animated.View
        style={[
          styles.searchWrap,
          {
            marginHorizontal: withMargin ? contentPadding : 0,
            transform: [{ scale: inputScale }],
          },
        ]}
      >
        <Search size={IconSize.md} color={Colors.primaryText} strokeWidth={2} />
        <TextInput
 accessibilityLabel={t('searchPlaceholder')}
          ref={inputRef}
          style={styles.searchInput}
          placeholder={
            searchMode === 'users'
              ? t('searchUserPlaceholder')
              : t('searchMoviesTVPeople')
          }
          placeholderTextColor={Colors.text.secondary}
          value={searchText}
          onChangeText={setSearchText}
          onFocus={onFocus}
          onBlur={onBlur}
          returnKeyType="search"
          maxFontSizeMultiplier={1.3}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primaryText} />
        ) : searchText.length > 0 ? (
          <TouchableOpacity hitSlop={{ top: 9, bottom: 9, left: 9, right: 9 }}
            style={styles.clearBtn}
            onPress={() => setSearchText('')}
          >
            <WebHitArea slop={9} />
            <X size={IconSize.xs} color={Colors.white} strokeWidth={3} />
          </TouchableOpacity>
        ) : null}
      </Animated.View>

      {/* Pill Tab Switcher */}
      <View
        style={[
          styles.tabSwitcher,
          { marginHorizontal: withMargin ? contentPadding : 0 },
        ]}
        accessibilityRole="tablist"
      >
        <Pressable
          style={({ pressed }) => [
            styles.pill,
            cursorPointer,
            pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSearchMode('media');
          }}
          accessibilityRole="tab"
          accessibilityLabel="Film & TV"
        >
          <Text
            style={[
              styles.pillText,
              searchMode === 'media' && styles.pillTextActive,
            ]}
          >
            🎬 Film & TV
          </Text>
          {searchMode === 'media' && <View style={styles.activeUnderline} />}
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.pill,
            cursorPointer,
            pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (!user) {
              showLoginPrompt();
            } else {
              setSearchMode('users');
            }
          }}
          accessibilityRole="tab"
          accessibilityLabel={t('searchUsers')}
        >
          <Text
            style={[
              styles.pillText,
              searchMode === 'users' && styles.pillTextActive,
            ]}
          >
            👥 {t('usersTab')}
          </Text>
          {searchMode === 'users' && <View style={styles.activeUnderline} />}
        </Pressable>
      </View>

      {/* Filter Chips */}
      {searchMode === 'media' && (
        <SearchFilterRow
          filters={filterChips}
          activeFilter={activeFilter}
          onSelect={setActiveFilter}
          t={t}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingTop: 12,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
    height: 52,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    ...Shadow.md,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.base,
    color: Colors.text.primary,
    paddingVertical: 8,
  },
  clearBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: Spacing.lg,
  },
  pill: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pillText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text.secondary,
    paddingBottom: 4,
  },
  pillTextActive: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  activeUnderline: {
    position: 'absolute',
    bottom: 0,
    left: '15%',
    right: '15%',
    height: 3,
    backgroundColor: Colors.primary,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
});
