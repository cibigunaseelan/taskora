import { Animated, StyleSheet, View } from "react-native";
import { Check } from "phosphor-react-native";

import { Pop, useSpring } from "@/components/workspace/workspace-motion";
import { useTheme } from "@/theme/theme-provider";
import { radii, theme } from "@/theme/native-theme";

const SIZE = 26;

/** The done ring: fills green with a check, and pops once when it is ticked. */
export const WorkspaceCompletionCircle = ({ done }: { readonly done: boolean }) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const progress = useSpring(done ? 1 : 0);

  return (
    <Pop active={done} style={styles.box}>
      <View style={[StyleSheet.absoluteFill, styles.ring, { borderColor: palette.borderStrong }]} />
      <Animated.View
        style={[styles.box, { backgroundColor: palette.green, opacity: progress, transform: [{ scale: progress }] }]}
      >
        <Check color={isDark ? "#000000" : "#ffffff"} size={16} weight="bold" />
      </Animated.View>
    </Pop>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    borderRadius: radii.full,
    height: SIZE,
    justifyContent: "center",
    width: SIZE,
  },
  ring: {
    borderRadius: radii.full,
    borderWidth: 2,
  },
});
