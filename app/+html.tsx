import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Custom HTML shell for Expo Router web output.
 * Adds critical performance and security meta tags.
 */
export default function Root({ children }: PropsWithChildren) {
  // "en" here is only the pre-hydration default for this static shell (it
  // has no access to the user's stored language preference at build time).
  // Once the app mounts, RootLayoutNav syncs this to the active app language.
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        {/* Primary SEO */}
        <title>WatchlistID — Track, Rate, and Discover Movies & TV Shows</title>
        <meta name="description" content="WatchlistID is your ultimate movie and TV show watchlist tracker. Rate what you've watched, discover trending media, and share logs with your friends." />
        <meta name="theme-color" content="#641220" />
        <link rel="canonical" href="https://watchlistid.vercel.app" />

        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://watchlistid.vercel.app" />
        <meta property="og:title" content="WatchlistID — Track, Rate, and Discover Movies & TV Shows" />
        <meta property="og:description" content="WatchlistID is your ultimate movie and TV show watchlist tracker. Rate what you've watched, discover trending media, and share logs with your friends." />
        <meta property="og:site_name" content="WatchlistID" />
        <meta property="og:image" content="https://watchlistid.vercel.app/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="WatchlistID — Track, Rate, and Discover" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://watchlistid.vercel.app" />
        <meta name="twitter:title" content="WatchlistID — Track, Rate, and Discover Movies & TV Shows" />
        <meta name="twitter:description" content="WatchlistID is your ultimate movie and TV show watchlist tracker. Rate what you've watched, discover trending media, and share logs with your friends." />
        <meta name="twitter:image" content="https://watchlistid.vercel.app/og-image.png" />

        {/* Self-hosted variable font (Archivo, latin subset is critical for first paint) */}
        <link rel="preload" href="/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />

        {/* Performance: preconnect to 3rd party origins */}
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="preconnect" href="https://xwdgpsvmqzilcmcbibvp.supabase.co" />

        {/* 
          Security headers should ideally be set at the HTTP server level.
          The X-Frame-Options meta tag is NOT valid and has been intentionally removed here.
          Use server-side headers instead (e.g., in Nginx, Vercel, or Netlify config).
        */}

        {/*
          Suppress the broken CSS resets that come from React Native Web
          Expo Router applies this automatically to prevent flash of unstyled content.
        */}
        <ScrollViewStyleReset />

        <style dangerouslySetInnerHTML={{
          __html: `
            /* Archivo variable font: one file per subset serves weights 100-900 */
            @font-face {
              font-family: 'Archivo';
              font-style: normal;
              font-weight: 100 900;
              font-display: swap;
              src: url('/fonts/archivo-latin-ext.woff2') format('woff2');
              unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
            }
            @font-face {
              font-family: 'Archivo';
              font-style: normal;
              font-weight: 100 900;
              font-display: swap;
              src: url('/fonts/archivo-latin.woff2') format('woff2');
              unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
            }

            /* react-native-web sets font-family per Text/TextInput element, so
               inheritance from body is not enough: apply the brand face to them. */
            html, body, input, textarea, button, select,
            div[dir="auto"], span[dir="auto"], a[dir="auto"] {
              font-family: 'Archivo', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;
            }

            /* Prevent layout shift on initial load */
            #root, body, html { height: 100%; }
            body { background-color: #0A0A0B; color: #F5F0F1; overflow: hidden; }

            /* Premium Red Gradient scrollbar */
            ::-webkit-scrollbar { width: 6px; height: 6px; }
            ::-webkit-scrollbar-track { background: #0A0A0B; }
            ::-webkit-scrollbar-thumb {
              background: linear-gradient(180deg, #E01E37, #641220);
              border-radius: 3px;
            }
            ::-webkit-scrollbar-thumb:hover {
              background: linear-gradient(180deg, #C71F37, #4A0D18);
            }

            /* Selection color */
            ::selection {
              background: rgba(199, 31, 55, 0.3);
              color: #F5F0F1;
            }

            /* Focus ring for accessibility */
            *:focus-visible {
              outline: 2px solid #F0495F;
              outline-offset: 2px;
            }

            /* Link hover */
            a:hover { color: #F0495F; }

            /* Glassmorphism card utility */
            .glass-card {
              background: rgba(20, 16, 20, 0.8);
              backdrop-filter: blur(12px);
              -webkit-backdrop-filter: blur(12px);
              border: 1px solid rgba(42, 21, 32, 0.6);
            }

            /* CSS Shimmer Animation for Performance */
            @keyframes shimmer-animation {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(100%); }
            }
            .shimmer-slider {
              animation: shimmer-animation 1.2s infinite linear;
            }

            /* Reduced motion: keep loading state visible but static */
            @media (prefers-reduced-motion: reduce) {
              .shimmer-slider { animation: none; opacity: 0.35; }
              html { scroll-behavior: auto; }
            }
          `
        }} />

      </head>
      <body>{children}</body>
    </html>
  );
}
