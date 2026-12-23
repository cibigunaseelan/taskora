import { Pressable, StyleSheet, Text, View } from "react-native";
import { X } from "phosphor-react-native";

import { AnimatedPressable, usePressScale } from "@/components/workspace/workspace-press-scale";
import { useHapticFeedback } from "@/runtime/haptics-hooks";
import { useTheme } from "@/theme/theme-provider";
import { FONT_SCALE_CAP, typeStyle } from "@/theme/type-scale";
import { radii, spacing, theme } from "@/theme/native-theme";

type ChipColor = "amber" | "accent" | "gray" | "green" | "red";

export interface WorkspaceChipProps {
  readonly accessibilityLabel?: string;
  /** Role when the chip itself is pressable; filters use "tab" or "button". */
  readonly accessibilityRole?: "button" | "radio" | "tab";
  readonly color?: ChipColor;
  readonly label: string;
  /** Makes the whole chip a 48pt touch target with pressed feedback. */
  readonly onPress?: () => void;
  readonly onRemove?: () => void;
  readonly selected?: boolean;
}

const CHIP_HEIGHT = 36;
const MIN_TOUCH_TARGET = 48;
/** Grows the 36pt chip's touch area to 48pt without changing its layout. */
const CHIP_SLOP_Y = (MIN_TOUCH_TARGET - CHIP_HEIGHT) / 2;
const CHIP_HIT_SLOP = { bottom: CHIP_SLOP_Y, left: 4, right: 4, top: CHIP_SLOP_Y };
const REMOVE_ICON_SIZE = 12;
/** Grows the 12pt remove icon's touch area to 48pt. */
const REMOVE_HIT_SLOP = (MIN_TOUCH_TARGET - REMOVE_ICON_SIZE) / 2;
const PRESSED_OPACITY = 0.7;

export const WorkspaceChip = ({
  accessibilityLabel,
  accessibilityRole = "button",
  color = "gray",
  label,
  onPress,
  onRemove,
  selected = false,
}: WorkspaceChipProps) => {
  const { isDark } = useTheme();
  const haptic = useHapticFeedback();
  const press = usePressScale();
  const palette = isDark ? theme.dark : theme.light;
  const strong = { accent: palette.accent, amber: palette.amber, gray: palette.accent, green: palette.green, red: palette.red }[color];
  const chipStyle = [
    styles.chip,
    selected ? { backgroundColor: strong } : { backgroundColor: palette.surface3 },
  ];
  const text = (
    <Text
      maxFontSizeMultiplier={FONT_SCALE_CAP}
      style={[
        typeStyle("sm", { weight: 500 }),
        { color: selected ? palette.onAccent : palette.text },
      ]}
    >
      {label}
    </Text>
  );

  if (onPress !== undefined) {
    return (
      <AnimatedPressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={accessibilityRole}
        accessibilityState={accessibilityRole === "radio" ? { checked: selected } : { selected }}
        hitSlop={CHIP_HIT_SLOP}
        onPress={() => {
          if (!selected) haptic("selection");
          onPress();
        }}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[chipStyle, press.pressStyle]}
      >
        {text}
      </AnimatedPressable>
    );
  }

  return (
    <View
      accessibilityState={{ selected: selected || undefined }}
      accessibilityRole={onRemove === undefined ? "text" : undefined}
      style={chipStyle}
    >
      {text}
      {onRemove === undefined ? null : (
        <Pressable
          accessibilityLabel={`Remove ${label}`}
          accessibilityRole="button"
          hitSlop={REMOVE_HIT_SLOP}
          onPress={onRemove}
          style={({ pressed }) => (pressed ? styles.pressed : null)}
        >
          <X color={selected ? palette.onAccent : palette.text3} size={REMOVE_ICON_SIZE} weight="bold" />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: radii.full,
    flexDirection: "row",
    gap: spacing.s1,
    minHeight: CHIP_HEIGHT,
    paddingHorizontal: spacing.s4,
    paddingVertical: spacing.s1,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
