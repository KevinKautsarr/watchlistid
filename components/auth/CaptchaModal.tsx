import React, { useRef, useEffect, useState } from 'react';
import { Modal, View, StyleSheet, TouchableOpacity, Text, Platform } from 'react-native';
import { X, RotateCw } from 'lucide-react-native';
import { Colors, Radius, Spacing, Shadow, FontSize, FontWeight } from '@/constants/theme';
import { APP_URL } from '@/config';
import { useLanguage } from '@/context/LanguageContext';

import type { WebView as WebViewType, WebViewMessageEvent } from 'react-native-webview';

// Import WebView conditionally to avoid errors on Web
let WebView: typeof WebViewType | undefined;
try {
  if (Platform.OS !== 'web') {
    WebView = require('react-native-webview').WebView;
  }
} catch (e) {
  // WebView not available on this platform
}

interface CaptchaModalProps {
  visible: boolean;
  onCancel: () => void;
  onVerify: (token: string) => void;
}

const CLOUDFLARE_SITE_KEY = process.env.EXPO_PUBLIC_CLOUDFLARE_SITE_KEY || '1x00000000000000000000AA';
// IMPORTANT: this must be a domain registered under this site key in the
// Cloudflare Turnstile dashboard (Settings → Turnstile → widget → Domains),
// otherwise Turnstile silently refuses to render inside the native WebView.
// Using an unrelated domain (e.g. google.com) was the root cause of Turnstile
// failing on iOS WKWebView, which a previous version "fixed" by sending a fake
// 'ios-bypass-token' — a security hole (see git history). Never reintroduce
// a bypass; if Turnstile fails to load, show a retry UI instead.
const BASE_URL = APP_URL;
// How long to wait for the widget to appear before offering a manual retry.
const CAPTCHA_LOAD_TIMEOUT_MS = 8000;

type CaptchaPhase = 'loading' | 'ready' | 'error';

/** Messages the widget page sends back (JSON strings, so WebView and iframe share one format). */
type WidgetMessage =
  | { type: 'rendered' }
  | { type: 'token'; token: string }
  | { type: 'error'; code: string };

const parseWidgetMessage = (raw: unknown): WidgetMessage | null => {
  if (typeof raw !== 'string') return null;
  try {
    const msg = JSON.parse(raw);
    if (msg?.type === 'rendered') return msg;
    if (msg?.type === 'token' && typeof msg.token === 'string' && msg.token) return msg;
    if (msg?.type === 'error') return { type: 'error', code: String(msg.code ?? '') };
  } catch {
    // Not one of ours — ignore.
  }
  return null;
};

