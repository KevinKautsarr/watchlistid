import { initPolyfill } from '../shims/expo-polyfill';
initPolyfill();
import React, { useEffect } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View, ActivityIndicator, StyleSheet, Text, Pressable, useWindowDimensions } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { cursorPointer } from '@/utils/webStyles';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sidebar from '@/components/navigation/Sidebar';
import LoginPromptModal from '@/components/auth/LoginPromptModal';

const GlassHeaderBackground = () => {
  if (Platform.OS === 'web') {
    return (
      <View 
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: 'rgba(10, 10, 11, 0.8)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(255, 255, 255, 0.05)'
          } as any
        ]} 
      />
    );
  }
  return (
    <BlurView 
      intensity={80} 
      tint="dark" 
      style={[
        StyleSheet.absoluteFill,
        {
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255, 255, 255, 0.05)'
        }
      ]} 
    />
  );
};

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { WatchlistProvider } from '@/context/WatchlistContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { SocialProvider } from '@/context/SocialContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import { FavoritesProvider } from '@/context/FavoritesContext';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import OfflineGuard from '@/components/common/OfflineGuard';
import ErrorScreen from './error';
import { Colors } from '@/constants/theme';

// Global Polish: Enable font scaling but recommend max multipliers for layout-critical text
// Note: individual components will be updated to use maxFontSizeMultiplier where necessary

export const unstable_settings = {
  anchor: '(tabs)',
};

// ── Web-only SEO & Security head injection ────────────────────────────────────
function WebHead() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const setMeta = (name: string, content: string, attr = 'name') => {
      let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    // Title
    if (!document.title || document.title === '') {
      document.title = 'WatchlistID — Track Movies & TV Shows';
    }

    // Charset & viewport (idempotent)
    let charset = document.querySelector('meta[charset]');
    if (!charset) {
      charset = document.createElement('meta');
      charset.setAttribute('charset', 'utf-8');
      document.head.insertBefore(charset, document.head.firstChild);
    }

    // SEO basics
    setMeta('description', 'WatchlistID is your personal movie and TV show tracker. Discover trending films, build your watchlist, rate what you have watched, and follow friends.');
    setMeta('robots', 'index, follow');
    setMeta('theme-color', Colors.primaryDarkest);
    setMeta('color-scheme', 'dark');

    // Open Graph
    setMeta('og:type', 'website', 'property');
    setMeta('og:title', 'WatchlistID — Track Movies & TV Shows', 'property');
    setMeta('og:description', 'Your personal movie and TV show tracker. Discover, rate and share.', 'property');
    setMeta('og:site_name', 'WatchlistID', 'property');

    // Twitter card
    setMeta('twitter:card', 'summary');
    setMeta('twitter:title', 'WatchlistID — Track Movies & TV Shows');
    setMeta('twitter:description', 'Your personal movie and TV show tracker.');



    // lang attribute on <html> is kept in sync with the active app language
    // by a separate effect in RootLayoutNav (needs useLanguage(), which isn't
    // available here since WebHead renders outside LanguageProvider).

    // Unregister any stale Service Workers that may cause cache loops
    // in normal browsers. Incognito always starts fresh, which is why
    // the app worked there but not in normal mode.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(reg => {
          reg.unregister();
        });
      }).catch((_err) => { /* SW unregister failed — non-critical */ });
    }

    // Clear Cache Storage to remove any stale cached responses
    if ('caches' in window) {
      caches.keys().then(cacheNames => {
        cacheNames.forEach(name => {
          caches.delete(name);
        });
      }).catch((_err) => { /* Cache clear failed — non-critical */ });
    }
  }, []);

  return null;
}

// Routes that require authentication — defined at module level so they're stable
const PROTECTED_ROUTES: string[] = ['watchlist', 'profile', 'notifications', 'search-users'];

