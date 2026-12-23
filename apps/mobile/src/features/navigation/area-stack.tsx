import { type Href, Stack, useRouter } from "expo-router";
import { useMemo, type ReactNode } from "react";
import { Platform } from "react-native";

import { ScreenChromeContext } from "@/components/workspace/screen-chrome";
import { usePrefersReducedMotion } from "@/components/workspace/workspace-reveal-gate";

const TABS_ROUTE = "(tabs)";

/** Gives a pushed screen its back button; a deep link with no history goes to the area's home. */
const PushedScreen = ({ children, home }: { readonly children: ReactNode; readonly home: Href }) => {
  const router = useRouter();
  const chrome = useMemo(
    () => ({
      bottomBar: 0,
      onBack: () => (router.canGoBack() ? router.back() : router.replace(home)),
    }),
    [home, router],
  );
  return <ScreenChromeContext value={chrome}>{children}</ScreenChromeContext>;
};

/**
 * One area of the app: its tabs at the root, everything else pushed over them.
 * The push slides in while the page below drifts back, as on iOS; reduced
 * motion swaps it for a fade.
 */
export const AreaStack = ({ home }: { readonly home: Href }) => {
  const reducedMotion = usePrefersReducedMotion();
  const push = Platform.OS === "android" ? "ios_from_right" : "default";

  return (
    <Stack
      screenLayout={({ children, route }) =>
        route.name === TABS_ROUTE ? <>{children}</> : <PushedScreen home={home}>{children}</PushedScreen>
      }
      screenOptions={{ animation: reducedMotion ? "fade" : push, headerShown: false }}
    />
  );
};
