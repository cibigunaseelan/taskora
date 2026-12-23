import { Effect } from "effect";
import { useRouter } from "expo-router";
import { Bug } from "phosphor-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { WorkspaceButton } from "@/components/workspace/workspace-button";
import { WorkspaceEmptyState } from "@/components/workspace/workspace-empty-state";
import { WorkspaceErrorState } from "@/components/workspace/workspace-error-state";
import { WorkspaceLoadingRegion } from "@/components/workspace/workspace-loading";
import { WorkspaceScreen } from "@/components/workspace/workspace-screen";
import { PLACEHOLDER_PORTAL_PROJECTS } from "@/features/portal/portal-placeholders";
import { listPortalBugs, listPortalProjects } from "@/features/portal/queries";
import { SkelterListRows } from "@/features/workspace/domain-list-screen";
import type { ListRow } from "@/features/workspace/domain-row";
import { sentenceCase } from "@/features/workspace/display-text";
import { useApi, useApiQuery } from "@/runtime/api-hooks";
import { portalKeys } from "@/runtime/query-keys";
import { useTheme } from "@/theme/theme-provider";
import { typeStyle } from "@/theme/type-scale";
import { spacing, theme } from "@/theme/native-theme";

const BUG_MARK = { icon: "Bug", kind: "icon" } as const;

/** Typical-length reports so Skelter sizes the bug bones like real ones. */
const PLACEHOLDER_BUG_ROWS: readonly ListRow[] = [
  { id: "placeholder-bug-1", mark: BUG_MARK, subtitle: "Acknowledged", title: "Checkout button overlaps footer" },
  { id: "placeholder-bug-2", mark: BUG_MARK, subtitle: "In progress", title: "Pricing table misaligned on iPad" },
  { id: "placeholder-bug-3", mark: BUG_MARK, subtitle: "Submitted", title: "Invoice PDF shows wrong due date" },
];

const toProjectRows = (projects: readonly { readonly id: string; readonly key: string; readonly name: string }[]): readonly ListRow[] =>
  projects.map((project) => ({
    id: project.id,
    mark: { kind: "code", text: project.key },
    subtitle: null,
    title: project.name,
  }));

/** A real section header that lines up like a WorkspaceListGroup label, so only rows are boned. */
const SectionLabel = ({ children, onSeeAll }: { readonly children: string; readonly onSeeAll?: () => void }) => {
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;

  return (
    <View style={styles.sectionLabel}>
      <Text
        accessibilityRole="header"
        style={[typeStyle("md", { weight: 600 }), styles.sectionTitle, { color: palette.text }]}
      >
        {children}
      </Text>
      {onSeeAll === undefined ? null : (
        <Pressable accessibilityLabel={`See all: ${children}`} accessibilityRole="button" hitSlop={14} onPress={onSeeAll}>
          <Text style={[typeStyle("sm", { weight: 500 }), { color: palette.accent }]}>See all</Text>
        </Pressable>
      )}
    </View>
  );
};

/** The client portal home: their projects and reported bugs. */
export const PortalHomeScreen = () => {
  const api = useApi();
  const router = useRouter();
  const { isDark } = useTheme();
  const palette = isDark ? theme.dark : theme.light;
  const projects = useApiQuery({
    enabled: api !== null,
    program: api === null ? Effect.succeed({ projects: [] }) : listPortalProjects(api),
    queryKey: portalKeys.projects(),
  });
  const bugs = useApiQuery({
    enabled: api !== null,
    program: api === null ? Effect.succeed([]) : listPortalBugs(api),
    queryKey: portalKeys.bugList(),
  });
  const projectsLoading = api === null || projects.isPending;
  const bugsLoading = api === null || bugs.isPending;
  // Cached sections stay on screen when a background refresh fails.
  const failure = (projects.data === undefined ? projects.error : null) ?? (bugs.data === undefined ? bugs.error : null);
  const bugRows = (bugs.data ?? []).map((bug) => ({
    id: bug.id,
    mark: BUG_MARK,
    subtitle: sentenceCase(bug.status),
    title: bug.title,
  }));

  if (failure !== null) {
    return (
      <WorkspaceScreen title="Portal">
        <WorkspaceErrorState
          failure={failure}
          onRetry={() => {
            void projects.refetch();
            void bugs.refetch();
          }}
        />
      </WorkspaceScreen>
    );
  }

  return (
    <WorkspaceScreen title="Portal">
      <WorkspaceButton
        leadingIcon={<Bug color={palette.onAccent} size={20} weight="bold" />}
        onPress={() => router.push("/portal/new")}
        size="lg"
      >
        Report a problem
      </WorkspaceButton>
      <SectionLabel>Projects</SectionLabel>
      <WorkspaceLoadingRegion isLoading={projectsLoading} label="Loading projects">
        <SkelterListRows
          hasSkeleton={projectsLoading}
          isLoading={projectsLoading}
          rows={toProjectRows(projectsLoading ? PLACEHOLDER_PORTAL_PROJECTS : (projects.data?.projects ?? []))}
        />
      </WorkspaceLoadingRegion>
      <SectionLabel onSeeAll={() => router.push("/portal/bugs")}>Your bugs</SectionLabel>
      {!bugsLoading && bugRows.length === 0 ? (
        <WorkspaceEmptyState message="Report a problem and it lands here." title="No reports" />
      ) : (
        <WorkspaceLoadingRegion isLoading={bugsLoading} label="Loading your bugs">
          <SkelterListRows
            hasSkeleton={bugsLoading}
            isLoading={bugsLoading}
            rows={bugsLoading ? PLACEHOLDER_BUG_ROWS : bugRows}
          />
        </WorkspaceLoadingRegion>
      )}
    </WorkspaceScreen>
  );
};

const styles = StyleSheet.create({
  sectionLabel: {
    alignItems: "center",
    flexDirection: "row",
    // WorkspaceListGroup puts s2 between label and card; the screen column gap is s5.
    marginBottom: spacing.s2 - spacing.s5,
    paddingHorizontal: spacing.s4,
  },
  sectionTitle: {
    flex: 1,
  },
});
