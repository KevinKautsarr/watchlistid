import React, { useEffect } from "react";
import { useRouter } from "expo-router";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import * as Linking from "expo-linking";
import { supabase } from "../../supabase";
import { Colors } from "@/constants/theme";

/**
 * OAuth & Password Reset callback handler — supports PKCE and Implicit flows
 * on both Web and Native (iOS/Android).
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const url = Linking.useURL();

  useEffect(() => {
    if (!url) return;

    const handleCallback = async () => {
      // Replace '#' with '?' so Linking.parse extracts hash parameters as queryParams
      const parsed = Linking.parse(url.replace("#", "?"));
      const queryParams = parsed.queryParams ?? {};
      const first = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined;

      const type = first(queryParams.type);
      const isRecovery = type === "recovery" || url.includes("recovery");

      // A link that failed (expired, already used, wrong browser). Recovery
      // failures go back to the reset request; everything else — sign-up
      // confirmation, OAuth — goes to sign-in with an explanation.
      const leaveWithNotice = (notice: "linkExpired" | "emailConfirmed") => {
        if (isRecovery) {
          router.replace("/auth/forgot?notice=linkExpired");
        } else {
          router.replace(`/auth/login?notice=${notice}`);
        }
      };

      const goToApp = () => router.replace(isRecovery ? "/auth/reset-password" : "/(tabs)");

      try {
        // 1. Supabase put an error in the link (e.g. otp_expired)
        if (first(queryParams.error) || first(queryParams.error_code)) {
          leaveWithNotice("linkExpired");
          return;
        }

        // 2. On web, supabase-js (detectSessionInUrl + PKCE) already exchanged
        //    the ?code= while initialising. getSession() waits for that, so
        //    check it first — exchanging the same code twice always fails.
        const { data: { session: existing } } = await supabase.auth.getSession();
        if (existing) {
          goToApp();
          return;
        }

        const code = first(queryParams.code);
        const accessToken = first(queryParams.access_token);
        const refreshToken = first(queryParams.refresh_token);

        // 3. PKCE code exchange (native, where detectSessionInUrl is off)
        if (code) {
          const { data: { session }, error } = await supabase.auth.exchangeCodeForSession(code);
          if (session && !error) {
            goToApp();
            return;
          }
          console.warn("PKCE code exchange failed:", error?.message);
          // Supabase only issues a code after verifying the email link, so a
          // failed exchange (usually: link opened in another browser, which
          // lacks the PKCE verifier) still means the address is confirmed.
          leaveWithNotice(isRecovery ? "linkExpired" : "emailConfirmed");
          return;
        }

        // 4. Implicit flow (hash fragment tokens)
        if (accessToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || "",
          });
          if (error) {
            console.warn("Implicit callback session error:", error.message);
            leaveWithNotice("linkExpired");
            return;
          }
          goToApp();
          return;
        }

        // 5. Nothing usable in the link
        router.replace("/auth/login");
      } catch (err: any) {
        console.error("Auth callback exception:", err);
        router.replace("/auth/login");
      }
    };

    handleCallback();
  }, [url, router]);

  return (
    <View style={s.container}>
      <ActivityIndicator size="large" color={Colors.primaryText} />
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
