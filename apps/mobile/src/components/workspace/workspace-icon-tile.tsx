import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { theme } from "@/theme/native-theme";

export type TileTone = "accent" | "amber" | "green" | "neutral" | "red";

export interface WorkspaceIconTileProps {
  /** Gets the tone's strong color for the icon or text inside. */
  readonly children: (color: string) => ReactNode;
  readonly tone?: TileTone;
}

/** The small tinted square that leads a row. */
export const WorkspaceIconTile = ({ children, tone = "accent" }: WorkspaceIconTileProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const tones: Record<TileTone, readonly [background: string, color: string]> = {
    accent: [palette.accentSoft, palette.accent],
    amber: [palette.amberSoft, palette.amber],
    green: [palette.greenSoft, palette.green],
    neutral: [palette.surface3, palette.text2],
    red: [palette.redSoft, palette.red],
  };
  const [background, color] = tones[tone];

  return <View style={[styles.tile, { backgroundColor: background }]}>{children(color)}</View>;
};

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    borderRadius: 10,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
});
