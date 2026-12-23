import { useMemo, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { useSpring } from "@/components/workspace/workspace-motion";
import { useHapticFeedback } from "@/runtime/haptics-hooks";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { layout, radii, shadows, theme } from "@/theme/native-theme";

export interface WorkspaceSegmentedControlProps<Value extends string> {
  readonly onChange: (value: Value) => void;
  readonly options: readonly { readonly label: string; readonly value: Value }[];
  readonly value: Value;
}

const TRACK_PADDING = 3;

/** Two to four short choices with a thumb that slides between them. */
export const WorkspaceSegmentedControl = <Value extends string>({
  onChange,
  options,
  value,
}: WorkspaceSegmentedControlProps<Value>) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const haptic = useHapticFeedback();
  const [width, setWidth] = useState(0);
  const segment = width / options.length;
  const position = useSpring(Math.max(0, options.findIndex((option) => option.value === value)));
  const offset = useMemo(
    () => position.interpolate({ inputRange: [0, 1], outputRange: [0, segment] }),
    [position, segment],
  );

  return (
    <View accessibilityRole="tablist" style={[styles.track, { backgroundColor: palette.surface3 }]}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.segments}>
        {width === 0 ? null : (
          <Animated.View
            style={[
              styles.thumb,
              {
                backgroundColor: palette.thumb,
                boxShadow: (isDark ? shadows.dark : shadows.light).thumb,
                width: segment,
              },
              { transform: [{ translateX: offset }] },
            ]}
          />
        )}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              key={option.value}
              onPress={() => {
                if (selected) return;
                haptic("selection");
                onChange(option.value);
              }}
              style={styles.segment}
            >
              <Text
                maxFontSizeMultiplier={1.5}
                numberOfLines={1}
                style={[typeStyle("sm", { weight: selected ? 600 : 500 }), { color: palette.text }]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  segment: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: layout.target - 2 * TRACK_PADDING,
  },
  segments: {
    flexDirection: "row",
  },
  thumb: {
    borderRadius: radii.full,
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
  },
  track: {
    borderRadius: radii.full,
    padding: TRACK_PADDING,
  },
});
