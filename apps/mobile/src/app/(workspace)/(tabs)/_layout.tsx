import { GlassTabs, type TabItem } from "@/features/navigation/glass-tabs";
import { mobileTabs } from "@/features/navigation/navigation-data";

const ROUTES: Readonly<Record<string, string>> = { "/": "index", "/inbox": "inbox", "/my-tasks": "my-tasks" };

const TABS: readonly TabItem[] = [
  ...mobileTabs.map(({ href, icon, label }) => ({ icon, label, route: ROUTES[href] ?? href })),
  { icon: "SquaresFour", label: "More", route: "more" },
];

/** The staff tabs. Each keeps its own scroll position and filters while another is open. */
export default function WorkspaceTabsLayout() {
  return <GlassTabs items={TABS} />;
}
