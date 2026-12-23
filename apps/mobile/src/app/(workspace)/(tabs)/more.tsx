import { type Href, useRouter } from "expo-router";
import { useCallback } from "react";

import { useSessionState } from "@/features/auth/session-gate";
import { MoreScreen } from "@/features/navigation/more-screen";

export default function MoreRoute() {
  const router = useRouter();
  const { state } = useSessionState();
  const me = state.kind === "authenticated" ? state.me : null;
  const open = useCallback((href: Extract<Href, string>) => router.push(href), [router]);

  return <MoreScreen name={me?.name} onOpen={open} role={me?.role ?? "employee"} />;
}
