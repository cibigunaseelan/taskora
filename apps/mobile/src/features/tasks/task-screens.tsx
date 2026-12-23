import type { Effect } from "effect";
import { withSkeleton } from "react-zero-skeleton";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import type { AppFailure } from "@/errors";
import { StyleSheet, Text, View, type ListRenderItem } from "react-native";
import {
  CheckCircle,
  CircleDashed,
  CircleHalf,
  CircleIcon,
  DotsThreeCircle,
  type Icon as PhosphorIcon,
  type IconWeight,
} from "phosphor-react-native";

import { WorkspaceChip } from "@/components/workspace/workspace-chip";
import { WorkspaceCompletionCircle } from "@/components/workspace/workspace-completion-circle";
import { WorkspaceEmptyState } from "@/components/workspace/workspace-empty-state";
import { failureMessage } from "@/components/workspace/workspace-error-state";
import { useErrorToast } from "@/components/workspace/error-toast-context";
import { WorkspaceListGroup, WorkspaceListRow } from "@/components/workspace/workspace-list-row";
import { WorkspaceLoadingRegion } from "@/components/workspace/workspace-loading";
import { FixedLabel, ProgressRing, RiseIn } from "@/components/workspace/workspace-motion";
import { WorkspaceListScreen, WorkspaceScreen } from "@/components/workspace/workspace-screen";
import { TaskStatusTrigger } from "@/features/tasks/task-status-sheet";
import { TASK_STATUS_ORDER, taskStatusLabel } from "@api/task-statuses";
import {
  changeTask,
  setSubtaskStatus,
  type TaskPriority,
  type TaskStatus,
} from "@/features/tasks/queries";
import { dueLabel, sentenceCase } from "@/features/workspace/display-text";
import { useApiMutation, type ApiContextValue, type KeysContextValue } from "@/runtime/api-hooks";
import { taskKeys } from "@/runtime/query-keys";
import { useHapticFeedback } from "@/runtime/haptics-hooks";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { radii, spacing, theme } from "@/theme/native-theme";

const STATUS_FILTERS: readonly (TaskStatus | "all")[] = ["all", ...TASK_STATUS_ORDER];

export interface TaskRowModel {
  readonly dueAt: string | null;
  readonly id: string;
  readonly priority: TaskPriority;
  readonly projectName: string;
  readonly status: TaskStatus;
  readonly title: string;
}

/** Filters the task list to one status (pure; pinned by tests). */
export const filterTasks = <T extends { readonly status: TaskStatus }>(
  tasks: readonly T[],
  status: TaskStatus | "all",
): readonly T[] => (status === "all" ? tasks : tasks.filter((task) => task.status === status));

interface MyTasksContentProps {
  readonly onOpenTask: (id: string) => void;
  readonly tasks: readonly TaskRowModel[];
}

/** The status chips; shared by the loaded header and the loading bones. */
const StatusFilters = ({
  filter,
  onChange,
}: {
  readonly filter: TaskStatus | "all";
  readonly onChange: (status: TaskStatus | "all") => void;
}) => (
  <View style={styles.filters}>
    {STATUS_FILTERS.map((status) => (
      <WorkspaceChip
        key={status}
        label={status === "all" ? "All" : taskStatusLabel(status)}
        onPress={() => onChange(status)}
        selected={filter === status}
      />
    ))}
  </View>
);

/** The loading body only: Skelter measures it, so it mirrors the real chips and rows. */
const MyTasksPlaceholder = ({ tasks }: { readonly tasks: readonly TaskRowModel[] }) => (
  <View style={styles.content}>
    <StatusFilters filter="all" onChange={noopFilter} />
    <WorkspaceListGroup>
      {tasks.map((task) => (
        <WorkspaceListRow
          key={task.id}
          leading={<StatusMark status={task.status} />}
          subtitle={taskSubtitle(task)}
          title={task.title}
        />
      ))}
    </WorkspaceListGroup>
  </View>
);

const noopFilter = (): void => undefined;

const SkelterMyTasksPlaceholder = withSkeleton(MyTasksPlaceholder);

const keyOfTask = (task: TaskRowModel): string => task.id;

/** Where a task stands, as a small filled ring; the color is the status's own. */
const StatusMark = ({ status }: { readonly status: TaskStatus }) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const { color, Icon, weight } = {
    backlog: { Icon: CircleDashed, color: palette.stBacklog, weight: "bold" },
    done: { Icon: CheckCircle, color: palette.stDone, weight: "fill" },
    progress: { Icon: CircleHalf, color: palette.stProgress, weight: "fill" },
    review: { Icon: DotsThreeCircle, color: palette.stReview, weight: "fill" },
    todo: { Icon: CircleIcon, color: palette.stTodo, weight: "bold" },
  }[status] as { readonly Icon: PhosphorIcon; readonly color: string; readonly weight: IconWeight };
  return <Icon color={color} size={24} weight={weight} />;
};

