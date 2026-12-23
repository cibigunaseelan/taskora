import {
  radii as webRadii,
  shadows as webShadows,
  spacing as webSpacing,
  theme as webTheme,
} from "@/theme/tokens.generated";

/**
 * The phone app's own look, laid over the generated web tokens: grouped grey
 * backgrounds, borderless inset groups, one indigo accent. It keeps the web
 * token names, so a component reads the same key on both platforms and any key
 * not listed here still follows the web palette.
 */
export const theme = {
  dark: {
    ...webTheme.dark,
    accent: "#7d7aff",
    accentLine: "rgba(125, 122, 255, 0.4)",
    accentSoft: "rgba(125, 122, 255, 0.18)",
    amber: "#ff9f0a",
    amberSoft: "rgba(255, 159, 10, 0.18)",
    bg: "#000000",
    border: "#38383a",
    borderStrong: "#636366",
    divider: "#38383a",
    glass: "rgba(28, 28, 30, 0.92)",
    glassEdge: "rgba(255, 255, 255, 0.12)",
    green: "#30d158",
    greenSoft: "rgba(48, 209, 88, 0.18)",
    heroEnd: "#7b3fc4",
    heroStart: "#5856d6",
    onHero: "#ffffff",
    red: "#ff453a",
    redSoft: "rgba(255, 69, 58, 0.18)",
    stBacklog: "#8e8e93",
    stDone: "#30d158",
    stProgress: "#7d7aff",
    stReview: "#ff9f0a",
    stTodo: "#98989f",
    sunken: "#2c2c2e",
    surface: "#1c1c1e",
    surface2: "#2c2c2e",
    surface3: "#2c2c2e",
    text: "#ffffff",
    text2: "#98989f",
    text3: "#98989f",
    text4: "#636366",
    thumb: "#636366",
  },
  light: {
    ...webTheme.light,
    accent: "#5856d6",
    accentLine: "rgba(88, 86, 214, 0.38)",
    accentSoft: "rgba(88, 86, 214, 0.12)",
    amber: "#c93400",
    amberSoft: "rgba(201, 52, 0, 0.12)",
    bg: "#f2f2f7",
    border: "#c6c6c8",
    borderStrong: "#aeaeb2",
    divider: "#c6c6c8",
    glass: "rgba(255, 255, 255, 0.94)",
    glassEdge: "rgba(255, 255, 255, 0.7)",
    green: "#248a3d",
    greenSoft: "rgba(36, 138, 61, 0.12)",
    heroEnd: "#7b3fc4",
    heroStart: "#5856d6",
    onHero: "#ffffff",
    red: "#d70015",
    redSoft: "rgba(215, 0, 21, 0.1)",
    stBacklog: "#8e8e93",
    stDone: "#248a3d",
    stProgress: "#5856d6",
    stReview: "#c93400",
    stTodo: "#6e6e73",
    sunken: "#e9e9ee",
    surface: "#ffffff",
    surface2: "#e9e9ee",
    surface3: "#e9e9ee",
    text: "#000000",
    text2: "#6e6e73",
    text3: "#6e6e73",
    text4: "#aeaeb2",
    thumb: "#ffffff",
  },
} as const;

/** `md` is a control, `xl` an inset group. */
export const radii = { ...webRadii, lg: 14, md: 14, sm: 8, xl: 22 } as const;

export const spacing = webSpacing;

export const shadows = {
  dark: { ...webShadows.dark, float: "0 8px 24px rgba(0, 0, 0, 0.5)", thumb: "0 1px 3px rgba(0, 0, 0, 0.4)" },
  light: { ...webShadows.light, float: "0 8px 24px rgba(0, 0, 0, 0.14)", thumb: "0 1px 4px rgba(0, 0, 0, 0.16)" },
} as const;

export const layout = {
  /** The page gutter every screen shares. */
  gutter: webSpacing.s5,
  /** The smallest touch target. */
  target: 48,
} as const;
