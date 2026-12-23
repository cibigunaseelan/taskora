import { useMemo } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useSpring } from "@/components/workspace/workspace-motion";
import { useTheme } from "@/theme/theme-provider";
import { radii, shadows, theme } from "@/theme/native-theme";

const TRACK_WIDTH = 50;
const TRACK_HEIGHT = 30;
const THUMB_INSET = 2;
const THUMB_SIZE = TRACK_HEIGHT - 2 * THUMB_INSET;

/** The look of a switch; the row around it carries the role, state and press. */
export const WorkspaceToggle = ({ on }: { readonly on: boolean }) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const progress = useSpring(on ? 1 : 0);
  const slide = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [0, TRACK_WIDTH - TRACK_HEIGHT] }),
    [progress],
  );

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.track, { backgroundColor: isDark ? palette.borderStrong : palette.surface3 }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.fill, { backgroundColor: palette.green, opacity: progress }]} />
      <Animated.View
        style={[
          styles.thumb,
          { boxShadow: (isDark ? shadows.dark : shadows.light).thumb, transform: [{ translateX: slide }] },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    borderRadius: radii.full,
  },
  thumb: {
    backgroundColor: "#ffffff",
    borderRadius: radii.full,
    height: THUMB_SIZE,
    width: THUMB_SIZE,
  },
  track: {
    borderRadius: radii.full,
    height: TRACK_HEIGHT,
    padding: THUMB_INSET,
    width: TRACK_WIDTH,
  },
});
