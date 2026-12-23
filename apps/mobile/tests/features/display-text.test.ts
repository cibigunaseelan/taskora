import { describe, expect, it } from "vitest";

import { dueLabel, sentenceCase, timeAgo } from "@/features/workspace/display-text";

const NOW = new Date(2026, 10, 2, 14, 30);

describe("display text", () => {
  it("makes server words readable", () => {
    expect(sentenceCase("in_progress")).toBe("In progress");
    expect(sentenceCase("due-soon")).toBe("Due soon");
    expect(sentenceCase("")).toBe("");
  });

  it("names the days around today and dates the rest", () => {
    expect(dueLabel("2026-11-02", NOW)).toEqual({ overdue: false, text: "Today" });
    expect(dueLabel("2026-11-03", NOW)).toEqual({ overdue: false, text: "Tomorrow" });
    expect(dueLabel("2026-11-01", NOW)).toEqual({ overdue: true, text: "Yesterday" });
    expect(dueLabel("2026-10-20", NOW)).toEqual({ overdue: true, text: "20 Oct" });
    expect(dueLabel("2027-01-05", NOW)).toEqual({ overdue: false, text: "5 Jan 2027" });
  });

  it("reads only the calendar day of a timestamp", () => {
    expect(dueLabel("2026-11-02T23:59:00.000Z", NOW)?.text).toBe("Today");
    expect(dueLabel("soon", NOW)).toBeNull();
  });

  it("shortens elapsed time", () => {
    const ago = (minutes: number): string => timeAgo(new Date(NOW.getTime() - minutes * 60_000).toISOString(), NOW);

    expect(ago(0)).toBe("Now");
    expect(ago(5)).toBe("5m");
    expect(ago(180)).toBe("3h");
    expect(ago(2 * 1440)).toBe("2d");
    expect(ago(10 * 1440)).toBe("23 Oct");
    expect(timeAgo("nonsense", NOW)).toBe("");
  });
});