/** The day a task is due; red once it has passed. */
const DueNote = ({ dueAt, status }: { readonly dueAt: string; readonly status: TaskStatus }) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const due = dueLabel(dueAt, new Date());
  if (due === null) {
    return null;
  }
  const late = due.overdue && status !== "done";
  return (
    <Text
      accessibilityLabel={late ? `Overdue, ${due.text}` : `Due ${due.text}`}
      style={[typeStyle("xs", { weight: 500 }), { color: late ? palette.red : palette.text2 }]}
    >
      {due.text}
    </Text>
  );
};

const NO_NOTE = <></>;

const taskSubtitle = (task: TaskRowModel): string =>
  task.priority === "none" ? task.projectName : `${task.projectName} · ${sentenceCase(task.priority)}`;

/** One virtualized task row; the open handler takes the id so its identity stays stable. */
const TaskRow = memo(function TaskRow({
  onOpen,
  task,
}: {
  readonly onOpen: (id: string) => void;
  readonly task: TaskRowModel;
}) {
  const open = useCallback(() => onOpen(task.id), [onOpen, task.id]);

  return (
    <WorkspaceListRow
      accessibilityLabel={`Open task ${task.title}`}
      leading={<StatusMark status={task.status} />}
      onPress={open}
      subtitle={taskSubtitle(task)}
      title={task.title}
      // Undated rows keep the slot empty: one lone chevron among dates reads as a different kind of row.
      trailing={task.dueAt === null ? NO_NOTE : <DueNote dueAt={task.dueAt} status={task.status} />}
    />
  );
});

/** The My tasks screen; the title stays real while the rows load. */
export const MyTasksScreen = ({ isLoading, onOpenTask, tasks }: MyTasksContentProps & { readonly isLoading: boolean }) => {
  const [filter, setFilter] = useState<TaskStatus | "all">("all");
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const visible = useMemo(() => filterTasks(tasks, filter), [tasks, filter]);
  const renderItem = useCallback<ListRenderItem<TaskRowModel>>(
    ({ item }) => <TaskRow onOpen={onOpenTask} task={item} />,
    [onOpenTask],
  );

  if (isLoading) {
    return (
      <WorkspaceListScreen
        data={NO_TASKS}
        empty={
          <WorkspaceLoadingRegion isLoading label="Loading my tasks">
            <SkelterMyTasksPlaceholder hasSkeleton isLoading tasks={tasks} />
          </WorkspaceLoadingRegion>
        }
        keyExtractor={keyOfTask}
        renderItem={renderItem}
        title="My tasks"
      />
    );
  }

  return (
    <WorkspaceListScreen
      data={visible}
      empty={<WorkspaceEmptyState message="No tasks in this view." title="Nothing here" />}
      footer={
        <Text style={[typeStyle("xs"), styles.count, { color: palette.text3 }]}>
          {visible.length} of {tasks.length} tasks
        </Text>
      }
      header={<StatusFilters filter={filter} onChange={setFilter} />}
      keyExtractor={keyOfTask}
      motionKey={filter}
      renderItem={renderItem}
      title="My tasks"
    />
  );
};

const NO_TASKS: readonly TaskRowModel[] = [];

export interface TaskDetailModel {
  readonly projectName: string;
  readonly status: TaskStatus;
  readonly subtasks: readonly { readonly completed: boolean; readonly id: string; readonly title: string }[];
  readonly title: string;
  readonly version: number;
}

/** One task write: its intent key, the program, and how to drop its optimistic override. */
interface TaskWrite {
  readonly intent: string;
  readonly settle: () => void;
  readonly write: Effect.Effect<unknown, AppFailure>;
}

interface TaskDetailContentProps {
  /** Null while the session restores; the screen then only renders its skeleton. */
  readonly api: ApiContextValue | null;
  readonly keys: KeysContextValue | null;
  readonly task: TaskDetailModel;
  readonly taskId: string;
}

/**
 * The task detail body: status mover and subtasks, each write under its own
 * key. A status or subtask shows its new value at once and goes back if the
 * server refuses the change.
 */
