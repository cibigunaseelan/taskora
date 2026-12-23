import { useMemo, useState, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { useSpring } from "@/components/workspace/workspace-motion";
import { useHapticFeedback } from "@/runtime/haptics-hooks";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { radii, shadows, spacing, theme } from "@/theme/native-theme";

interface BottomTab {
  /** The filled icon in the accent color; crossfades over `icon`. */
  readonly activeIcon?: ReactNode;
  readonly badge?: number;
  readonly icon: ReactNode;
  readonly label: string;
}

export interface WorkspaceBottomNavigationProps {
  readonly activeLabel: string;
  readonly items: readonly BottomTab[];
  readonly onSelect: (label: string) => void;
}

const BAR_HEIGHT = 58;
const BAR_PADDING = 5;
const BAR_MARGIN = 10;
const BAR_MAX_WIDTH = 480;

/** How much of the screen's bottom the floating bar covers, above the safe area. */
export const TAB_BAR_SPACE = BAR_HEIGHT + 2 * BAR_PADDING + BAR_MARGIN;

const TabFace = ({ color, icon, label, weight }: { readonly color: string; readonly icon: ReactNode; readonly label: string; readonly weight: 500 | 600 }) => (
  <>
    {icon}
    <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[typeStyle("2xs", { weight }), { color }]}>
      {label}
    </Text>
  </>
);

/**
 * The floating glass tab bar. One spring holds the lens position in tab units;
 * the lens slides on it and every tab's color crossfades from the same value,
 * so the bar moves as one piece and can be interrupted anywhere.
 */
export const WorkspaceBottomNavigation = ({ activeLabel, items, onSelect }: WorkspaceBottomNavigationProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const haptic = useHapticFeedback();
  const [width, setWidth] = useState(0);
  const activeIndex = Math.max(0, items.findIndex((item) => item.label === activeLabel));
  const position = useSpring(activeIndex, { spring: "lens" });
  const tabWidth = width / items.length;

  const lensOffset = useMemo(
    () => position.interpolate({ inputRange: [0, 1], outputRange: [0, tabWidth] }),
    [position, tabWidth],
  );

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.glass,
        {
          backgroundColor: palette.glass,
          borderColor: palette.glassEdge,
          boxShadow: (isDark ? shadows.dark : shadows.light).float,
        },
      ]}
    >
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.track}>
        {width === 0 ? null : (
          <Animated.View
            style={[
              styles.lens,
              { backgroundColor: palette.accentSoft, width: tabWidth },
              { transform: [{ translateX: lensOffset }] },
            ]}
          />
        )}
        {items.map((item, index) => {
          const active = index === activeIndex;
          const badge = item.badge ?? 0;
          const activeOpacity = position.interpolate({
            extrapolate: "clamp",
            inputRange: [index - 1, index, index + 1],
            outputRange: [0, 1, 0],
          });
          return (
            <Pressable
              accessible
              // The badge is decorative inside the tab, so its count joins the tab's name.
              accessibilityLabel={badge > 0 ? `${item.label}, ${badge} unread` : item.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              key={item.label}
              onPress={() => {
                if (!active) haptic("selection");
                onSelect(item.label);
              }}
              style={styles.tab}
            >
              <Animated.View
                style={[styles.face, { opacity: activeOpacity.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}
              >
                <TabFace color={palette.text2} icon={item.icon} label={item.label} weight={500} />
              </Animated.View>
              <Animated.View style={[styles.face, { opacity: activeOpacity }]}>
                <TabFace color={palette.accent} icon={item.activeIcon ?? item.icon} label={item.label} weight={600} />
              </Animated.View>
              {badge > 0 ? (
                <View importantForAccessibility="no-hide-descendants" style={[styles.badge, { backgroundColor: palette.red }]}>
                  <Text allowFontScaling={false} style={[typeStyle("2xs", { weight: 600 }), styles.badgeText]}>
                    {badge > 99 ? "99+" : badge}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: radii.full,
    justifyContent: "center",
    left: "50%",
    marginLeft: 4,
    minWidth: 18,
    paddingHorizontal: 4,
    position: "absolute",
    top: 4,
  },
  badgeText: {
    color: "#ffffff",
  },
  glass: {
    alignSelf: "center",
    borderRadius: radii.full,
    borderWidth: 0.5,
    marginBottom: BAR_MARGIN,
    maxWidth: BAR_MAX_WIDTH,
    padding: BAR_PADDING,
    width: "100%",
  },
  face: {
    alignItems: "center",
    bottom: 0,
    gap: 2,
    justifyContent: "center",
    left: 0,
    paddingHorizontal: spacing.s1,
    position: "absolute",
    right: 0,
    top: 0,
  },
  lens: {
    borderRadius: radii.full,
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
  },
  tab: {
    flex: 1,
    height: BAR_HEIGHT,
  },
  track: {
    flexDirection: "row",
    height: BAR_HEIGHT,
  },
});
