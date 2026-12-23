import { GlassTabs, type TabItem } from "@/features/navigation/glass-tabs";

const TABS: readonly TabItem[] = [
  { icon: "House", label: "Home", route: "index" },
  { icon: "CheckCircle", label: "Approvals", route: "approvals" },
  { icon: "Bell", label: "Updates", route: "notifications" },
  { icon: "UserCircle", label: "Account", route: "account" },
];

/** The client tabs. */
export default function PortalTabsLayout() {
  return <GlassTabs items={TABS} />;
}
