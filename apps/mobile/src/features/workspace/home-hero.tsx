import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { FixedLabel, ProgressRing, RollingNumber } from "@/components/workspace/workspace-motion";
import { typeStyle } from "@/theme/type-scale";
import { useTheme } from "@/theme/theme-provider";
import { radii, spacing, theme } from "@/theme/native-theme";

export interface HomeTotals {
  /** The mean progress of the listed projects, 0 to 100. */
  readonly averageProgress: number;
  readonly bugs: number;
  readonly moreBugs: boolean;
  readonly moreProjects: boolean;
  readonly openTasks: number;
  readonly projects: number;
}

const RING_SIZE = 84;
const TRACK = "rgba(255, 255, 255, 0.25)";

const Figure = ({ label, more, value }: { readonly label: string; readonly more: boolean; readonly value: number }) => {
  const { isDark } = useTheme();
  const { onHero } = isDark ? theme.dark : theme.light;
  return (
    <View style={styles.figure}>
      <Text style={[typeStyle("xs"), { color: onHero }]}>{label}</Text>
      <RollingNumber
        label={`${value}${more ? "+" : ""}`}
        style={[typeStyle("md", { weight: 600 }), { color: onHero }]}
        value={value}
      />
    </View>
  );
};

/**
 * The card that opens Home: open work at a glance. It stays on screen while the
 * data loads, so the numbers roll up and the ring sweeps in place of a skeleton.
 */
export const HomeHero = ({ totals }: { readonly totals: HomeTotals }) => {
  const { isDark } = useTheme();
  const { heroEnd, heroStart, onHero } = isDark ? theme.dark : theme.light;
  const more = totals.moreProjects ? "+" : "";

  return (
    <View style={[styles.card, { backgroundColor: heroStart }]}>
      {/* The wrapper spans the card; a percentage size on the Svg itself would exclude the card's padding. */}
      <View style={StyleSheet.absoluteFill}>
        <Svg height="100%" width="100%">
          <Defs>
            <LinearGradient id="hero" x1="0" x2="1" y1="0" y2="1">
              <Stop offset="0" stopColor={heroStart} />
              <Stop offset="1" stopColor={heroEnd} />
            </LinearGradient>
          </Defs>
          <Rect fill="url(#hero)" height="100%" width="100%" />
        </Svg>
      </View>
      <View style={styles.top}>
        <View style={styles.lead}>
          <Text style={[typeStyle("sm"), { color: onHero }]}>Open tasks</Text>
          <RollingNumber
            label={`${totals.openTasks}${more}`}
            style={[typeStyle("2xl", { weight: 700 }), { color: onHero }]}
            value={totals.openTasks}
          />
        </View>
        <View accessibilityLabel={`Average progress ${totals.averageProgress}%`} accessible>
          <ProgressRing
            color={onHero}
            fraction={totals.averageProgress / 100}
            size={RING_SIZE}
            stroke={8}
            trackColor={TRACK}
          >
            <FixedLabel style={[typeStyle("md", { weight: 700 }), { color: onHero }]}>
              {`${totals.averageProgress}%`}
            </FixedLabel>
          </ProgressRing>
        </View>
      </View>
      <View style={styles.figures}>
        <Figure label="Projects" more={totals.moreProjects} value={totals.projects} />
        <Figure label="Bugs" more={totals.moreBugs} value={totals.bugs} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    gap: spacing.s4,
    overflow: "hidden",
    padding: spacing.s5,
  },
  figure: {
    flex: 1,
    gap: 2,
  },
  figures: {
    flexDirection: "row",
    gap: spacing.s3,
  },
  lead: {
    flex: 1,
    gap: 2,
  },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.s3,
  },
});
