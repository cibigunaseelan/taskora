import { useMemo } from "react";
import { withSkeleton } from "react-zero-skeleton";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Bell, Check, DeviceMobile, Moon, SignOut, Sun } from "phosphor-react-native";

import { WorkspaceEmptyState } from "@/components/workspace/workspace-empty-state";
import { WorkspaceErrorState } from "@/components/workspace/workspace-error-state";
import { WorkspaceIconTile } from "@/components/workspace/workspace-icon-tile";
import { WorkspaceListGroup, WorkspaceListRow, WorkspacePressableRow } from "@/components/workspace/workspace-list-row";
import { WorkspaceLoadingRegion } from "@/components/workspace/workspace-loading";
import { Pop, RiseIn } from "@/components/workspace/workspace-motion";
import { WorkspaceScreen } from "@/components/workspace/workspace-screen";
import { sentenceCase } from "@/features/workspace/display-text";
import { DomainListView } from "@/features/workspace/domain-list-screen";
import { DomainRow, type ListRow } from "@/features/workspace/domain-row";
import { HomeHero, type HomeTotals } from "@/features/workspace/home-hero";
import { listBugs, listProjects, type BugSummary, type ProjectSummary } from "@/features/workspace/queries";
import { useApi, useApiQuery, type ApiContextValue } from "@/runtime/api-hooks";
import { bugKeys, projectKeys } from "@/runtime/query-keys";
import { useHapticFeedback } from "@/runtime/haptics-hooks";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { spacing, theme } from "@/theme/native-theme";
import { Effect } from "effect";

/** Typical-length rows so Skelter sizes its bones like a real home screen. */
const PLACEHOLDER_PROJECTS: readonly ProjectSummary[] = [
  { id: "placeholder-project-1", key: "WEB", name: "Website relaunch", openTasks: 12, progress: 64 },
  { id: "placeholder-project-2", key: "MOB", name: "Mobile onboarding flow", openTasks: 8, progress: 41 },
  { id: "placeholder-project-3", key: "POR", name: "Customer portal refresh", openTasks: 5, progress: 87 },
];

const PLACEHOLDER_BUGS: readonly BugSummary[] = [
  { clientCompanyName: null, id: "placeholder-bug-1", priority: "high", reference: "BUG-142", status: "open", title: "Checkout button overlaps footer" },
  { clientCompanyName: null, id: "placeholder-bug-2", priority: "medium", reference: "BUG-139", status: "in_progress", title: "Pricing table misaligned on iPad" },
  { clientCompanyName: null, id: "placeholder-bug-3", priority: "low", reference: "BUG-131", status: "open", title: "Invoice PDF shows wrong due date" },
];

const BUG_TONES = { high: "red", low: "neutral", medium: "amber", none: "neutral", urgent: "red" } as const;

const projectRowOf = (project: ProjectSummary): ListRow => ({
  id: project.id,
  mark: { kind: "code", text: project.key },
  progress: project.progress / 100,
  subtitle: `${project.openTasks} open · ${project.progress}%`,
  title: project.name,
});

const bugRowOf = (bug: BugSummary): ListRow => ({
  id: bug.id,
  mark: { icon: "Bug", kind: "icon", tone: BUG_TONES[bug.priority] },
  subtitle: `${bug.reference} · ${sentenceCase(bug.status)}`,
  title: bug.title,
});

const HomeContent = ({
  bugs,
  onOpen,
  projects,
}: {
  readonly bugs: readonly BugSummary[];
  readonly onOpen: (href: "/bugs" | "/projects") => void;
  readonly projects: readonly ProjectSummary[];
}) => (
  <View style={styles.content}>
    {projects.length === 0 ? null : (
      <RiseIn index={1}>
        <WorkspaceListGroup action={{ label: "See all", onPress: () => onOpen("/projects") }} label="Projects">
          {projects.map((project, index) => (
            <DomainRow index={index} key={project.id} row={projectRowOf(project)} />
          ))}
        </WorkspaceListGroup>
      </RiseIn>
    )}
    {bugs.length === 0 ? null : (
      <RiseIn index={2}>
        <WorkspaceListGroup action={{ label: "See all", onPress: () => onOpen("/bugs") }} label="Bugs">
          {bugs.map((bug) => (
            <DomainRow key={bug.id} row={bugRowOf(bug)} />
          ))}
        </WorkspaceListGroup>
      </RiseIn>
    )}
  </View>
);

