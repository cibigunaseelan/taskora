import { Children, Fragment, memo, type ReactNode, useState } from "react";
import { type AccessibilityRole, type AccessibilityState, Animated, Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { CaretRight } from "phosphor-react-native";

import { springs } from "@/theme/motion";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { layout, radii, spacing, theme } from "@/theme/native-theme";

/** A hairline between rows, inset to line up with the row text; never after the last row. */
const CellDivider = () => {
  const { isDark } = useTheme();
  return <View style={[styles.divider, { backgroundColor: (isDark ? theme.dark : theme.light).divider }]} />;
};

export interface WorkspacePressableRowProps {
  readonly accessibilityLabel?: string | undefined;
  readonly accessibilityRole?: AccessibilityRole;
  readonly accessibilityState?: AccessibilityState;
  readonly children: ReactNode;
  readonly onPress: () => void;
  readonly style?: StyleProp<ViewStyle>;
}

/** A row that greys the moment it is touched and lets go softly. */
export const WorkspacePressableRow = ({
  accessibilityLabel,
  accessibilityRole = "button",
  accessibilityState,
  children,
  onPress,
  style,
}: WorkspacePressableRowProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const [highlight] = useState(() => new Animated.Value(0));

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      onPress={onPress}
      onPressIn={() => highlight.setValue(1)}
      onPressOut={() =>
        Animated.spring(highlight, { ...springs.settle, toValue: 0, useNativeDriver: true }).start()
      }
      style={[styles.row, style]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: palette.surface2, opacity: highlight }]}
      />
      {children}
    </Pressable>
  );
};

export interface WorkspaceListRowProps {
  readonly accessibilityLabel?: string;
  readonly leading?: ReactNode;
  readonly onPress?: () => void;
  readonly subtitle?: string;
  readonly title: string;
  readonly trailing?: ReactNode;
}

/**
 * A list row with title, optional subtitle and slots; 48pt minimum height.
 * Memoized: pass primitives and stable callbacks (and a stable `leading` or
 * `trailing` element) so virtualized rows skip re-rendering.
 */
export const WorkspaceListRow = memo(function WorkspaceListRow({
  accessibilityLabel,
  leading,
  onPress,
  subtitle,
  title,
  trailing,
}: WorkspaceListRowProps) {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const trailingSlot =
    trailing ?? (onPress === undefined ? undefined : <CaretRight color={palette.text4} size={16} weight="bold" />);

  const body = (
    <>
      {leading === undefined ? null : <View>{leading}</View>}
      <View style={styles.titles}>
        <Text style={[typeStyle("md"), { color: palette.text }]}>{title}</Text>
        {subtitle === undefined ? null : (
          <Text style={[typeStyle("xs"), { color: palette.text2 }]} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailingSlot === undefined ? null : <View>{trailingSlot}</View>}
    </>
  );

  return onPress === undefined ? (
    <View style={styles.row}>{body}</View>
  ) : (
    <WorkspacePressableRow accessibilityLabel={accessibilityLabel} onPress={onPress}>
      {body}
    </WorkspacePressableRow>
  );
});

/** One row of a virtualized list, drawn as its slice of a single inset group. */
export const WorkspaceGroupedCell = ({
  children,
  first,
  last,
}: {
  readonly children: ReactNode;
  readonly first: boolean;
  readonly last: boolean;
}) => {
  const { isDark } = useTheme();
  return (
    <View
      style={[
        styles.cell,
        { backgroundColor: (isDark ? theme.dark : theme.light).surface },
        first ? styles.cellFirst : null,
        last ? styles.cellLast : null,
      ]}
    >
      {children}
      {last ? null : <CellDivider />}
    </View>
  );
};

export interface WorkspaceListGroupProps {
  readonly children: ReactNode;
  /** A short action beside the label, for example "See all". */
  readonly action?: { readonly label: string; readonly onPress: () => void };
  /** One sentence under the group that explains how it works. */
  readonly footer?: string;
  readonly label?: string;
}

/** An inset group: rounded, borderless, with hairlines between its rows. */
export const WorkspaceListGroup = ({ action, children, footer, label }: WorkspaceListGroupProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const rows = Children.toArray(children);

  return (
    <View style={styles.groupStack}>
      {label === undefined ? null : (
        <View style={styles.groupHeader}>
          <Text
            accessibilityRole="header"
            style={[typeStyle("md", { weight: 600 }), styles.groupLabel, { color: palette.text }]}
          >
            {label}
          </Text>
          {action === undefined ? null : (
            <Pressable
              accessibilityLabel={`${action.label}: ${label}`}
              accessibilityRole="button"
              hitSlop={14}
              onPress={action.onPress}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Text style={[typeStyle("sm", { weight: 500 }), { color: palette.accent }]}>{action.label}</Text>
            </Pressable>
          )}
        </View>
      )}
      <View style={[styles.group, { backgroundColor: palette.surface }]}>
        {rows.map((row, index) => (
          // toArray gives every child a stable key derived from its own.
          <Fragment key={typeof row === "object" && "key" in row ? row.key : index}>
            {index === 0 ? null : <CellDivider />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer === undefined ? null : (
        <Text style={[typeStyle("xs"), styles.groupFooter, { color: palette.text2 }]}>{footer}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cell: {
    overflow: "hidden",
  },
  cellFirst: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
  },
  cellLast: {
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
  },
  divider: {
    height: 0.5,
    marginLeft: spacing.s4,
  },
  group: {
    borderRadius: radii.xl,
    overflow: "hidden",
  },
  groupFooter: {
    paddingHorizontal: spacing.s4,
  },
  groupHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.s3,
    paddingHorizontal: spacing.s4,
  },
  groupLabel: {
    flex: 1,
  },
  groupStack: {
    gap: spacing.s2,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.s3,
    minHeight: layout.target,
    paddingHorizontal: spacing.s4,
    paddingVertical: 11,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
});
