import { FONT_FAMILIES, type AppWeight } from "@/theme/fonts";

interface Step {
  readonly line: number;
  readonly size: number;
  readonly tracking: number;
}

/** The iOS text styles: big text is tracked in, small text is left alone. */
const STEPS = {
  /** Caption: tab labels and badges. */
  "2xs": { line: 16, size: 12, tracking: 0.1 },
  /** Footnote: section notes and row subtitles. */
  xs: { line: 18, size: 13, tracking: 0 },
  /** Subhead. */
  sm: { line: 20, size: 15, tracking: -0.1 },
  /** Body and headline. */
  md: { line: 22, size: 17, tracking: -0.2 },
  /** Sheet and dialog titles. */
  lg: { line: 25, size: 20, tracking: -0.3 },
  /** Title 2: figures inside a card. */
  xl: { line: 34, size: 28, tracking: -0.4 },
  /** Large title. */
  "2xl": { line: 41, size: 34, tracking: -0.6 },
} as const satisfies Record<string, Step>;

export type FontSizeName = keyof typeof STEPS;

/** The Dynamic Type ceiling the plan commits to: 200%. */
export const FONT_SCALE_CAP = 2;

/** Clamps a system font scale to the 200% Dynamic Type ceiling (pure). */
export const capFontScale = (scale: number): number =>
    Number.isFinite(scale) && scale > 0 ? Math.min(scale, FONT_SCALE_CAP) : 1;

export interface TypeStyle {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly letterSpacing: number;
  readonly lineHeight: number;
}

export interface TypeStyleOptions {
  readonly mono?: boolean;
  readonly weight?: AppWeight;
}

/** Builds a RN text style from the native scale and the loaded Geist faces. */
export const typeStyle = (
  sizeName: FontSizeName,
  options: TypeStyleOptions = {}
): TypeStyle => {
  const step = STEPS[sizeName];
  const families = options.mono === true ? FONT_FAMILIES.mono : FONT_FAMILIES.sans;
  return {
    fontFamily: families[options.weight ?? 400],
    fontSize: step.size,
    letterSpacing: step.tracking,
    lineHeight: step.line,
  };
};