const TaskDetailContent = ({ api, keys, task, taskId }: TaskDetailContentProps) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const showError = useErrorToast();
  const haptic = useHapticFeedback();
  const [shownStatus, setShownStatus] = useState<TaskStatus | undefined>(undefined);
  const [shownSubtasks, setShownSubtasks] = useState<Readonly<Record<string, boolean>>>({});
  const status = shownStatus ?? task.status;
  // A second tap while an intent's write is pending would reuse its
  // idempotency key and get the first tap's replayed result, so it is ignored.
  const pendingIntents = useRef(new Set<string>());

  // Every write refreshes the task on success or reports the failure, then
  // drops its optimistic override so the screen shows the server's value.
  // The callbacks live on the hook, not on `mutate`: two writes can be in
  // flight (a subtask and the status), and per-call callbacks only fire for
  // the latest call.
  const { mutate } = useApiMutation<TaskWrite, unknown>({
    invalidates: [taskKeys.all],
    mutationKey: [...taskKeys.all, "write"],
    onError: (failure) => {
      haptic("error");
      showError(failure === undefined ? "Could not update the task." : failureMessage(failure));
    },
    onSettled: ({ intent, settle }) => {
      pendingIntents.current.delete(intent);
      settle();
    },
    program: ({ write }) => write,
  });
  const run = (intent: string, write: Effect.Effect<unknown, AppFailure>, settle: () => void): void =>
    mutate({ intent, settle, write });

  const claimIntent = (intent: string): boolean => {
    if (pendingIntents.current.has(intent)) return false;
    pendingIntents.current.add(intent);
    return true;
  };

  const moveTo = (next: TaskStatus): void => {
    const intent = `move-${taskId}`;
    if (api === null || keys === null || next === status || !claimIntent(intent)) return;
    haptic("light");
    setShownStatus(next);
    run(
      intent,
      keys.run(intent, (key) =>
        changeTask(api, key, taskId, { expectedVersion: task.version, status: next }),
      ),
      () => setShownStatus(undefined),
    );
  };

  const toggleSubtask = (subtask: TaskDetailModel["subtasks"][number]): void => {
    const intent = `toggle-${subtask.id}`;
    if (api === null || keys === null || !claimIntent(intent)) return;
    const completed = !(shownSubtasks[subtask.id] ?? subtask.completed);
    haptic("light");
    setShownSubtasks((current) => ({ ...current, [subtask.id]: completed }));
    run(
      intent,
      keys.run(intent, (key) =>
        setSubtaskStatus(api, key, taskId, subtask.id, task.version, completed),
      ),
      () =>
        setShownSubtasks((current) => {
          const { [subtask.id]: _settled, ...rest } = current;
          return rest;
        }),
    );
  };

  const isDone = (subtask: TaskDetailModel["subtasks"][number]): boolean =>
    shownSubtasks[subtask.id] ?? subtask.completed;
  const doneCount = task.subtasks.filter(isDone).length;
  const total = task.subtasks.length;

  return (
    <View style={styles.content}>
      <RiseIn>
        <View style={styles.meta}>
          <Text style={[typeStyle("sm"), { color: palette.text2 }]}>{task.projectName}</Text>
          <TaskStatusTrigger current={status} onMove={moveTo} />
        </View>
      </RiseIn>
      {total === 0 ? null : (
        <RiseIn index={1}>
          <View style={[styles.progress, { backgroundColor: palette.surface }]}>
            <ProgressRing
              color={palette.green}
              fraction={doneCount / total}
              size={56}
              stroke={7}
              trackColor={palette.surface3}
            >
              <FixedLabel style={[typeStyle("xs", { weight: 700 }), { color: palette.text }]}>
                {`${Math.round((doneCount / total) * 100)}%`}
              </FixedLabel>
            </ProgressRing>
            <View style={styles.progressText}>
              <Text style={[typeStyle("md", { weight: 600 }), { color: palette.text }]}>
                {doneCount === total ? "All subtasks done" : `${doneCount} of ${total} done`}
              </Text>
              <Text style={[typeStyle("xs"), { color: palette.text2 }]}>
                {doneCount === total ? "Nothing left on this task." : `${total - doneCount} still open`}
              </Text>
            </View>
          </View>
        </RiseIn>
      )}
      {total === 0 ? null : (
        <RiseIn index={2}>
          <WorkspaceListGroup label="Subtasks">
            {task.subtasks.map((subtask) => {
              const completed = isDone(subtask);
              return (
                <WorkspaceListRow
                  accessibilityLabel={`Toggle subtask ${subtask.title}`}
                  key={subtask.id}
                  onPress={() => toggleSubtask(subtask)}
                  leading={<WorkspaceCompletionCircle done={completed} />}
                  title={subtask.title}
                  trailing={
                    <Text style={[typeStyle("sm"), { color: palette.text2 }]}>
                      {completed ? "Done" : "Open"}
                    </Text>
                  }
                />
              );
            })}
          </WorkspaceListGroup>
        </RiseIn>
      )}
    </View>
  );
};

const SkelterTaskDetailContent = withSkeleton(TaskDetailContent);

/**
 * The task detail screen. The title is the task's own, so while it loads the
 * header reads a neutral "Task" instead of a placeholder posing as real text.
 */
export const TaskDetailScreen = ({ isLoading, ...props }: TaskDetailContentProps & { readonly isLoading: boolean }) => (
  <WorkspaceScreen title={isLoading ? "Task" : props.task.title}>
    <WorkspaceLoadingRegion isLoading={isLoading} label="Loading task">
      <SkelterTaskDetailContent hasSkeleton={isLoading} isLoading={isLoading} {...props} />
    </WorkspaceLoadingRegion>
  </WorkspaceScreen>
);

const styles = StyleSheet.create({
  content: {
    // Matches WorkspaceScreen's content gap, which no longer reaches these children.
    gap: spacing.s4,
  },
  count: {
    textAlign: "center",
  },
  filters: {
    columnGap: spacing.s2,
    flexDirection: "row",
    flexWrap: "wrap",
    // The chips' touch areas reach 6pt past them on each side.
    rowGap: spacing.s3,
  },
  meta: {
    gap: spacing.s3,
  },
  progress: {
    alignItems: "center",
    borderRadius: radii.xl,
    flexDirection: "row",
    gap: spacing.s4,
    padding: spacing.s4,
  },
  progressText: {
    flex: 1,
    gap: 2,
  },
});
