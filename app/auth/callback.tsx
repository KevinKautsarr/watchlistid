import React, { useEffect } from "react";
import { useRouter } from "expo-router";
import { View, ActivityIndicator, StyleSheet, Platform } from "react-native";
import * as Linking from "expo-linking";
import { supabase } from "../../supabase";
import { takePendingAuthFlow } from "@/utils/authFlow";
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

      // Set by signInWithGoogle before it leaves; absent for email links,
      // which may be opened in any browser.
      const isOAuth = (await takePendingAuthFlow()) === "oauth";
      // Implicit-flow links say type=recovery; PKCE links don't, so a code
      // exchange below may still turn out to be a recovery.
      let isRecovery = first(queryParams.type) === "recovery";

      const goToApp = () => router.replace(isRecovery ? "/auth/reset-password" : "/(tabs)");

      // Where a link that didn't produce a session should land, and what to say.
      //  - OAuth: back to sign-in, "Google sign-in didn't finish".
      //  - Recovery: back to the reset request, "link expired".
      //  - Email confirmation: sign-in, either "email confirmed" (Supabase
      //    verified it, only the session hand-off failed) or "link expired".
      const leave = (emailOutcome: "linkExpired" | "emailConfirmed") => {
        if (isOAuth) router.replace("/auth/login?notice=signInIncomplete");
        else if (isRecovery) router.replace("/auth/forgot?notice=linkExpired");
        else router.replace(`/auth/login?notice=${emailOutcome}`);
      };

      try {
        // 1. Supabase or the provider put an error in the link
        //    (otp_expired, access_denied when Google sign-in is cancelled, …)
        if (first(queryParams.error) || first(queryParams.error_code)) {
          leave("linkExpired");
          return;
        }

        const code = first(queryParams.code);
        const accessToken = first(queryParams.access_token);
        const refreshToken = first(queryParams.refresh_token);

        // 2. On web, supabase-js (detectSessionInUrl + PKCE) already exchanged
        //    the ?code= while initialising, and getSession() waits for that.
        //    Exchanging the same code twice always fails, so take its result.
        //    (Web recovery links go straight to /auth/reset-password instead.)
        if (Platform.OS === "web") {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            goToApp();
            return;
          }
        }

        // 3. PKCE code exchange (native, or web when the init exchange failed)
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (data.session && !error) {
            // supabase-js remembers that resetPasswordForEmail started this
            // flow and returns redirectType (present at runtime in auth-js
            // 2.105, missing from its AuthTokenResponse type).
            const { redirectType } = data as { redirectType?: string | null };
            if (redirectType === "recovery") isRecovery = true;
            goToApp();
            return;
          }
          console.warn("PKCE code exchange failed:", error?.message);
          // signInWithGoogle may have exchanged this code already (native
          // deep links reach both); a session now still means success.
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            goToApp();
            return;
          }
          // Supabase only issues a code after verifying the email link, so a
          // failed exchange (usually: link opened in another browser, which
          // lacks the PKCE verifier) still means the address is confirmed.
          leave("emailConfirmed");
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
            leave("linkExpired");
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
