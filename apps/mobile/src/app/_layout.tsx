import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as RouterThemeProvider,
} from "expo-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { Effect } from "effect";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { ErrorToastProvider, ErrorToastViewport } from "@/components/workspace/error-toast-provider";
import { useErrorToast } from "@/components/workspace/error-toast-context";
import { ErrorBoundary } from "@/components/workspace/route-error-boundary";
import { WorkspaceSkeletonTheme } from "@/components/workspace/workspace-skeleton-theme";

import { SessionGate } from "@/features/auth/session-gate";
import { OfflineBanner } from "@/features/connectivity/offline-banner";
import { makeQueryClient } from "@/runtime/query-client";
import { appRuntime } from "@/runtime/runtime";
import { loadAppFonts } from "@/theme/fonts";
import { theme } from "@/theme/native-theme";
import { ThemeProvider, useTheme } from "@/theme/theme-provider";

// 30 s staleTime, transient-only retries; background-refresh failures are
// toasted by the session gate, which sits inside the toast provider.
const queryClient = makeQueryClient();

export { ErrorBoundary };
export const unstable_settings = { screenErrorBoundary: ErrorBoundary };

/**
 * Holds the first screen until the bundled fonts are ready or have failed.
 * Android measures text once: a label laid out in the system font and then
 * drawn in Geist, which is wider, loses its last letters.
 */
const FontGate = ({ children }: { readonly children: ReactNode }) => {
  const showError = useErrorToast();
  const { isDark } = useTheme();
  const [settled, setSettled] = useState(false);
  useEffect(
    function loadFontsIntoNativeRegistry() {
      const reportFailure = Effect.catchEager(loadAppFonts, () =>
        Effect.sync(() => showError("Could not load the app fonts. Using the system font.")),
      );
      void appRuntime().runPromiseExit(Effect.andThen(reportFailure, Effect.sync(() => setSettled(true))));
    },
    [showError],
  );
  return settled ? children : <View style={[styles.root, { backgroundColor: (isDark ? theme.dark : theme.light).bg }]} />;
};

// The navigator paints this behind a push, so it must match the screens.
const ROUTER_DARK = { ...DarkTheme, colors: { ...DarkTheme.colors, background: theme.dark.bg } };
const ROUTER_LIGHT = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: theme.light.bg } };

const RoutedStack = () => {
  const { isDark } = useTheme();

  // The status bar follows the app theme, which can differ from the system one.
  return (
    <RouterThemeProvider value={isDark ? ROUTER_DARK : ROUTER_LIGHT}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={{ animation: "fade", headerShown: false }} />
    </RouterThemeProvider>
  );
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <ErrorToastProvider renderViewport={false}>
          <ThemeProvider>
            <FontGate>
              <WorkspaceSkeletonTheme>
                <SessionGate>
                  <OfflineBanner />
                  <RoutedStack />
                </SessionGate>
              </WorkspaceSkeletonTheme>
            </FontGate>
            <ErrorToastViewport />
          </ThemeProvider>
        </ErrorToastProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
