import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

import { usePrefersReducedMotion } from "@/components/workspace/workspace-reveal-gate";
import { springs } from "@/theme/motion";
import { FONT_SCALE_CAP } from "@/theme/type-scale";

/**
 * True under loading bones. Skelter measures its children, so nothing below may
 * be mid-transform while it does.
 */
export const StillContext = createContext(false);

const RISE_DISTANCE = 16;
const RISE_STAGGER = 45;
/** Later rows are usually below the fold and must not replay as they scroll in. */
const RISE_LIMIT = 10;

export interface RiseInProps {
  readonly children: ReactNode;
  /** Position in the sequence; each step starts a moment after the last. */
  readonly index?: number;
}

/** Content arriving on screen: it rises a short way and fades in, once. */
export const RiseIn = ({ children, index = 0 }: RiseInProps) => {
  const still = useContext(StillContext) || index >= RISE_LIMIT;
  const reducedMotion = usePrefersReducedMotion();
  const [progress] = useState(() => new Animated.Value(still ? 1 : 0));

  useEffect(function riseIntoPlace() {
    if (still) {
      return;
    }
    const animation = Animated.spring(progress, {
      ...springs.settle,
      delay: index * RISE_STAGGER,
      toValue: 1,
      useNativeDriver: true,
    });
    animation.start();
    return function stopRise() {
      animation.stop();
    };
  }, [index, progress, still]);

  const rise = useMemo(
    () => ({
      opacity: progress,
      ...(reducedMotion
        ? {}
        : {
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [RISE_DISTANCE, 0] }) },
            ],
          }),
    }),
    [progress, reducedMotion],
  );

  return <Animated.View style={rise}>{children}</Animated.View>;
};

/** Follows `target` on a spring, starting from `initial` the first time. */
export const useSpring = (
  target: number,
  options: { readonly delay?: number; readonly initial?: number; readonly nativeDriver?: boolean; readonly spring?: keyof typeof springs } = {},
): Animated.Value => {
  const { delay = 0, initial = target, nativeDriver = true, spring = "settle" } = options;
  const reducedMotion = usePrefersReducedMotion();
  const [value] = useState(() => new Animated.Value(initial));

  useEffect(function followTarget() {
    if (reducedMotion) {
      value.setValue(target);
      return;
    }
    const animation = Animated.spring(value, {
      ...springs[spring],
      delay,
      toValue: target,
      useNativeDriver: nativeDriver,
    });
    animation.start();
    return function stopFollowing() {
      animation.stop();
    };
  }, [delay, nativeDriver, reducedMotion, spring, target, value]);

  return value;
};

const clampFraction = (value: number): number => Math.min(1, Math.max(0, value));

export interface ProgressBarProps {
  readonly color: string;
  readonly delay?: number;
  /** 0 to 1. */
  readonly fraction: number;
  readonly trackColor: string;
}

/** A thin bar that grows from empty; decorative, the row's text carries the value. */
export const ProgressBar = ({ color, delay = 0, fraction, trackColor }: ProgressBarProps) => {
  const [width, setWidth] = useState(0);
  const fill = useSpring(clampFraction(fraction), { delay, initial: 0, spring: "fill" });
  const onLayout = (event: LayoutChangeEvent): void => setWidth(event.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={[styles.track, { backgroundColor: trackColor }]}>
      {width === 0 ? null : (
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: color },
            { transform: [{ translateX: fill.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] },
          ]}
        />
      )}
    </View>
  );
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ProgressRingProps {
  readonly children?: ReactNode;
  readonly color: string;
  readonly fraction: number;
  readonly size: number;
  readonly stroke: number;
  readonly trackColor: string;
}

/** A ring that sweeps to its value from the top, with room for a label inside. */
export const ProgressRing = ({ children, color, fraction, size, stroke, trackColor }: ProgressRingProps) => {
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  // The dash offset is an SVG prop, which the native driver cannot animate.
  const fill = useSpring(clampFraction(fraction), { initial: 0, nativeDriver: false, spring: "fill" });
  const circle = { cx: size / 2, cy: size / 2, fill: "none", r: radius, strokeWidth: stroke };

  return (
    <View style={[styles.ring, { height: size, width: size }]}>
      <Svg height={size} style={styles.ringTurn} width={size}>
        <Circle {...circle} stroke={trackColor} />
        {fraction <= 0 ? null : (
          <AnimatedCircle
            {...circle}
            stroke={color}
            strokeDasharray={[length, length]}
            strokeDashoffset={fill.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })}
            strokeLinecap="round"
          />
        )}
      </Svg>
      {children}
    </View>
  );
};

