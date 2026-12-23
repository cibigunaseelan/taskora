import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { WorkspaceAvatar } from "@/components/workspace/workspace-avatar";
import { WorkspaceIconTile, type TileTone } from "@/components/workspace/workspace-icon-tile";
import { WorkspaceListRow } from "@/components/workspace/workspace-list-row";
import { FixedLabel, ProgressBar } from "@/components/workspace/workspace-motion";
import { NavIcon } from "@/features/navigation/nav-icon";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { spacing, theme } from "@/theme/native-theme";

/** What leads a row: a short code, a person's initials or an icon. */
type RowMark =
  | { readonly kind: "avatar" }
  | { readonly kind: "code"; readonly text: string }
  | { readonly icon: string; readonly kind: "icon"; readonly tone?: TileTone };

export interface ListRow {
  readonly id: string;
  readonly kind?: string;
  readonly mark?: RowMark;
  /** Draws a bar under the text; a value over 1 fills it and turns it red. */
  readonly progress?: number;
  readonly subtitle: string | null;
  readonly title: string;
}

const BAR_STAGGER_MS = 60;
/** Rows further down start together, so a long list never lags behind the scroll. */
const MAX_STAGGERED = 6;

const Mark = ({ mark, name }: { readonly mark: RowMark; readonly name: string }) => {
  if (mark.kind === "avatar") {
    return <WorkspaceAvatar name={name} size={36} />;
  }
  if (mark.kind === "code") {
    return (
      <WorkspaceIconTile>
        {(color) => <FixedLabel style={[typeStyle("2xs", { weight: 700 }), { color }]}>{mark.text.slice(0, 3)}</FixedLabel>}
      </WorkspaceIconTile>
    );
  }
  return (
    <WorkspaceIconTile {...(mark.tone === undefined ? {} : { tone: mark.tone })}>
      {(color) => <NavIcon color={color} name={mark.icon} size={20} />}
    </WorkspaceIconTile>
  );
};

export interface DomainRowProps {
  readonly index?: number;
  readonly onPress?: () => void;
  readonly row: ListRow;
}

/** One data-driven row, shared by Home, the workspace lists and the portal. */
export const DomainRow = memo(function DomainRow({ index = 0, onPress, row }: DomainRowProps) {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const leading = row.mark === undefined ? undefined : <Mark mark={row.mark} name={row.title} />;

  if (row.progress !== undefined) {
    return (
      <View style={styles.measured}>
        {leading}
        <View style={styles.measuredBody}>
          <Text style={[typeStyle("md"), { color: palette.text }]}>{row.title}</Text>
          {row.subtitle === null ? null : (
            <Text style={[typeStyle("xs"), { color: palette.text2 }]}>{row.subtitle}</Text>
          )}
          <ProgressBar
            color={row.progress > 1 ? palette.red : palette.accent}
            delay={Math.min(index, MAX_STAGGERED) * BAR_STAGGER_MS}
            fraction={row.progress}
            trackColor={palette.surface3}
          />
        </View>
      </View>
    );
  }

  return (
    <WorkspaceListRow
      {...(leading === undefined ? {} : { leading })}
      {...(onPress === undefined ? {} : { accessibilityLabel: `Open ${row.title}`, onPress })}
      {...(row.subtitle === null ? {} : { subtitle: row.subtitle })}
      title={row.title}
    />
  );
});

const styles = StyleSheet.create({
  measured: {
    flexDirection: "row",
    gap: spacing.s3,
    paddingHorizontal: spacing.s4,
    paddingVertical: spacing.s3,
  },
  measuredBody: {
    flex: 1,
    gap: spacing.s1,
  },
});