const SkelterHomeContent = withSkeleton(HomeContent);

type ProjectPage = Effect.Success<ReturnType<typeof listProjects>>;
type BugPage = Effect.Success<ReturnType<typeof listBugs>>;

/** The hero's numbers; zeros until the data arrives, so they roll up from nothing. */
const totalsOf = (projectPage: ProjectPage | undefined, bugPage: BugPage | undefined): HomeTotals => {
  const projects = projectPage?.projects ?? [];
  const progress = projects.reduce((sum, project) => sum + project.progress, 0);
  return {
    averageProgress: projects.length === 0 ? 0 : Math.round(progress / projects.length),
    bugs: bugPage?.bugs.length ?? 0,
    moreBugs: bugPage?.hasMore ?? false,
    moreProjects: projectPage?.hasMore ?? false,
    openTasks: projects.reduce((sum, project) => sum + project.openTasks, 0),
    projects: projects.length,
  };
};

/**
 * The workspace home: greeting, totals, project progress and bugs. A null api
 * (session still restoring) renders the same screen in its loading state;
 * without a name the greeting stays a plain "Hello" rather than a fake name.
 */
export const HomeScreen = ({
  api,
  name,
}: {
  readonly api: ApiContextValue | null;
  readonly name: string | undefined;
}) => {
  const projects = useApiQuery({
    enabled: api !== null,
    program: api === null ? Effect.succeed({ hasMore: false, projects: [] }) : listProjects(api),
    queryKey: projectKeys.list(),
  });
  const bugs = useApiQuery({
    enabled: api !== null,
    program: api === null ? Effect.succeed({ bugs: [], hasMore: false }) : listBugs(api),
    queryKey: bugKeys.list(),
  });
  const isLoading = api === null || projects.isPending || bugs.isPending;
  // Cached sections stay on screen when a background refresh fails.
  const failure = (projects.data === undefined ? projects.error : null) ?? (bugs.data === undefined ? bugs.error : null);
  const projectRows = projects.data?.projects ?? [];
  const bugRows = (bugs.data?.bugs ?? []).slice(0, 3);
  const router = useRouter();
  const totals = totalsOf(projects.data, bugs.data);

  return (
      <WorkspaceScreen title={name === undefined ? "Hello" : `Hello, ${name.split(" ")[0] ?? name}`}>
        {failure !== null ? (
          <WorkspaceErrorState
            failure={failure}
            onRetry={() => {
              void projects.refetch();
              void bugs.refetch();
            }}
          />
        ) : !isLoading && projectRows.length === 0 && bugRows.length === 0 ? (
          <WorkspaceEmptyState message="Projects and open bugs show up here." title="Nothing here yet" />
        ) : (
          <>
            <RiseIn>
              <HomeHero totals={totals} />
            </RiseIn>
            <WorkspaceLoadingRegion isLoading={isLoading} label="Loading home">
              <SkelterHomeContent
                bugs={isLoading ? PLACEHOLDER_BUGS : bugRows}
                hasSkeleton={isLoading}
                isLoading={isLoading}
                onOpen={(href) => router.push(href)}
                projects={isLoading ? PLACEHOLDER_PROJECTS : projectRows}
              />
            </WorkspaceLoadingRegion>
          </>
        )}
      </WorkspaceScreen>
  );
};

/** The bugs list: shares the home screen's bugs read. */
export const BugsScreen = () => {
  const api = useApi();
  const bugs = useApiQuery({
    enabled: api !== null,
    program: api === null ? Effect.succeed({ bugs: [], hasMore: false }) : listBugs(api),
    queryKey: bugKeys.list(),
  });
  const rows = useMemo(
    () =>
      (bugs.data?.bugs ?? []).map((bug) => ({
        ...bugRowOf(bug),
        subtitle: `${bug.reference} · ${sentenceCase(bug.status)} · ${sentenceCase(bug.priority)} priority`,
      })),
    [bugs.data],
  );

  return (
    <DomainListView
      emptyMessage="No open bugs."
      emptyTitle="Bugs"
      failure={bugs.data === undefined ? bugs.error : null}
      isLoading={bugs.isPending}
      label="Loading bugs"
      onRetry={() => void bugs.refetch()}
      rows={rows}
      title="Bugs"
    />
  );
};