export interface RollingNumberProps {
  /** What to show; defaults to the number itself. */
  readonly label?: string;
  readonly style: StyleProp<TextStyle>;
  readonly value: number;
}

/** A number that rolls up when it grows and down when it shrinks, like a counter. */
export const RollingNumber = ({ label, style, value }: RollingNumberProps) => {
  const text = label ?? String(value);
  const reducedMotion = usePrefersReducedMotion();
  const [shown, setShown] = useState<{ previous: string | null; text: string; up: boolean; value: number }>({
    previous: null,
    text,
    up: true,
    value,
  });
  const [progress] = useState(() => new Animated.Value(1));
  const [height, setHeight] = useState(0);

  if (shown.text !== text) {
    setShown({ previous: shown.text, text, up: value >= shown.value, value });
  }

  // Before paint, so the new number never flashes in place first.
  useLayoutEffect(function rollToNewNumber() {
    if (shown.previous === null || reducedMotion) {
      return;
    }
    progress.setValue(0);
    const animation = Animated.spring(progress, { ...springs.settle, toValue: 1, useNativeDriver: true });
    animation.start();
    return function stopRoll() {
      animation.stop();
      progress.setValue(1);
    };
  }, [progress, reducedMotion, shown]);

  const from = shown.up ? height : -height;
  const textProps = { maxFontSizeMultiplier: FONT_SCALE_CAP, numberOfLines: 1 };

  return (
    <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={styles.roll}>
      <Animated.Text
        {...textProps}
        style={[
          style,
          {
            opacity: progress,
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
          },
        ]}
      >
        {shown.text}
      </Animated.Text>
      {shown.previous === null || reducedMotion ? null : (
        <Animated.Text
          {...textProps}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            style,
            styles.rollOut,
            {
              opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -from] }) }],
            },
          ]}
        >
          {shown.previous}
        </Animated.Text>
      )}
    </View>
  );
};

const POP_SCALE = 1.18;

/**
 * The small reward when `active` turns on: a quick overshoot that settles.
 * Never plays on mount, so a list of finished items opens quietly.
 */
export const Pop = ({ active, children, style }: { readonly active: boolean; readonly children: ReactNode; readonly style?: StyleProp<ViewStyle> }) => {
  const reducedMotion = usePrefersReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const wasActive = useRef(active);

  useEffect(function rewardCompletion() {
    const turnedOn = active && !wasActive.current;
    wasActive.current = active;
    if (!turnedOn || reducedMotion) {
      return;
    }
    const animation = Animated.sequence([
      Animated.spring(scale, { ...springs.press, overshootClamping: true, toValue: POP_SCALE, useNativeDriver: true }),
      Animated.spring(scale, { ...springs.pop, toValue: 1, useNativeDriver: true }),
    ]);
    animation.start();
    return function stopPop() {
      animation.stop();
      scale.setValue(1);
    };
  }, [active, reducedMotion, scale]);

  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
};

/** A label that never outgrows its box, for text inside rings and tiles. */
export const FixedLabel = ({ children, style }: { readonly children: string; readonly style: StyleProp<TextStyle> }) => (
  <Text allowFontScaling={false} numberOfLines={1} style={style}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  fill: {
    borderRadius: 999,
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  ring: {
    alignItems: "center",
    justifyContent: "center",
  },
  ringTurn: {
    left: 0,
    position: "absolute",
    top: 0,
    transform: [{ rotate: "-90deg" }],
  },
  roll: {
    alignSelf: "flex-start",
    overflow: "hidden",
  },
  rollOut: {
    left: 0,
    position: "absolute",
    top: 0,
  },
  track: {
    borderRadius: 999,
    height: 4,
    overflow: "hidden",
  },
});
