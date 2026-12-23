import { Redirect } from "expo-router";

import { WorkspaceLoadingSurface } from "@/components/workspace/workspace-loading";
import { AREA_HREFS, routeFor } from "@/features/auth/route-for";
import { useSessionState } from "@/features/auth/session-gate";
import { AreaStack } from "@/features/navigation/area-stack";

/** Deep links open over the tabs, so back always leads somewhere. */
export const unstable_settings = { anchor: "(tabs)" };

/** The client area; staff go to the workspace, signed-out users to sign-in. */
export default function PortalLayout() {
  const { restored, state } = useSessionState();
  const area = routeFor(state);

  if (!restored) {
    return <WorkspaceLoadingSurface />;
  }
  if (area !== "portal") {
    return <Redirect href={AREA_HREFS[area]} />;
  }

  return <AreaStack home="/portal" />;
}
