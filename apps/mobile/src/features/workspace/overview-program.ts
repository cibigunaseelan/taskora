import { Effect } from "effect";

import { listProjects } from "@/features/workspace/queries";
import type { MobileApi } from "@/services/mobile-api";

/** The overview aggregates the project portfolio rows. */
export const projectsOverviewProgram = (api: MobileApi["Service"]) =>
  Effect.map(listProjects(api), (page) => ({
    rows: page.projects.map((project) => ({
      id: project.id,
      mark: { kind: "code" as const, text: project.key },
      progress: project.progress / 100,
      subtitle: `${project.openTasks} open · ${project.progress}% complete`,
      title: project.name,
    })),
  }));

/** Alias for the route files and tests. */
