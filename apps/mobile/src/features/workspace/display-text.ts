const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** "in_progress" as "In progress": server words made readable. */
export const sentenceCase = (value: string): string => {
  const words = value.replaceAll(/[_-]+/gu, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const shortDate = (year: number, month: number, day: number, now: Date): string =>
  `${day} ${MONTHS[month] ?? ""}${year === now.getFullYear() ? "" : ` ${year}`}`;

export interface DueLabel {
  readonly overdue: boolean;
  readonly text: string;
}

/** A due date in plain words. Only the calendar day counts, so no time zone can shift it. */
export const dueLabel = (due: string, now: Date): DueLabel | null => {
  const [year = Number.NaN, month = Number.NaN, day = Number.NaN] = due.slice(0, 10).split("-").map(Number);
  const days = Math.round(
    (Date.UTC(year, month - 1, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY_MS,
  );
  if (Number.isNaN(days)) {
    return null;
  }
  const near = new Map([
    [-1, "Yesterday"],
    [0, "Today"],
    [1, "Tomorrow"],
  ]).get(days);
  return { overdue: days < 0, text: near ?? shortDate(year, month - 1, day, now) };
};

/** How long ago something happened, as short as an inbox row needs. */
export const timeAgo = (iso: string, now: Date): string => {
  const then = new Date(iso);
  const elapsed = now.getTime() - then.getTime();
  if (Number.isNaN(elapsed)) {
    return "";
  }
  if (elapsed < MINUTE_MS) {
    return "Now";
  }
  if (elapsed < HOUR_MS) {
    return `${Math.floor(elapsed / MINUTE_MS)}m`;
  }
  if (elapsed < DAY_MS) {
    return `${Math.floor(elapsed / HOUR_MS)}h`;
  }
  if (elapsed < 7 * DAY_MS) {
    return `${Math.floor(elapsed / DAY_MS)}d`;
  }
  return shortDate(then.getFullYear(), then.getMonth(), then.getDate(), now);
};

/** A server date as a short calendar day: "Today", "2 Nov". */
export const dayLabel = (date: string): string => dueLabel(date, new Date())?.text ?? date.slice(0, 10);

/** "1 project", "3 projects". */
export const countOf = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? "" : "s"}`;
