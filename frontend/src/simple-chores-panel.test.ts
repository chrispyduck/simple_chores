import { afterEach, describe, expect, it, vi } from "vitest";

import "./simple-chores-panel";
import type { SimpleChoresPanel } from "./simple-chores-panel";
import type { HassEntity, HomeAssistant } from "./types";

function makeHass(overrides: Partial<HomeAssistant> = {}): HomeAssistant {
  return {
    states: {},
    user: { is_admin: true },
    callService: vi.fn().mockResolvedValue(undefined),
    callWS: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

async function mountPanel(hass: HomeAssistant): Promise<SimpleChoresPanel> {
  const el = document.createElement("simple-chores-panel") as SimpleChoresPanel;
  document.body.appendChild(el);
  el.hass = hass;
  await el.updateComplete;
  return el;
}

function tabButtons(el: SimpleChoresPanel): HTMLButtonElement[] {
  return [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tab")];
}

describe("simple-chores-panel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders nothing before hass is set", async () => {
    const el = document.createElement("simple-chores-panel") as SimpleChoresPanel;
    document.body.appendChild(el);
    await el.updateComplete;

    // The shadow root still carries the component's <style>, so check for
    // actual rendered markup rather than textContent (which includes CSS).
    expect(el.shadowRoot?.querySelector(".toolbar")).toBeNull();
  });

  it("shows an admin-required banner for a non-admin user", async () => {
    const el = await mountPanel(makeHass({ user: { is_admin: false } }));

    const banner = el.shadowRoot!.querySelector(".banner.error");
    expect(banner?.textContent).toContain("administrator");
  });

  it("does not show the admin banner for an admin user", async () => {
    const el = await mountPanel(makeHass());
    expect(el.shadowRoot!.querySelector(".banner.error")).toBeNull();
  });

  it("renders every tab, in order, for an admin user", async () => {
    const el = await mountPanel(makeHass());

    const labels = tabButtons(el).map((t) => t.textContent?.trim());
    expect(labels).toEqual([
      "Chores",
      "Privileges",
      "Categories",
      "Users",
      "History",
      "Settings",
    ]);
  });

  it("defaults to the Chores tab with an empty state when there are no chores", async () => {
    const el = await mountPanel(makeHass());

    const choresTab = tabButtons(el)[0];
    expect(choresTab.classList.contains("active")).toBe(true);
    expect(el.shadowRoot!.querySelector(".empty")?.textContent).toContain(
      "No chores yet"
    );
  });

  it("shows each assignee's total suggested duration for the visible chores", async () => {
    const chore = (
      assignee: string,
      slug: string,
      suggested_duration?: number
    ): [string, HassEntity] => [
      `sensor.simple_chore_${assignee}_${slug}`,
      {
        entity_id: `sensor.simple_chore_${assignee}_${slug}`,
        state: "Pending",
        attributes: {
          chore_slug: slug,
          chore_name: slug,
          assignee,
          frequency: "daily",
          points: 1,
          default_points: 1,
          ...(suggested_duration ? { suggested_duration } : {}),
        },
      },
    ];
    const states = Object.fromEntries([
      chore("alice", "dishes", 30),
      chore("bob", "dishes", 30),
      chore("alice", "laundry", 45),
      chore("bob", "trash"),
    ]);
    const el = await mountPanel(makeHass({ states }));

    const summary = el.shadowRoot!.querySelector(".duration-summary");
    expect(summary).not.toBeNull();
    const text = summary!.textContent!.replace(/\s+/g, " ");
    expect(text).toContain("alice 1 hr 15 min");
    expect(text).toContain("bob 30 min");
  });

  it("hides the duration summary when no visible chore has a duration", async () => {
    const states: Record<string, HassEntity> = {
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state: "Pending",
        attributes: {
          chore_slug: "dishes",
          chore_name: "Dishes",
          assignee: "alice",
          frequency: "daily",
          points: 1,
          default_points: 1,
        },
      },
    };
    const el = await mountPanel(makeHass({ states }));
    expect(el.shadowRoot!.querySelector(".duration-summary")).toBeNull();
  });

  it("renders a chore card built from a chore sensor entity", async () => {
    const states: Record<string, HassEntity> = {
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state: "Pending",
        attributes: {
          chore_slug: "dishes",
          chore_name: "Dishes",
          assignee: "alice",
          frequency: "daily",
          points: 2,
          default_points: 2,
        },
      },
    };
    const el = await mountPanel(makeHass({ states }));

    expect(el.shadowRoot!.querySelector(".card .name")?.textContent).toBe("Dishes");
    expect(el.shadowRoot!.querySelector(".assignee-name")?.textContent).toBe("alice");
  });

  it("shows a display name instead of the raw username once loaded", async () => {
    const states: Record<string, HassEntity> = {
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state: "Pending",
        attributes: { chore_slug: "dishes", chore_name: "Dishes", assignee: "alice" },
      },
    };
    const callWS = vi
      .fn()
      .mockResolvedValue([{ id: "1", username: "alice", name: "Alice Smith" }]);
    const el = await mountPanel(makeHass({ states, callWS }));

    // The display-name fetch is async and kicked off from updated(); wait
    // for it and the resulting re-render.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector(".assignee-name")?.textContent).toBe(
      "Alice Smith"
    );
  });

  it("switches tabs on click and shows the Settings tab's danger zone", async () => {
    const el = await mountPanel(makeHass());

    const settingsTab = tabButtons(el).find((t) => t.textContent?.trim() === "Settings")!;
    settingsTab.click();
    await el.updateComplete;

    expect(settingsTab.classList.contains("active")).toBe(true);
    expect(el.shadowRoot!.querySelector(".danger-zone")).not.toBeNull();
    expect(el.shadowRoot!.querySelector(".danger-zone-title")?.textContent).toBe(
      "Reset points"
    );
  });

  it("opens the reset-points confirmation dialog from the danger zone", async () => {
    const el = await mountPanel(makeHass());
    const settingsTab = tabButtons(el).find((t) => t.textContent?.trim() === "Settings")!;
    settingsTab.click();
    await el.updateComplete;

    const resetButton = [
      ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(".danger-zone button"),
    ][0];
    resetButton.click();
    await el.updateComplete;

    const dialog = el.shadowRoot!.querySelector(".dialog");
    expect(dialog?.querySelector("h2")?.textContent).toBe("Reset points");
  });

  it("shows an empty state on the Users tab with no known assignees", async () => {
    const el = await mountPanel(makeHass());
    const usersTab = tabButtons(el).find((t) => t.textContent?.trim() === "Users")!;
    usersTab.click();
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector(".empty")?.textContent).toContain(
      "No assignees yet"
    );
  });

  it("renders a user card with their points summary", async () => {
    const states: Record<string, HassEntity> = {
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state: "Pending",
        attributes: { chore_slug: "dishes", assignee: "alice" },
      },
      "sensor.simple_chore_meta_alice_summary": {
        entity_id: "sensor.simple_chore_meta_alice_summary",
        state: "1",
        attributes: { assignee: "alice", total_points: 42 },
      },
    };
    const el = await mountPanel(makeHass({ states }));
    const usersTab = tabButtons(el).find((t) => t.textContent?.trim() === "Users")!;
    usersTab.click();
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector(".user-points-value")?.textContent).toBe("42");
  });

  it("edits a user's point goal in a dialog", async () => {
    const states: Record<string, HassEntity> = {
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state: "Pending",
        attributes: { chore_slug: "dishes", assignee: "alice" },
      },
      "number.simple_chore_meta_alice_point_goal": {
        entity_id: "number.simple_chore_meta_alice_point_goal",
        state: "50",
        attributes: { assignee: "alice" },
      },
    };
    const callService = vi.fn().mockResolvedValue(undefined);
    const el = await mountPanel(makeHass({ states, callService }));
    tabButtons(el).find((t) => t.textContent?.trim() === "Users")!.click();
    await el.updateComplete;

    el.shadowRoot!.querySelector<HTMLButtonElement>(".user-goal")!.click();
    await el.updateComplete;
    const input = el.shadowRoot!.querySelector<HTMLInputElement>(".goal-input")!;
    expect(input.value).toBe("50");
    input.value = "75";
    input.dispatchEvent(new Event("input"));
    await el.updateComplete;
    el.shadowRoot!.querySelector<HTMLButtonElement>(".dialog-footer .primary")!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;

    expect(callService).toHaveBeenCalledWith("number", "set_value", {
      entity_id: "number.simple_chore_meta_alice_point_goal",
      value: 75,
    });
    expect(el.shadowRoot!.querySelector(".dialog")).toBeNull();
  });

  it("adjusts a user's points in a dialog opened from the total", async () => {
    const states: Record<string, HassEntity> = {
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state: "Pending",
        attributes: { chore_slug: "dishes", assignee: "alice" },
      },
    };
    const callService = vi.fn().mockResolvedValue(undefined);
    const el = await mountPanel(makeHass({ states, callService }));
    tabButtons(el).find((t) => t.textContent?.trim() === "Users")!.click();
    await el.updateComplete;

    el.shadowRoot!.querySelector<HTMLButtonElement>(".user-points-total")!.click();
    await el.updateComplete;
    const input = el.shadowRoot!.querySelector<HTMLInputElement>(".adjust-input")!;
    input.value = "-5";
    input.dispatchEvent(new Event("input"));
    await el.updateComplete;
    el.shadowRoot!.querySelector<HTMLButtonElement>(".dialog-footer .primary")!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;

    expect(callService).toHaveBeenCalledWith("simple_chores", "adjust_points", {
      user: "alice",
      adjustment: -5,
    });
    expect(el.shadowRoot!.querySelector(".dialog")).toBeNull();
  });

  it("loads and renders history entries when the History tab is opened", async () => {
    const callWS = vi.fn().mockResolvedValue({
      response: {
        entries: [
          {
            id: "1",
            timestamp: "2026-01-01T12:00:00+00:00",
            action: "completed",
            chore_slug: "dishes",
            chore_name: "Dishes",
            category: "kitchen",
            assignee: "alice",
            points_delta: 10,
            points_total: 10,
            points_missed: 0,
            missed_total: 3,
          },
          {
            id: "2",
            timestamp: "2026-01-01T13:00:00+00:00",
            action: "missed",
            chore_slug: "trash",
            chore_name: "Trash",
            category: null,
            assignee: "alice",
            points_delta: 0,
            points_total: 10,
            points_missed: 5,
            missed_total: 8,
          },
        ],
      },
    });
    const el = await mountPanel(makeHass({ callWS }));

    const historyTab = tabButtons(el).find((t) => t.textContent?.trim() === "History")!;
    historyTab.click();
    await el.updateComplete;
    // _loadHistory awaits callWS before assigning _historyEntries.
    await el.updateComplete;

    expect(callWS).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "call_service",
        domain: "simple_chores",
        service: "get_history",
        return_response: true,
      })
    );

    // Newest first, so the missed entry (13:00) precedes the completed one.
    const [missedRow, row] = [
      ...el.shadowRoot!.querySelectorAll(".history-row:not(.history-header)"),
    ];
    expect(missedRow.querySelector(".history-chore .name")?.textContent).toBe("Trash");
    expect(missedRow.querySelector(".history-action")?.textContent?.trim()).toBe("Missed");
    expect(missedRow.querySelector(".history-missed")?.textContent).toContain("8");
    expect(missedRow.querySelector(".history-missed .meta")?.textContent?.trim()).toBe(
      "+5"
    );

    expect(row.querySelector(".history-chore .name")?.textContent).toBe("Dishes");
    expect(row.querySelector(".history-earned")?.textContent).toContain("10");
    expect(row.querySelector(".history-earned .meta")?.textContent?.trim()).toBe("+10");
    expect(row.querySelector(".history-missed")?.textContent?.trim()).toBe("3");
    expect(row.querySelector(".history-missed .meta")).toBeNull();
  });

  it("filters history entries by event type via the multi-select chips", async () => {
    const callWS = vi.fn().mockResolvedValue({
      response: {
        entries: [
          {
            id: "1",
            timestamp: "2026-01-01T12:00:00+00:00",
            action: "completed",
            chore_slug: "dishes",
            chore_name: "Dishes",
            category: "kitchen",
            assignee: "alice",
            points_delta: 10,
            points_total: 10,
            points_missed: 0,
            missed_total: 3,
          },
          {
            id: "2",
            timestamp: "2026-01-01T13:00:00+00:00",
            action: "missed",
            chore_slug: "trash",
            chore_name: "Trash",
            category: null,
            assignee: "alice",
            points_delta: 0,
            points_total: 10,
            points_missed: 5,
            missed_total: 8,
          },
          {
            id: "3",
            timestamp: "2026-01-01T14:00:00+00:00",
            action: "reset",
            chore_slug: "dishes",
            chore_name: "Dishes",
            category: "kitchen",
            assignee: "alice",
            points_delta: 0,
            points_total: 10,
            points_missed: 0,
            missed_total: 8,
          },
        ],
      },
    });
    const el = await mountPanel(makeHass({ callWS }));

    const historyTab = tabButtons(el).find((t) => t.textContent?.trim() === "History")!;
    historyTab.click();
    await el.updateComplete;
    await el.updateComplete;

    const rows = () =>
      el.shadowRoot!.querySelectorAll(".history-row:not(.history-header)");
    expect(rows().length).toBe(3);

    const chip = (label: string) =>
      [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(".chip-toggle")].find(
        (b) => b.textContent?.trim() === label
      )!;

    // Selecting "Missed" narrows to just the missed entry.
    chip("Missed").click();
    await el.updateComplete;
    expect(rows().length).toBe(1);
    expect(rows()[0].querySelector(".history-chore .name")?.textContent).toBe("Trash");
    expect(chip("Missed").getAttribute("aria-pressed")).toBe("true");

    // Also selecting "Reset" is additive (multi-select), not exclusive.
    chip("Reset").click();
    await el.updateComplete;
    expect(rows().length).toBe(2);

    // Deselecting both restores the full list.
    chip("Missed").click();
    chip("Reset").click();
    await el.updateComplete;
    expect(rows().length).toBe(3);
  });

  it("shows an empty state on the History tab with no entries", async () => {
    const el = await mountPanel(makeHass({ callWS: vi.fn().mockResolvedValue({}) }));

    const historyTab = tabButtons(el).find((t) => t.textContent?.trim() === "History")!;
    historyTab.click();
    await el.updateComplete;
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector(".empty")?.textContent).toContain(
      "No chore history yet"
    );
  });

  it("clears history from the Settings danger zone after confirming", async () => {
    const callService = vi.fn().mockResolvedValue(undefined);
    const el = await mountPanel(makeHass({ callService }));
    vi.spyOn(window, "confirm").mockReturnValue(true);

    const settingsTab = tabButtons(el).find((t) => t.textContent?.trim() === "Settings")!;
    settingsTab.click();
    await el.updateComplete;

    const clearButton = [
      ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(".danger-zone button"),
    ].find((b) => b.textContent?.includes("Clear history"))!;
    clearButton.click();
    await el.updateComplete;

    expect(callService).toHaveBeenCalledWith("simple_chores", "reset_history", {});
  });

  describe("redesigned admin UI", () => {
    const choreEntity = (state: string): Record<string, HassEntity> => ({
      "sensor.simple_chore_alice_dishes": {
        entity_id: "sensor.simple_chore_alice_dishes",
        state,
        attributes: {
          chore_slug: "dishes",
          chore_name: "Dishes",
          assignee: "alice",
          frequency: "daily",
          points: 2,
          default_points: 2,
        },
      },
    });
    const privilegeEntity = (
      state: string,
      extra: Record<string, unknown> = {}
    ): Record<string, HassEntity> => ({
      "sensor.simple_chore_privilege_alice_tv": {
        entity_id: "sensor.simple_chore_privilege_alice_tv",
        state,
        attributes: {
          privilege_slug: "tv",
          privilege_name: "TV",
          assignee: "alice",
          behavior: "automatic",
          linked_chores: [],
          ...extra,
        },
      },
    });
    const q = (el: SimpleChoresPanel, sel: string) =>
      el.shadowRoot!.querySelector<HTMLElement>(sel);
    const click = async (el: SimpleChoresPanel, sel: string) => {
      q(el, sel)!.click();
      await el.updateComplete;
    };

    it("shows friendly state wording and one primary action per chore state", async () => {
      const el = await mountPanel(makeHass({ states: choreEntity("Pending") }));
      expect(q(el, ".state-chip")?.textContent?.trim()).toBe("To do");
      expect(q(el, ".primary-action")?.textContent?.trim()).toBe("Mark done");
    });

    it("marks a chore done from the primary action and confirms with a toast", async () => {
      const callService = vi.fn().mockResolvedValue(undefined);
      const el = await mountPanel(
        makeHass({ states: choreEntity("Pending"), callService })
      );
      await click(el, ".primary-action");
      await new Promise((r) => setTimeout(r, 0));
      await el.updateComplete;

      expect(callService).toHaveBeenCalledWith("simple_chores", "mark_complete", {
        chore_slug: "dishes",
        user: "alice",
      });
      expect(q(el, ".toast")?.textContent).toContain("Marked as done");
    });

    it("keeps secondary chore actions inside a menu that opens on demand", async () => {
      const el = await mountPanel(makeHass({ states: choreEntity("Pending") }));
      expect(q(el, ".menu")).toBeNull();
      await click(el, '.assignee-row button[title="More actions"]');
      expect(q(el, ".menu")?.textContent).toContain("Not needed today");
      await click(el, ".menu-backdrop");
      expect(q(el, ".menu")).toBeNull();
    });

    it("asks before starting a new day from the Day actions menu", async () => {
      const callService = vi.fn().mockResolvedValue(undefined);
      const el = await mountPanel(makeHass({ callService }));
      const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);

      await click(el, ".actions-row .menu-wrap > button");
      const items = [...el.shadowRoot!.querySelectorAll<HTMLElement>(".menu-item")];
      items.find((i) => i.textContent?.includes("Start a new day"))!.click();
      await el.updateComplete;

      expect(confirmSpy).toHaveBeenCalled();
      expect(callService).not.toHaveBeenCalled();
    });

    it("hides the slug behind Advanced in the chore form", async () => {
      const el = await mountPanel(makeHass());
      await click(el, ".actions-row .primary");
      expect(q(el, ".dialog")?.textContent).not.toContain("Internal ID");

      await click(el, ".dialog .link-button");
      expect(q(el, ".dialog")?.textContent).toContain("Internal ID");
    });

    it("shows plain privilege status with chore progress", async () => {
      const states = {
        ...choreEntity("Complete"),
        "sensor.simple_chore_alice_trash": {
          entity_id: "sensor.simple_chore_alice_trash",
          state: "Pending",
          attributes: {
            chore_slug: "trash",
            chore_name: "Trash",
            assignee: "alice",
            frequency: "daily",
            points: 1,
            default_points: 1,
          },
        },
        ...privilegeEntity("Disabled"),
      };
      const el = await mountPanel(makeHass({ states }));
      await click(el, ".tab:nth-child(2)");

      expect(q(el, ".state-chip")?.textContent?.trim()).toBe("Not earned yet");
      expect(q(el, ".progress-text")?.textContent?.trim()).toBe("1 of 2 chores done");
    });

    const modal = () =>
      document.body.querySelector<HTMLElement>("simple-chores-privilege-block-dialog");
    const modalButton = (text: string) =>
      [...modal()!.shadowRoot!.querySelectorAll<HTMLElement>("button")].find((b) =>
        b.textContent?.includes(text)
      )!;
    const modalUpdated = () =>
      (modal() as unknown as { updateComplete: Promise<unknown> }).updateComplete;

    it("blocks a privilege via the shared block modal", async () => {
      const callService = vi.fn().mockResolvedValue(undefined);
      const el = await mountPanel(
        makeHass({ states: privilegeEntity("Enabled"), callService })
      );
      await click(el, ".tab:nth-child(2)");
      expect(q(el, ".state-chip")?.textContent?.trim()).toBe("Allowed");

      await click(el, 'button[title="Block this privilege for a while"]');
      await modalUpdated();
      expect(modal()!.shadowRoot!.querySelector("h2")?.textContent).toBe("Block TV");

      modalButton("24 hours").click();
      await modalUpdated();
      modalButton("Block").click();
      await new Promise((r) => setTimeout(r, 0));

      expect(callService).toHaveBeenCalledWith(
        "simple_chores",
        "temporarily_disable_privilege",
        { user: "alice", privilege_slug: "tv", duration: 1440 }
      );
      expect(modal()).toBeNull();
    });

    it("offers a single Edit block button, with the reason in the status, while blocked", async () => {
      const callService = vi.fn().mockResolvedValue(undefined);
      const el = await mountPanel(
        makeHass({
          states: privilegeEntity("Temporarily Disabled", {
            disable_until: "2999-01-01T00:00:00+00:00",
            disable_reason: "Fighting",
          }),
          callService,
        })
      );
      await click(el, ".tab:nth-child(2)");

      expect(q(el, ".state-chip")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Blocked");
      expect(q(el, ".progress-text")?.textContent?.replace(/\s+/g, " ").trim()).toMatch(
        /^Until .+: Fighting$/
      );
      const rowButtons = [
        ...el.shadowRoot!.querySelectorAll<HTMLElement>(".privilege-row .row-actions button"),
      ].map((b) => b.textContent?.trim());
      expect(rowButtons).toEqual(["Edit block"]);

      await click(el, 'button[title="Change the end time or reason, or unblock"]');
      await modalUpdated();
      expect(modal()!.shadowRoot!.querySelector("h2")?.textContent).toBe("TV is blocked");

      modalButton("Unblock now").click();
      await new Promise((r) => setTimeout(r, 0));
      expect(callService).toHaveBeenCalledWith(
        "simple_chores",
        "clear_temporary_disable",
        { user: "alice", privilege_slug: "tv" }
      );
    });

    it("closes the block modal when the panel is removed", async () => {
      const el = await mountPanel(makeHass({ states: privilegeEntity("Enabled") }));
      await click(el, ".tab:nth-child(2)");
      await click(el, 'button[title="Block this privilege for a while"]');
      expect(modal()).not.toBeNull();
      el.remove();
      expect(modal()).toBeNull();
    });

    it("only shows the chore picker for 'specific chores' and requires a pick", async () => {
      const callService = vi.fn().mockResolvedValue(undefined);
      const el = await mountPanel(
        makeHass({ states: { ...choreEntity("Pending"), ...privilegeEntity("Enabled") }, callService })
      );
      await click(el, ".tab:nth-child(2)");
      await click(el, 'button[title="Edit"]');
      expect(q(el, ".checkbox-list")).toBeNull();

      const radios = el.shadowRoot!.querySelectorAll<HTMLInputElement>(
        'input[name="privilege-linked"]'
      );
      radios[1].click();
      radios[1].dispatchEvent(new Event("change"));
      await el.updateComplete;
      expect(q(el, ".checkbox-list")).not.toBeNull();

      await click(el, ".dialog-footer .primary");
      expect(q(el, ".banner.error")?.textContent).toContain("Pick at least one chore");
      expect(callService).not.toHaveBeenCalled();
    });

    it("shows a save bar on Settings only once something changes", async () => {
      const el = await mountPanel(makeHass());
      await click(el, ".tab:nth-child(6)");
      expect(q(el, ".save-bar")).toBeNull();

      const toggle = q(el, ".settings-toggle input") as HTMLInputElement;
      toggle.click();
      toggle.dispatchEvent(new Event("change"));
      await el.updateComplete;
      expect(q(el, ".save-bar")).not.toBeNull();
    });

    it("preselects an existing chore's category when editing", async () => {
      const states: Record<string, HassEntity> = {
        ...choreEntity("Pending"),
        "sensor.simple_chore_category_kitchen": {
          entity_id: "sensor.simple_chore_category_kitchen",
          state: "1",
          attributes: { category_slug: "kitchen", category_name: "Kitchen" },
        },
      };
      states["sensor.simple_chore_alice_dishes"].attributes.category = "kitchen";
      const el = await mountPanel(makeHass({ states }));
      await click(el, 'button[title="Edit"]');
      const select = [
        ...el.shadowRoot!.querySelectorAll<HTMLSelectElement>(".dialog select"),
      ].find((sel) => [...sel.options].some((o) => o.value === "kitchen"));
      expect(select?.selectedOptions[0].value).toBe("kitchen");
    });
  });
});
