import { useMemo, useState } from "react";
import { Animated, Pressable } from "react-native";

import { usePrefersReducedMotion } from "@/components/workspace/workspace-reveal-gate";
import { springs } from "@/theme/motion";

/** A Pressable whose static style may carry Animated values. */
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const PRESSED_SCALE = 0.97;
/** Reduced-motion users get an opacity dip instead of movement. */
const PRESSED_OPACITY_RATIO = 0.8;
const DISABLED_OPACITY = 0.5;

/**
 * Press feedback for buttons: scales to 0.97 on a spring, or dips opacity
 * under reduced motion. The hook owns the control's opacity so a disabled
 * control stays dimmed in both modes. A disabled control never animates.
 * The spring retargets from the current value, so a fast release reverses mid-flight.
 */
export const usePressScale = (disabled = false) => {
  const reducedMotion = usePrefersReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const baseOpacity = disabled ? DISABLED_OPACITY : 1;

  const pressStyle = useMemo(
    () =>
      reducedMotion
        ? {
            opacity: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [baseOpacity, baseOpacity * PRESSED_OPACITY_RATIO],
            }),
          }
        : {
            opacity: baseOpacity,
            transform: [
              { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, PRESSED_SCALE] }) },
            ],
          },
    [baseOpacity, progress, reducedMotion],
  );

  const animateTo = (toValue: number): void => {
    Animated.spring(progress, {
      ...(toValue === 1 ? springs.press : springs.settle),
      toValue,
      useNativeDriver: true,
    }).start();
  };

  return {
    onPressIn: () => {
      if (!disabled) {
        animateTo(1);
      }
    },
    onPressOut: () => animateTo(0),
    pressStyle,
  };
};
