import type { Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { WorkspaceAvatar } from "@/components/workspace/workspace-avatar";
import { WorkspaceIconTile } from "@/components/workspace/workspace-icon-tile";
import { WorkspaceListGroup, WorkspaceListRow } from "@/components/workspace/workspace-list-row";
import { RiseIn } from "@/components/workspace/workspace-motion";
import { WorkspaceScreen } from "@/components/workspace/workspace-screen";
import { moreGroups } from "@/features/navigation/navigation-data";
import { NavIcon } from "@/features/navigation/nav-icon";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { spacing, theme } from "@/theme/native-theme";

export interface MoreScreenProps {
  readonly name: string | undefined;
  readonly onOpen: (href: Extract<Href, string>) => void;
  readonly role: string;
}

/** Everything the bottom tabs do not hold: every sidebar entry the role may see. */
export const MoreScreen = ({ name, onOpen, role }: MoreScreenProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;

  return (
    <WorkspaceScreen title="More">
      {name === undefined ? null : (
        <RiseIn>
          <WorkspaceListGroup>
            <View style={styles.identity}>
              <WorkspaceAvatar name={name} size={48} />
              <View style={styles.names}>
                <Text style={[typeStyle("md", { weight: 600 }), { color: palette.text }]}>{name}</Text>
                <Text style={[typeStyle("xs"), styles.role, { color: palette.text2 }]}>{role}</Text>
              </View>
            </View>
          </WorkspaceListGroup>
        </RiseIn>
      )}
      {moreGroups.map((group, index) => (
        <RiseIn index={index + 1} key={group.label ?? `group-${index}`}>
          <WorkspaceListGroup {...(group.label === undefined ? {} : { label: group.label })}>
            {group.items
              .filter((item) => item.adminOnly !== true || role === "admin")
              .map((item) => (
                <WorkspaceListRow
                  key={item.href}
                  leading={
                    <WorkspaceIconTile>
                      {(color) => <NavIcon color={color} name={item.icon} size={20} />}
                    </WorkspaceIconTile>
                  }
                  onPress={() => onOpen(item.href)}
                  title={item.label}
                />
              ))}
          </WorkspaceListGroup>
        </RiseIn>
      ))}
    </WorkspaceScreen>
  );
};

const styles = StyleSheet.create({
  identity: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.s3,
    padding: spacing.s4,
  },
  names: {
    flex: 1,
    gap: 2,
  },
  role: {
    textTransform: "capitalize",
  },
});
