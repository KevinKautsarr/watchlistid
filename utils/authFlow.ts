import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Remembers which auth flow sent the visitor away, so /auth/callback can tell
 * an OAuth return apart from an email link. Supabase's PKCE redirects carry
 * only `?code=` (or `?error=`), which looks the same for both.
 *
 * Only OAuth is marked: it always returns to the browser/app that started it.
 * Email links may be opened anywhere, so "no marker" means "email link".
 */
const KEY = 'watchlistid.pendingAuthFlow';
const MAX_AGE_MS = 15 * 60 * 1000;

export type PendingAuthFlow = 'oauth';

export async function markPendingAuthFlow(flow: PendingAuthFlow): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ flow, at: Date.now() }));
  } catch {
    // Storage unavailable: the callback falls back to email-link wording.
  }
}

/** Reads and clears the marker. Returns null when absent or stale. */
export async function takePendingAuthFlow(): Promise<PendingAuthFlow | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    await AsyncStorage.removeItem(KEY);
    const { flow, at } = JSON.parse(raw);
    if (flow === 'oauth' && typeof at === 'number' && Date.now() - at < MAX_AGE_MS) return flow;
  } catch {
    // Corrupt or unreadable marker: treat as absent.
  }
  return null;
}
