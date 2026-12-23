import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Plus } from "phosphor-react-native";

import { AnimatedPressable, usePressScale } from "@/components/workspace/workspace-press-scale";

import { WorkspaceListGroup, WorkspacePressableRow } from "@/components/workspace/workspace-list-row";
import { WorkspaceSheet } from "@/components/workspace/workspace-sheet";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { radii, shadows, spacing, theme } from "@/theme/native-theme";

interface CreateAction {
  readonly label: string;
  readonly onPress: () => void;
}

export interface WorkspaceCreateMenuProps {
  readonly actions: readonly CreateAction[];
}

/** The floating create button; opens a sheet of actions. */
export const WorkspaceCreateMenu = ({ actions }: WorkspaceCreateMenuProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const [open, setOpen] = useState(false);
  const press = usePressScale();

  return (
    <>
      <AnimatedPressable
        accessibilityLabel="Create"
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[
          styles.fab,
          {
            backgroundColor: palette.accent,
            boxShadow: (isDark ? shadows.dark : shadows.light).pop,
          },
          press.pressStyle,
        ]}
      >
        <Plus color={palette.onAccent} size={24} weight="bold" />
      </AnimatedPressable>
      <WorkspaceSheet onClose={() => setOpen(false)} title="Create" visible={open}>
        <WorkspaceListGroup>
        {actions.map((action) => (
          <WorkspacePressableRow
            accessibilityRole="button"
            key={action.label}
            onPress={() => {
              setOpen(false);
              action.onPress();
            }}
          >
            <Text style={[typeStyle("md"), { color: palette.text }]}>{action.label}</Text>
          </WorkspacePressableRow>
        ))}
        </WorkspaceListGroup>
      </WorkspaceSheet>
    </>
  );
};

export interface WorkspaceAccountMenuProps {
  readonly email: string;
  readonly name: string;
  readonly onClose: () => void;
  readonly onSignOut: () => void;
  readonly visible: boolean;
}

/** The account sheet: identity header plus a sign-out action. */
export const WorkspaceAccountMenu = ({
  email,
  name,
  onClose,
  onSignOut,
  visible,
}: WorkspaceAccountMenuProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;

  return (
    <WorkspaceSheet onClose={onClose} title="Account" visible={visible}>
      <View style={styles.identity}>
        <Text style={[typeStyle("md", { weight: 600 }), { color: palette.text }]}>{name}</Text>
        <Text style={[typeStyle("sm"), { color: palette.text3 }]}>{email}</Text>
      </View>
      <WorkspaceListGroup>
      <WorkspacePressableRow
        accessibilityRole="button"
        onPress={() => {
          onClose();
          onSignOut();
        }}
      >
        <Text style={[typeStyle("md", { weight: 500 }), { color: palette.red }]}>Sign out</Text>
      </WorkspacePressableRow>
      </WorkspaceListGroup>
    </WorkspaceSheet>
  );
};

export interface WorkspaceSearchPaletteProps {
  readonly children: ReactNode;
  readonly input: ReactNode;
  readonly onClose: () => void;
  readonly visible: boolean;
}

/** The full-height search overlay; the screen supplies the input and results. */
export const WorkspaceSearchPalette = ({
  children,
  input,
  onClose,
  visible,
}: WorkspaceSearchPaletteProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;

  if (!visible) {
    return null;
  }

  return (
    <View accessibilityViewIsModal style={styles.paletteHost}>
      <Pressable
        accessibilityLabel="Close search"
        onPress={onClose}
        style={[styles.overlay, { backgroundColor: palette.overlay }]}
        testID="search-overlay"
      />
      <View style={[styles.palettePanel, { backgroundColor: palette.surface }]}>
        <View style={styles.searchRow}>
          {input}
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
            <Text style={[typeStyle("md", { weight: 500 }), { color: palette.accent }]}>Cancel</Text>
          </Pressable>
        </View>
        <View style={styles.results}>{children}</View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fab: {
    alignItems: "center",
    borderRadius: radii.full,
    bottom: 84,
    height: 56,
    justifyContent: "center",
    position: "absolute",
    right: 20,
    width: 56,
  },
  identity: {
    gap: 2,
    paddingBottom: spacing.s2,
  },
  overlay: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  paletteHost: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 30,
  },
  palettePanel: {
    flex: 1,
    paddingTop: spacing.s4,
    paddingHorizontal: spacing.s4,
  },
  results: {
    flex: 1,
    marginTop: spacing.s3,
  },
  searchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.s3,
  },
});