/** The projects list: shares the home screen's projects read. */
export const ProjectsScreen = () => {
  const api = useApi();
  const projects = useApiQuery({
    enabled: api !== null,
    program: api === null ? Effect.succeed({ hasMore: false, projects: [] }) : listProjects(api),
    queryKey: projectKeys.list(),
  });
  const rows = useMemo(
    () =>
      (projects.data?.projects ?? []).map(projectRowOf),
    [projects.data],
  );

  return (
    <DomainListView
      emptyMessage="No projects yet."
      emptyTitle="Projects"
      failure={projects.data === undefined ? projects.error : null}
      isLoading={projects.isPending}
      label="Loading projects"
      onRetry={() => void projects.refetch()}
      rows={rows}
      title="Projects"
    />
  );
};

const THEME_MODES = ["system", "light", "dark"] as const;
const THEME_ICONS = { dark: Moon, light: Sun, system: DeviceMobile } as const;
const THEME_LABELS: Record<(typeof THEME_MODES)[number], string> = {
  dark: "Dark",
  light: "Light",
  system: "Match system",
};

/** The settings screen: live theme controls through ThemePreferences. */
export const SettingsScreen = ({
  onOpenNotifications,
  onSignOut,
}: {
  readonly onOpenNotifications?: () => void;
  readonly onSignOut: () => void;
}) => {
  const { isDark, mode, setMode } = useTheme();
  const haptic = useHapticFeedback();
  const palette = isDark ? theme.dark : theme.light;

  return (
      <WorkspaceScreen title="Settings">
        <RiseIn>
          <WorkspaceListGroup footer="Taskora follows your phone unless you pick a look here." label="Appearance">
            {THEME_MODES.map((candidate) => {
              const chosen = mode === candidate;
              const ThemeIcon = THEME_ICONS[candidate];
              return (
                <WorkspacePressableRow
                  accessibilityLabel={`Theme ${candidate}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: chosen }}
                  key={candidate}
                  onPress={() => {
                    if (!chosen) haptic("selection");
                    setMode(candidate);
                  }}
                >
                  <WorkspaceIconTile>{(color) => <ThemeIcon color={color} size={20} />}</WorkspaceIconTile>
                  <Text style={[typeStyle("md"), { color: palette.text, flex: 1 }]}>{THEME_LABELS[candidate]}</Text>
                  <Pop active={chosen}>
                    {chosen ? <Check color={palette.accent} size={20} weight="bold" /> : null}
                  </Pop>
                </WorkspacePressableRow>
              );
            })}
          </WorkspaceListGroup>
        </RiseIn>
        {onOpenNotifications === undefined ? null : (
          <RiseIn index={1}>
            <WorkspaceListGroup>
              <WorkspaceListRow
                leading={<WorkspaceIconTile>{(color) => <Bell color={color} size={20} />}</WorkspaceIconTile>}
                onPress={onOpenNotifications}
                title="Notifications"
              />
            </WorkspaceListGroup>
          </RiseIn>
        )}
        <RiseIn index={2}>
          <WorkspaceListGroup>
            <WorkspacePressableRow onPress={onSignOut}>
              <WorkspaceIconTile tone="red">{(color) => <SignOut color={color} size={20} />}</WorkspaceIconTile>
              <Text style={[typeStyle("md"), { color: palette.red }]}>Sign out</Text>
            </WorkspacePressableRow>
          </WorkspaceListGroup>
        </RiseIn>
      </WorkspaceScreen>
  );
};

const styles = StyleSheet.create({
  content: {
    // Matches WorkspaceScreen's content gap, which no longer reaches these children.
    gap: spacing.s6,
  },
});
