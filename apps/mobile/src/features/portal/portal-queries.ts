import { Effect } from "effect";

import type { AppFailure } from "@/errors";
import { dayLabel, sentenceCase } from "@/features/workspace/display-text";
import type { ListRow } from "@/features/workspace/domain-row";
import type { MobileClient } from "@api/client";
import type { MobileApi } from "@/services/mobile-api";

type Api = MobileApi["Service"];

interface ApprovalItem {
  readonly id: string;
  readonly projectName: string;
  readonly requestedBy: string;
  readonly status: "approved" | "pending" | "rejected";
  readonly title: string;
}

interface PortalNotificationItem {
  readonly createdAt: string;
  readonly id: string;
  readonly readAt: string | null;
  readonly title: string;
}


const call = <A>(api: Api, run: (client: MobileClient) => Promise<A>): Effect.Effect<A, AppFailure> =>
  api.call(run);

/** The client's approvals. */
export const portalApprovalsProgram = (api: Api) =>
  Effect.map(call(api, (client) => client.listPortalApprovals({ query: {} })), (page) => ({
    rows: page.items.map<ListRow>((item) => ({
      id: item.id,
      mark: { icon: "CheckCircle", kind: "icon", tone: item.status === "approved" ? "green" : item.status === "rejected" ? "red" : "amber" },
      subtitle: `${item.projectName} · ${item.requestedBy} · ${sentenceCase(item.status)}`,
      title: item.title,
    })),
  }));

/** The client's portal notifications. */
export const portalNotificationsProgram = (api: Api) =>
  Effect.map(call(api, (client) => client.listPortalNotifications({ query: {} })), (page) => ({
    rows: page.items.map<ListRow>((item) => ({
      id: item.id,
      mark: { icon: "Bell", kind: "icon", tone: item.readAt === null ? "accent" : "neutral" },
      subtitle: `${dayLabel(item.createdAt)}${item.readAt === null ? " · Unread" : ""}`,
      title: item.title,
    })),
  }));