const BackgroundAuras: React.FC = () => {
  if (Platform.OS !== 'web') return null;
  return (
    // overflow: hidden keeps the 800px auras from widening the page on narrow screens
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      <View
        style={{
          position: 'absolute',
          top: -200,
          right: -300,
          width: 800,
          height: 800,
          borderRadius: 400,
          backgroundColor: 'rgba(199,31,55,0.05)',
          // @ts-ignore - filter is supported by React Native Web
          filter: 'blur(150px)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: -300,
          left: 100,
          width: 800,
          height: 800,
          borderRadius: 400,
          backgroundColor: 'rgba(100,18,32,0.03)',
          // @ts-ignore - filter is supported by React Native Web
          filter: 'blur(160px)',
        }}
      />
    </View>
  );
};

// Toggle button style — defined at module level for referential stability.
// Position: absolute left:0, translateX animates it to follow the sidebar edge.
const sidebarToggleStyle = {
  position: 'absolute' as const,
  left: 0,
  top: '50%',
  marginTop: -13,
  width: 26,
  height: 26,
  borderRadius: 13,
  borderWidth: 1,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  zIndex: 30,
  boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
} as any;

function RootLayoutNav() {
  const { session, isLoading, profileError } = useAuth();
  const { language, t } = useLanguage();
  const segments = useSegments();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { width } = useWindowDimensions();

  // Keep <html lang> in sync with the active app language (web only) — it was
  // previously hardcoded to 'en' even when the user switched to Indonesian,
  // which hurts screen readers and locale-aware SEO.
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const isMobile  = width < 768;
  const isTablet  = width >= 768 && width < 1100;
  const isLarge   = !isMobile;

  // Manual collapse override via the sidebar chevron. `null` = follow the
  // breakpoint default (tablet collapses to icons, desktop stays expanded).
  const [userCollapsed, setUserCollapsed] = React.useState<boolean | null>(() => {
    if (Platform.OS === 'web') {
      try {
        const stored = window.localStorage.getItem('wl_sidebar_collapsed');
        if (stored === '1') return true;
        if (stored === '0') return false;
      } catch (e) {
        // ignore
      }
    }
    return null;
  });

  React.useEffect(() => {
    AsyncStorage.getItem('wl_sidebar_collapsed')
      .then(v => { if (v === '1') setUserCollapsed(true); else if (v === '0') setUserCollapsed(false); })
      .catch(() => { /* preference is non-critical */ });
  }, []);

  const collapsed = userCollapsed ?? isTablet;
  const toggleSidebar = React.useCallback(() => {
    setUserCollapsed(prev => {
      const next = !(prev ?? isTablet);
      AsyncStorage.setItem('wl_sidebar_collapsed', next ? '1' : '0').catch(() => {});
      if (Platform.OS === 'web') {
        try {
          window.localStorage.setItem('wl_sidebar_collapsed', next ? '1' : '0');
        } catch (e) {
          // ignore
        }
      }
      return next;
    });
  }, [isTablet]);

  const isAuthScreen = segments[0] === 'auth';
  const showSidebar = isLarge && !isAuthScreen;

  const [loginPromptVisible, setLoginPromptVisible] = React.useState(false);

  React.useEffect(() => {
    (global as any).showLoginPrompt = () => setLoginPromptVisible(true);
    return () => { (global as any).showLoginPrompt = undefined; };
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';
    // Cast to string[] so this doesn't depend on generated expo-router route
    // types (.expo/types), which aren't present in a fresh CI checkout.
    const isResetPassword = (segments as string[])[1] === 'reset-password';
    
    // Check if ANY part of the current route is in the protected list
    const isProtectedRoute = segments.some(s => PROTECTED_ROUTES.includes(s));

    if (!session && isProtectedRoute) {
      // Redirect to login only if trying to access protected routes while not logged in
      router.replace('/auth/login');
    } else if (session && inAuthGroup && !isResetPassword) {
      // Redirect to home if authenticated and trying to access auth screens
      router.replace('/(tabs)');
    }
  }, [session, segments, isLoading, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        {/* LCP candidate: text is immediately visible so Lighthouse can measure it */}
        <Text
          style={{ color: Colors.primaryText, fontSize: 28, fontWeight: '900', letterSpacing: 3, marginBottom: 24 }}
          allowFontScaling={false}
        >
          WATCHLISTID
        </Text>
        <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Loading aplikasi" aria-label="Loading aplikasi" />
      </View>
    );
  }

  if (profileError) {
    // Render the styled error screen directly. Previously this pointed at a
    // non-existent "system-error" route, which produced a blank screen.
    return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <ErrorScreen />
        <StatusBar style="light" />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: Colors.background }}>
        <BackgroundAuras />
        {/* Clip wrapper: GPU-promoted layer via willChange + translateZ(0).
            Animating `width` normally triggers layout reflow on every frame.
            willChange tells the browser to pre-composite this element on the GPU
            so the animation runs on the compositor thread — no main-thread jank. */}
        {showSidebar && (
          <View style={[
            { position: 'relative', flexShrink: 0 },
            Platform.OS === 'web' ? {
              width: collapsed ? 72 : 240,
              overflowX: 'hidden',
              overflowY: 'visible',
              // Slightly snappier: 0.18s feels instant but still smooth
              transition: 'width 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
              // GPU layer promotion — eliminates layout reflow during animation
              willChange: 'width',
              transform: 'translateZ(0)',
              backfaceVisibility: 'hidden',
            } as any : {
              width: collapsed ? 72 : 240,
              overflow: 'hidden',
            },
          ]}>
            <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
          </View>
        )}
        {/* Toggle button — rendered OUTSIDE the clip wrapper so it's never clipped.
            Uses translateX (GPU compositor) to track the sidebar's visible right edge. */}
        {showSidebar && Platform.OS === 'web' && (
          <Pressable
            onPress={toggleSidebar}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? t('expandSidebar') : t('collapseSidebar')}
            aria-expanded={!collapsed}
            style={({ hovered }: { hovered?: boolean; pressed?: boolean }) => [
              sidebarToggleStyle,
              {
                transform: [{ translateX: collapsed ? 72 - 13 : 240 - 13 }],
                transition: 'transform 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
                backgroundColor: hovered ? Colors.primary : Colors.surfaceNeutral,
                borderColor: hovered ? Colors.primary : 'rgba(255,255,255,0.06)',
              } as any,
              cursorPointer,
            ]}
          >
            {collapsed
              ? <ChevronRight size={16} color={Colors.white} strokeWidth={2.5} />
              : <ChevronLeft  size={16} color={Colors.white} strokeWidth={2.5} />}
          </Pressable>
        )}
        <View style={{ flex: 1, overflow: 'hidden' }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth" />
            <Stack.Screen name="movie/[id]" />
            <Stack.Screen name="person/[id]" />
            <Stack.Screen name="user/[userId]" options={{ 
              headerShown: true,
              headerTransparent: true,
              title: 'Profile',
              headerTintColor: Colors.text.primary,
              headerTitleAlign: 'left',
              headerTitleStyle: {
                fontSize: 18,
                fontWeight: '800',
                color: Colors.text.primary,
              },
              headerBackground: () => <GlassHeaderBackground />,
              headerStyle: { backgroundColor: 'transparent' }
            }} />
          </Stack>
        </View>
      </View>
      <OfflineGuard />
      <StatusBar style="light" />
      <LoginPromptModal 
        visible={loginPromptVisible} 
        onClose={() => setLoginPromptVisible(false)} 
      />
    </ThemeProvider>
  );
}


export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <WebHead />
        <LanguageProvider>
          <AuthProvider>
            <NotificationProvider>
              <SocialProvider>
                <WatchlistProvider>
                  <FavoritesProvider>
                    <RootLayoutNav />
                  </FavoritesProvider>
                </WatchlistProvider>
              </SocialProvider>
            </NotificationProvider>
          </AuthProvider>
        </LanguageProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
