import { createContext } from "react";

/** What the navigator around a screen contributes to its frame. */
export interface ScreenChrome {
  /** Space the floating tab bar covers at the bottom of the screen. */
  readonly bottomBar: number;
  /** Set on pushed screens: shows the back button. */
  readonly onBack?: () => void;
}

export const ScreenChromeContext = createContext<ScreenChrome>({ bottomBar: 0 });
