import { type BottomTabBarProps, Tabs } from "expo-router/js-tabs";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { ScreenChromeContext } from "@/components/workspace/screen-chrome";
import { useBottomInset } from "@/components/workspace/use-bottom-inset";
import { TAB_BAR_SPACE, WorkspaceBottomNavigation } from "@/components/workspace/workspace-bottom-navigation";
import { usePrefersReducedMotion } from "@/components/workspace/workspace-reveal-gate";
import { NavIcon } from "@/features/navigation/nav-icon";
import { useTheme } from "@/theme/theme-provider";
import { layout, theme } from "@/theme/native-theme";

export interface TabItem {
  readonly icon: string;
  readonly label: string;
  /** The route file's name inside the tab group. */
  readonly route: string;
}

const ICON_SIZE = 24;

/** The glass bar wired to the tab navigator; it floats over the screens. */
const GlassTabBar = ({ emitter, items, navigateToTab, state }: Pick<BottomTabBarProps, "emitter" | "navigateToTab" | "state"> & { readonly items: readonly TabItem[] }) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const bottomInset = useBottomInset();
  const activeRoute = state.routes[state.index]?.name;

  const select = (label: string): void => {
    const target = state.routes.find((route) => route.name === items.find((item) => item.label === label)?.route);
    if (target === undefined) {
      return;
    }
    const event = emitter.emit({ canPreventDefault: true, target: target.key, type: "tabPress" });
    if (target.name !== activeRoute && !event.defaultPrevented) {
      navigateToTab(target.key);
    }
  };

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingBottom: bottomInset }]}>
      <WorkspaceBottomNavigation
        activeLabel={items.find((item) => item.route === activeRoute)?.label ?? ""}
        items={items.map((item) => ({
          activeIcon: <NavIcon color={palette.accent} name={item.icon} size={ICON_SIZE} weight="fill" />,
          icon: <NavIcon color={palette.text2} name={item.icon} size={ICON_SIZE} />,
          label: item.label,
        }))}
        onSelect={select}
      />
    </View>
  );
};

/** A tab group under the floating glass bar; screens shift a little in the direction of travel. */
export const GlassTabs = ({ items }: { readonly items: readonly TabItem[] }) => {
  const { isDark } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const chrome = useMemo(() => ({ bottomBar: TAB_BAR_SPACE }), []);

  return (
    <ScreenChromeContext value={chrome}>
      <Tabs
        screenOptions={{
          animation: reducedMotion ? "fade" : "shift",
          headerShown: false,
          sceneStyle: { backgroundColor: (isDark ? theme.dark : theme.light).bg },
        }}
        tabBar={({ emitter, navigateToTab, state }) => (
          <GlassTabBar emitter={emitter} items={items} navigateToTab={navigateToTab} state={state} />
        )}
      >
        {items.map((item) => (
          <Tabs.Screen key={item.route} name={item.route} options={{ title: item.label }} />
        ))}
      </Tabs>
    </ScreenChromeContext>
  );
};

const styles = StyleSheet.create({
  host: {
    bottom: 0,
    left: 0,
    paddingHorizontal: layout.gutter,
    position: "absolute",
    right: 0,
  },
});
