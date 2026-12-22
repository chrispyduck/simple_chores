import type { ChoreAssigneeStatus, ChoreDefinition, PrivilegeDefinition } from "./types";

/** Quick choices offered when blocking a privilege. */
export const BLOCK_PRESETS: Array<{ id: string; label: string }> = [
  { id: "1h", label: "1 hour" },
  { id: "3h", label: "3 hours" },
  { id: "today", label: "Rest of today" },
  { id: "1d", label: "24 hours" },
  { id: "1w", label: "1 week" },
  { id: "custom", label: "Custom…" },
];

/**
 * Minutes a block should last for a preset id from BLOCK_PRESETS. For
 * "custom", `customAmount` is whole hours or days per `customUnit`. Returns 0
 * when a custom amount isn't a positive whole number.
 */
export function blockMinutes(
  preset: string,
  customAmount: string,
  customUnit: "hours" | "days",
  now: Date = new Date()
): number {
  switch (preset) {
    case "1h":
      return 60;
    case "3h":
      return 180;
    case "1d":
      return 1440;
    case "1w":
      return 10080;
    case "today": {
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      return Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 60000));
    }
    default: {
      const amount = Math.floor(Number(customAmount));
      if (!Number.isFinite(amount) || amount < 1) return 0;
      return amount * (customUnit === "days" ? 1440 : 60);
    }
  }
}

/** "until 6:30 PM" / "until 12/25/2026 6:30 PM" for a block's end time. */
export function formatUntil(iso: string): string {
  try {
    const date = new Date(iso);
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    const time = date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    return sameDay ? `until ${time}` : `until ${date.toLocaleDateString()} ${time}`;
  } catch {
    return "";
  }
}

/**
 * "2 of 3 chores done" for an automatic privilege that isn't earned yet:
 * counts the assignee's requested chores (the linked ones, or every one when
 * none are linked). Null when they have none requested.
 */
export function privilegeProgress(
  privilege: PrivilegeDefinition,
  assignee: string,
  chores: ChoreDefinition[]
): { done: number; total: number } | null {
  const relevant = privilege.linkedChores.length
    ? chores.filter((c) => privilege.linkedChores.includes(c.slug))
    : chores;
  const statuses = relevant
    .map((c) => c.assignees.find((a) => a.assignee === assignee))
    .filter((a): a is ChoreAssigneeStatus => !!a && a.state !== "Not Requested");
  if (statuses.length === 0) return null;
  return {
    done: statuses.filter((a) => a.state === "Complete").length,
    total: statuses.length,
  };
}
