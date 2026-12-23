import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { X } from "phosphor-react-native";

import { useBottomInset } from "@/components/workspace/use-bottom-inset";
import { WorkspaceIconButton } from "@/components/workspace/workspace-button";
import { usePrefersReducedMotion } from "@/components/workspace/workspace-reveal-gate";
import { springs } from "@/theme/motion";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { layout, radii, shadows, spacing, theme } from "@/theme/native-theme";

export interface WorkspaceSheetProps {
  readonly children: ReactNode;
  readonly onClose: () => void;
  readonly title: string;
  readonly visible: boolean;
}

/** Letting go past this share of the panel, or with a flick, closes it. */
const DISMISS_SHARE = 0.3;
const DISMISS_VELOCITY = 0.6;
const DRAG_SLOP = 4;

/**
 * Drives the sheet's 0 (hidden) to 1 (open) progress. The panel slides by its
 * own measured height, so the enter waits for the first layout; under reduced
 * motion it only cross-fades and needs no measurement.
 */
const useSheetProgress = (visible: boolean, reducedMotion: boolean) => {
  const [rendered, setRendered] = useState(visible);
  const [travel, setTravel] = useState<number | undefined>(undefined);
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));

  // Mount first, during render; the animation starts once the panel exists.
  if (visible && !rendered) {
    setRendered(true);
  }

  const measured = travel !== undefined;
  useEffect(function animateSheetVisibility() {
    if (!rendered || (visible && !measured && !reducedMotion)) {
      return;
    }
    const animation = Animated.spring(progress, {
      ...springs.settle,
      overshootClamping: true,
      // Off screen, the last pixels of the exit are not worth waiting for.
      restDisplacementThreshold: visible ? 0.001 : 0.01,
      toValue: visible ? 1 : 0,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) {
        setRendered(false);
        // The next open re-measures: its content may have a different height.
        setTravel(undefined);
      }
    });
    return function stopSheetAnimation() {
      animation.stop();
    };
  }, [visible, rendered, measured, reducedMotion, progress]);

  const onPanelLayout = (event: LayoutChangeEvent): void => {
    const { height } = event.nativeEvent.layout;
    setTravel((current) => (current === height ? current : height));
  };

  return { onPanelLayout, progress, rendered, travel };
};

/** The panel follows the finger down from its header, then closes or springs back. */
const useDragToDismiss = (progress: Animated.Value, travel: number | undefined, onClose: () => void) =>
  useMemo(() => {
    const height = travel ?? 0;
    const settle = (): void =>
      Animated.spring(progress, {
        ...springs.settle,
        overshootClamping: true,
        toValue: 1,
        useNativeDriver: true,
      }).start();
    return PanResponder.create({
      // Claimed on touch-down: on Android a bare header never gets asked on move.
      // The close button sits deeper, so it still wins its own taps.
      onStartShouldSetPanResponder: () => height > 0,
      onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
        height > 0 && dy > DRAG_SLOP && dy > Math.abs(dx),
      onPanResponderMove: (_event, { dy }) =>
        progress.setValue(1 - Math.min(1, Math.max(0, dy) / height)),
      onPanResponderRelease: (_event, { dy, vy }) => {
        if (dy > height * DISMISS_SHARE || vy > DISMISS_VELOCITY) {
          onClose();
        } else {
          settle();
        }
      },
      onPanResponderTerminate: settle,
    });
  }, [onClose, progress, travel]);

/** A slide-up sheet used by pickers and dialogs; closes on a downward drag, overlay press or Android back. */
export const WorkspaceSheet = ({ children, onClose, title, visible }: WorkspaceSheetProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const bottomInset = useBottomInset();
  const reducedMotion = usePrefersReducedMotion();
  const { onPanelLayout, progress, rendered, travel } = useSheetProgress(visible, reducedMotion);
  const drag = useDragToDismiss(progress, travel, onClose);

  // Reduced motion keeps the panel in place and cross-fades it instead. Before
  // the first measurement the panel stays transparent so it never flashes.
  const panelMotion = useMemo(() => {
    if (reducedMotion) {
      return { opacity: progress };
    }
    if (travel === undefined) {
      return { opacity: 0 };
    }
    return {
      transform: [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) },
      ],
    };
  }, [progress, reducedMotion, travel]);

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={rendered}
    >
      <View
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
        pointerEvents={visible ? "auto" : "none"}
        style={styles.host}
      >
        <Animated.View style={[styles.overlay, { backgroundColor: palette.overlay, opacity: progress }]}>
          <Pressable
            accessibilityLabel="Close sheet"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
            testID="sheet-overlay"
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          onLayout={onPanelLayout}
          style={[
            styles.panel,
            {
              backgroundColor: palette.bg,
              boxShadow: (isDark ? shadows.dark : shadows.light).pop,
              paddingBottom: bottomInset,
            },
            panelMotion,
          ]}
        >
          <View {...drag.panHandlers}>
            <View style={[styles.grabber, { backgroundColor: palette.borderStrong }]} />
            <View style={styles.header}>
              <Text
                accessibilityRole="header"
                style={[typeStyle("lg", { weight: 700 }), { color: palette.text, flex: 1 }]}
              >
                {title}
              </Text>
              <WorkspaceIconButton accessibilityLabel="Close" onPress={onClose}>
                <X color={palette.text2} size={18} weight="bold" />
              </WorkspaceIconButton>
            </View>
          </View>
          <ScrollView
            bounces={false}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            overScrollMode="never"
            style={styles.bodyScroll}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  body: {
    gap: spacing.s4,
    paddingBottom: spacing.s6,
    paddingHorizontal: layout.gutter,
  },
  bodyScroll: {
    flexGrow: 0,
    maxHeight: 480,
  },
  grabber: {
    alignSelf: "center",
    borderRadius: radii.full,
    height: 5,
    marginTop: spacing.s2,
    width: 36,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.s2,
    paddingBottom: spacing.s2,
    paddingLeft: spacing.s6,
    paddingRight: spacing.s4,
    paddingTop: spacing.s1,
  },
  host: {
    flex: 1,
    justifyContent: "flex-end",
  },
  overlay: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  panel: {
    borderTopLeftRadius: radii.xl + spacing.s1,
    borderTopRightRadius: radii.xl + spacing.s1,
    minHeight: 160,
  },
});