export default function CaptchaModal({ visible, onCancel, onVerify }: CaptchaModalProps) {
  const { t } = useLanguage();
  const webViewRef = useRef<WebViewType>(null);
  const webIframeRef = useRef<HTMLIFrameElement>(null);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [phase, setPhase] = useState<CaptchaPhase>('loading');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleMessage = (raw: unknown) => {
    const msg = parseWidgetMessage(raw);
    if (!msg) return;
    if (msg.type === 'rendered') {
      setPhase(p => (p === 'loading' ? 'ready' : p));
    } else if (msg.type === 'token') {
      setCaptchaVerified(true);
      onVerify(msg.token);
    } else {
      setErrorCode(msg.code || null);
      setPhase('error');
    }
  };

  const handleRetry = () => {
    setErrorCode(null);
    setPhase('loading');
    setReloadKey(k => k + 1);
  };

  // Only a widget that never rendered counts as a load failure. Once the
  // checkbox is on screen the visitor may take as long as they like; real
  // challenge failures arrive through Turnstile's error-callback instead.
  useEffect(() => {
    if (!visible || captchaVerified || phase !== 'loading') return;
    const timeout = setTimeout(() => setPhase(p => (p === 'loading' ? 'error' : p)), CAPTCHA_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [visible, captchaVerified, phase, reloadKey]);

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setCaptchaVerified(false);
      setPhase('loading');
      setErrorCode(null);
    }
  }, [visible]);

  // Explicit rendering lets the page report when the widget is on screen and
  // why it failed (Turnstile error codes, e.g. 110200 = domain not allowed,
  // 600010 = challenge failed). retry: 'never' hands failures to our retry UI
  // rather than Turnstile silently looping behind it.
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <style>
          body {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background-color: #202020;
          }
        </style>
        <script>
          function send(msg) {
            var data = JSON.stringify(msg);
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(data);
            } else {
              window.parent.postMessage(data, '*');
            }
          }
          function onTurnstileLoad() {
            try {
              turnstile.render('#widget', {
                sitekey: '${CLOUDFLARE_SITE_KEY}',
                theme: 'dark',
                retry: 'never',
                callback: function (token) { send({ type: 'token', token: token }); },
                'error-callback': function (code) { send({ type: 'error', code: code }); return true; },
                'timeout-callback': function () { send({ type: 'error', code: 'timeout' }); },
              });
              send({ type: 'rendered' });
            } catch (e) {
              send({ type: 'error', code: 'render' });
            }
          }
        </script>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad" async defer onerror="send({ type: 'error', code: 'script' })"></script>
      </head>
      <body>
        <div id="widget"></div>
      </body>
    </html>
  `;

  // Listen for messages on Web
  React.useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onWindowMessage = (event: MessageEvent) => {
      // Only accept messages from our own captcha iframe — not arbitrary windows
      if (event.source !== webIframeRef.current?.contentWindow) return;
      handleMessage(event.data);
    };
    window.addEventListener('message', onWindowMessage);
    return () => window.removeEventListener('message', onWindowMessage);
  }, [onVerify]);

  const failed = phase === 'error' && !captchaVerified;
  // A widget that never rendered is a load problem; anything Turnstile
  // reported after rendering is a failed check.
  const failureText = errorCode && errorCode !== 'script' ? t('captchaFailed') : t('captchaLoadFailed');

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={s.overlay}>
        <View style={s.container}>
          <View style={s.header}>
            <Text role="heading" aria-level={2} style={s.title}>{t('captchaTitle')}</Text>
            <TouchableOpacity onPress={onCancel} style={s.closeBtn} accessibilityRole="button" accessibilityLabel={t('close')}>
              <X size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>
          
          <View style={s.webContainer}>
            {Platform.OS === 'web' ? (
              <iframe
                key={reloadKey}
                ref={webIframeRef}
                srcDoc={html}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Captcha"
              />
            ) : WebView ? (
              <WebView
                key={reloadKey}
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html, baseUrl: BASE_URL }}
                onMessage={(event: WebViewMessageEvent) => handleMessage(event.nativeEvent.data)}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={true}
                style={s.webview}
                scrollEnabled={true}
              />
            ) : (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: Colors.white }}>WebView tidak didukung.</Text>
              </View>
            )}

            {failed && (
              <View style={s.retryOverlay} accessibilityLiveRegion="polite" role="alert">
                <Text style={s.retryText}>{failureText}</Text>
                {!!errorCode && (
                  <Text style={s.errorCode}>{t('captchaErrorCode')}: {errorCode}</Text>
                )}
                <TouchableOpacity onPress={handleRetry} style={s.retryBtn} accessibilityRole="button">
                  <RotateCw size={16} color={Colors.white} strokeWidth={2.5} />
                  <Text style={s.retryBtnText}>{t('tryAgain')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <Text style={s.footerText}>{t('captchaFooter')}</Text>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text.primary,
  },
  closeBtn: {
    padding: 4,
  },
  webContainer: {
    height: 300,
    width: '100%',
    backgroundColor: '#202020',
    position: 'relative',
  },
  webview: {
    backgroundColor: 'transparent',
  },
  retryOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(32,32,32,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  retryText: {
    color: Colors.text.primary,
    fontSize: FontSize.sm,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  errorCode: {
    color: Colors.text.secondary,
    fontSize: FontSize.xs,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  retryBtnText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.sm,
  },
  footerText: {
    padding: Spacing.lg,
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
