import { Effect } from "effect";
import { withSkeleton } from "react-zero-skeleton";
import { memo, useCallback, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from "react-native";
import {
  ArrowsClockwise,
  At,
  Bell,
  CalendarBlank,
  ChatCircle,
  type Icon as PhosphorIcon,
  UserPlus,
} from "phosphor-react-native";

import { WorkspaceEmptyState } from "@/components/workspace/workspace-empty-state";
import { WorkspaceIconTile } from "@/components/workspace/workspace-icon-tile";
import { WorkspaceLoadingRegion } from "@/components/workspace/workspace-loading";
import { WorkspaceListGroup, WorkspacePressableRow } from "@/components/workspace/workspace-list-row";
import { useSpring } from "@/components/workspace/workspace-motion";
import { WorkspaceListScreen } from "@/components/workspace/workspace-screen";
import { WorkspaceSegmentedControl } from "@/components/workspace/workspace-segmented-control";
import { useErrorToast } from "@/components/workspace/error-toast-context";
import { failureMessage, WorkspaceErrorState } from "@/components/workspace/workspace-error-state";
import type { AppFailure } from "@/errors";
import {
  markAllInboxRead,
  markInboxItemRead,
  splitInbox,
  type InboxItem,
} from "@/features/inbox/queries";
import { sentenceCase, timeAgo } from "@/features/workspace/display-text";
import { useApiMutation, type ApiContextValue, type KeysContextValue } from "@/runtime/api-hooks";
import { inboxKeys } from "@/runtime/query-keys";
import { useHapticFeedback } from "@/runtime/haptics-hooks";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { radii, spacing, theme } from "@/theme/native-theme";

export interface InboxScreenProps {
  /** Null while the session restores; the screen then only renders its skeleton. */
  readonly api: ApiContextValue | null;
  /** Set only when there is nothing cached to show. */
  readonly failure?: AppFailure | null;
  /** More pages exist beyond `items`. */
  readonly hasNextPage?: boolean;
  readonly isFetchingNextPage?: boolean;
  readonly isLoading: boolean;
  readonly items: readonly InboxItem[];
  readonly keys: KeysContextValue | null;
  /** Fetches the next page; the screen calls it near the end of the list. */
  readonly onLoadMore?: () => void;
  readonly onOpenTask: (taskId: string) => void;
  readonly onRetry?: () => void;
}

const MARK_FAILED = "Could not update the inbox.";

const keyOfItem = (item: InboxItem): string => item.id;

const noop = (): void => undefined;

interface InboxRowProps {
  readonly createdAt: string;
  readonly id: string;
  readonly onPress: (id: string, taskId: string | null, unread: boolean) => void;
  readonly projectName: string | null;
  readonly taskId: string | null;
  readonly text: string;
  readonly type: string;
  readonly unread: boolean;
}

/** Icons for the notification kinds the server sends; anything new falls back to a bell. */
const TYPE_ICONS: Readonly<Record<string, PhosphorIcon>> = {
  assignment: UserPlus,
  comment: ChatCircle,
  due: CalendarBlank,
  mention: At,
  status: ArrowsClockwise,
};

/** Shrinks away when the item is read. */
const UnreadDot = ({ unread }: { readonly unread: boolean }) => {
  const { isDark } = useTheme();
  const progress = useSpring(unread ? 1 : 0);
  return (
    <Animated.View
      style={[
        styles.unreadDot,
        {
          backgroundColor: (isDark ? theme.dark : theme.light).accent,
          opacity: progress,
          transform: [{ scale: progress }],
        },
      ]}
    />
  );
};

/** One notification row; takes primitives and one shared handler so memo holds. */
const InboxRow = memo(function InboxRow({ createdAt, id, onPress, projectName, taskId, text, type, unread }: InboxRowProps) {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const press = useCallback(() => onPress(id, taskId, unread), [id, onPress, taskId, unread]);

  const TypeIcon = TYPE_ICONS[type] ?? Bell;

  return (
    <WorkspacePressableRow
      accessibilityLabel={`${unread ? "Unread" : "Read"}: ${text}`}
      onPress={press}
      style={styles.item}
    >
      <WorkspaceIconTile tone={unread ? "accent" : "neutral"}>
        {(color) => <TypeIcon color={color} size={20} weight={unread ? "fill" : "regular"} />}
      </WorkspaceIconTile>
      <View style={styles.itemText}>
        <Text style={[typeStyle("sm", { weight: unread ? 600 : 400 }), { color: palette.text }]}>{text}</Text>
        <Text style={[typeStyle("xs"), { color: palette.text2 }]}>
          {sentenceCase(type)}
          {projectName === null ? "" : ` · ${projectName}`}
        </Text>
      </View>
      <View style={styles.itemEnd}>
        <Text style={[typeStyle("xs"), { color: palette.text2 }]}>{timeAgo(createdAt, new Date())}</Text>
        <UnreadDot unread={unread} />
      </View>
    </WorkspacePressableRow>
  );
});

/** Typical-length rows so Skelter sizes its bones like real notifications. */
const SKELETON_ROWS: readonly { readonly id: string; readonly text: string; readonly type: string }[] = [
  { id: "skeleton-inbox-1", text: "Priya assigned you Update pricing page copy", type: "assignment" },
  { id: "skeleton-inbox-2", text: "Marco commented on Fix checkout validation", type: "comment" },
  { id: "skeleton-inbox-3", text: "Review requested on Homepage hero redesign", type: "status" },
];

const SkeletonRows = ({ rows }: { readonly rows: typeof SKELETON_ROWS }) => (
  <WorkspaceListGroup>
    {rows.map((row) => (
      <InboxRow
        createdAt="2026-01-01T00:00:00.000Z"
        id={row.id}
        key={row.id}
        onPress={noop}
        projectName="Website relaunch"
        taskId={null}
        text={row.text}
        type={row.type}
        unread
      />
    ))}
  </WorkspaceListGroup>
);

const SkelterInboxRows = withSkeleton(SkeletonRows);

const NO_ITEMS: readonly InboxItem[] = [];

/** The inbox: All/Unread tabs, per-item read marks, a mark-all action and paging. */
export const InboxScreen = ({
  api,
  failure = null,
  hasNextPage = false,
  isFetchingNextPage = false,
  isLoading,
  items,
  keys,
  onLoadMore,
  onOpenTask,
  onRetry,
}: InboxScreenProps) => {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const showError = useErrorToast();
  const haptic = useHapticFeedback();
  // The ref blocks a second press in the same frame; isPending disables the action.
  const markingAllRef = useRef(false);

  const onWriteError = (failed: AppFailure | undefined): void => {
    haptic("error");
    showError(failed === undefined ? MARK_FAILED : failureMessage(failed));
  };

  const markRead = useApiMutation<string, unknown>({
    invalidates: [inboxKeys.all],
    onError: onWriteError,
    program: (id) =>
      api === null || keys === null
        ? Effect.void
        : keys.run(`read-${id}`, (key) => markInboxItemRead(api, key, id)),
  });
  const markAll = useApiMutation<void, unknown>({
    invalidates: [inboxKeys.all],
    onError: onWriteError,
    onSettled: () => {
      markingAllRef.current = false;
    },
    // Runs after the refetch, so the buzz lands with the cleared unread marks.
    onSuccess: () => haptic("success"),
    program: () =>
      api === null || keys === null
        ? Effect.void
        : keys.run("read-all", (key) => markAllInboxRead(api, key)),
  });

  const markReadNow = markRead.mutate;
  const markAllNow = markAll.mutate;
  const ready = api !== null && keys !== null;
  const handlePress = useCallback(
    (id: string, taskId: string | null, unread: boolean): void => {
      if (ready && unread) markReadNow(id);
      if (taskId !== null) onOpenTask(taskId);
    },
    [markReadNow, onOpenTask, ready],
  );
  const renderItem = useCallback<ListRenderItem<InboxItem>>(
    ({ item }) => (
      <InboxRow
        createdAt={item.createdAt}
        id={item.id}
        onPress={handlePress}
        projectName={item.projectName}
        taskId={item.taskId}
        text={item.text}
        type={item.type}
        unread={item.readAt === null}
      />
    ),
    [handlePress],
  );
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) onLoadMore?.();
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  const pressMarkAll = (): void => {
    if (!ready || markingAllRef.current) return;
    markingAllRef.current = true;
    markAllNow();
  };

  const groups = splitInbox(items);
  const visible = tab === "all" ? groups.all : groups.unread;
  const showRows = failure === null && !isLoading;

  let empty: ReactNode;
  if (failure !== null) {
    empty = <WorkspaceErrorState failure={failure} onRetry={onRetry ?? noop} />;
  } else if (isLoading) {
    empty = (
      <WorkspaceLoadingRegion isLoading label="Loading inbox">
        <SkelterInboxRows hasSkeleton isLoading rows={SKELETON_ROWS} />
      </WorkspaceLoadingRegion>
    );
  } else if (tab === "unread" && hasNextPage) {
    // The loaded pages hold no unread items, but older pages may.
    empty = (
      <WorkspaceEmptyState
        action={{ label: isFetchingNextPage ? "Loading…" : "Load older", onPress: loadMore }}
        message="No unread items in the notifications loaded so far."
        title="Nothing unread yet"
      />
    );
  } else {
    empty = <WorkspaceEmptyState message="You are all caught up." title="Inbox zero" />;
  }

  const header = showRows ? (
    <View style={styles.tabs}>
      <WorkspaceSegmentedControl
        onChange={setTab}
        options={[
          { label: `All ${groups.all.length}`, value: "all" },
          { label: `Unread ${groups.unread.length}`, value: "unread" },
        ]}
        value={tab}
      />
      {groups.unread.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: markAll.isPending }}
          disabled={markAll.isPending}
          onPress={pressMarkAll}
          style={({ pressed }) => [styles.markAll, { opacity: pressed || markAll.isPending ? 0.6 : 1 }]}
        >
          <Text style={[typeStyle("sm", { weight: 500 }), { color: palette.accent }]}>Mark all read</Text>
        </Pressable>
      ) : null}
    </View>
  ) : undefined;

  return (
    <WorkspaceListScreen
      data={showRows ? visible : NO_ITEMS}
      empty={empty}
      footer={
        isFetchingNextPage ? (
          <ActivityIndicator accessibilityLabel="Loading more" style={styles.footer} />
        ) : undefined
      }
      header={header}
      keyExtractor={keyOfItem}
      motionKey={tab}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      renderItem={renderItem}
      title="Inbox"
    />
  );
};

const styles = StyleSheet.create({
  footer: {
    paddingVertical: spacing.s4,
  },
  item: {
    alignItems: "flex-start",
  },
  itemEnd: {
    alignItems: "flex-end",
    gap: spacing.s2,
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  markAll: {
    alignSelf: "flex-end",
    justifyContent: "center",
    // The 48pt target already spaces the text from the rows below.
    marginBottom: -spacing.s3,
    minHeight: 48,
    paddingHorizontal: spacing.s2,
  },
  tabs: {
    gap: spacing.s1,
  },
  unreadDot: {
    borderRadius: radii.full,
    height: 10,
    width: 10,
  },
});
