import { afterEach, describe, expect, it, vi } from "vitest";

import {
  SimpleChoresActiveChoreCard,
  drivingChoreEntityId,
  type ActiveChoreCardConfig,
} from "./simple-chores-active-chore-card";
import type { SimpleChoresChoreCard } from "./simple-chores-chore-card";
import type { SimpleChoresActiveChoreCardEditor } from "./simple-chores-active-chore-card-editor";
import type { HassEntity, HomeAssistant } from "./types";

function chore(
  assignee: string,
  slug: string,
  state = "Pending",
  attrs: Record<string, unknown> = {}
): [string, HassEntity] {
  const id = `sensor.simple_chore_${assignee}_${slug}`;
  return [
    id,
    {
      entity_id: id,
      state,
      attributes: { chore_slug: slug, chore_name: slug, assignee, points: 2, ...attrs },
    },
  ];
}

function states(...entries: [string, HassEntity][]): Record<string, HassEntity> {
  return Object.fromEntries(entries);
}

function makeHass(entries: [string, HassEntity][]): HomeAssistant {
  return {
    states: states(...entries),
    user: { is_admin: false },
    callService: vi.fn().mockResolvedValue(undefined),
    callWS: vi.fn().mockResolvedValue({}),
  };
}

const T1 = "2026-11-30T10:00:00+00:00";
const T2 = "2026-11-30T10:05:00+00:00";

describe("drivingChoreEntityId", () => {
  it("returns null when the assignee has no Active chore with a timer", () => {
    const s = states(
      chore("alice", "trash"),
      chore("alice", "dishes", "Active", { active_since: T1 }),
      chore("bob", "dishes", "Active", { timer_entity: "timer.bob", timer_started_at: T1 })
    );
    expect(drivingChoreEntityId(s, "alice")).toBeNull();
    expect(drivingChoreEntityId(s, "alice", "timer.alice")).toBeNull();
  });

  it("picks the chore that most recently started the shared timer helper", () => {
    const s = states(
      chore("alice", "trash", "Active", { timer_entity: "timer.alice", timer_started_at: T2 }),
      chore("alice", "dishes", "Active", { timer_entity: "timer.alice", timer_started_at: T1 })
    );
    expect(drivingChoreEntityId(s, "alice", "timer.alice")).toBe("sensor.simple_chore_alice_trash");
  });

  it("uses timer_started_at over active_since, so re-starting an older chore takes over", () => {
    const s = states(
      // Started first, but re-started on the timer after dishes.
      chore("alice", "trash", "Active", {
        timer_entity: "timer.alice",
        active_since: T1,
        timer_started_at: T2,
      }),
      chore("alice", "dishes", "Active", {
        timer_entity: "timer.alice",
        active_since: T2,
        timer_started_at: T1,
      })
    );
    expect(drivingChoreEntityId(s, "alice", "timer.alice")).toBe("sensor.simple_chore_alice_trash");
  });

  it("only considers chores linked to the configured timer", () => {
    const s = states(
      chore("alice", "trash", "Active", { timer_entity: "timer.other", timer_started_at: T2 }),
      chore("alice", "dishes", "Active", { timer_entity: "timer.alice", timer_started_at: T1 })
    );
    expect(drivingChoreEntityId(s, "alice", "timer.alice")).toBe(
      "sensor.simple_chore_alice_dishes"
    );
  });

  it("without a configured timer, accepts built-in timers and falls back to active_since", () => {
    const s = states(
      chore("alice", "trash", "Active", { active_since: T1 }), // no timer at all
      chore("alice", "dishes", "Active", { active_since: T1, timer_ends_at: T2 }),
      chore("alice", "laundry", "Active", { active_since: T2, timer_paused_remaining: 60 })
    );
    expect(drivingChoreEntityId(s, "ALICE")).toBe("sensor.simple_chore_alice_laundry");
  });

  it("ignores chores that aren't Active", () => {
    const s = states(
      chore("alice", "trash", "Complete", { timer_entity: "timer.alice", timer_started_at: T2 }),
      chore("alice", "dishes", "Active", { timer_entity: "timer.alice", timer_started_at: T1 })
    );
    expect(drivingChoreEntityId(s, "alice")).toBe("sensor.simple_chore_alice_dishes");
  });
});

describe("simple-chores-active-chore-card", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  async function mount(
    hass: HomeAssistant,
    config: Partial<ActiveChoreCardConfig> = {}
  ): Promise<SimpleChoresActiveChoreCard> {
    const el = document.createElement("simple-chores-active-chore-card");
    document.body.appendChild(el);
    el.hass = hass;
    el.setConfig({ type: "custom:simple-chores-active-chore-card", assignee: "alice", ...config });
    await el.updateComplete;
    return el;
  }

  function childCard(el: SimpleChoresActiveChoreCard): SimpleChoresChoreCard | null {
    return el.shadowRoot!.querySelector("simple-chores-chore-card");
  }

  it("requires an assignee", () => {
    const el = document.createElement("simple-chores-active-chore-card");
    expect(() => el.setConfig({ type: "x", assignee: "" })).toThrow(/assignee/);
  });

  it("shows a placeholder when no chore is driving the timer", async () => {
    const el = await mount(makeHass([chore("alice", "trash")]));
    expect(childCard(el)).toBeNull();
    expect(el.shadowRoot!.querySelector(".empty")!.textContent).toContain("No active chore");
  });

  it("renders only the driving chore, passing its own linked timer and the card options", async () => {
    const el = await mount(
      makeHass([
        chore("alice", "trash", "Active", { timer_entity: "timer.alice", timer_started_at: T1 }),
        chore("alice", "dishes", "Active", { timer_entity: "timer.alice", timer_started_at: T2 }),
      ]),
      { show_points: false }
    );
    const cards = el.shadowRoot!.querySelectorAll("simple-chores-chore-card");
    expect(cards).toHaveLength(1);
    const config = (cards[0] as unknown as { _config: Record<string, unknown> })._config;
    expect(config).toMatchObject({
      entity: "sensor.simple_chore_alice_dishes",
      timer_entity: "timer.alice",
      show_points: false,
      type: "custom:simple-chores-chore-card",
    });
    expect(config).not.toHaveProperty("assignee");
  });

  it("switches to the new driving chore and back to the placeholder as states change", async () => {
    const el = await mount(
      makeHass([
        chore("alice", "trash", "Active", { timer_entity: "timer.alice", timer_started_at: T1 }),
      ]),
      { timer_entity: "timer.alice" }
    );
    const first = childCard(el)!;
    expect((first as unknown as { _config: { entity: string } })._config.entity).toBe(
      "sensor.simple_chore_alice_trash"
    );

    el.hass = makeHass([
      chore("alice", "trash", "Active", { timer_entity: "timer.alice", timer_started_at: T1 }),
      chore("alice", "dishes", "Active", { timer_entity: "timer.alice", timer_started_at: T2 }),
    ]);
    await el.updateComplete;
    const second = childCard(el)!;
    expect(second).toBe(first); // card reused, just re-pointed
    expect((second as unknown as { _config: { entity: string } })._config.entity).toBe(
      "sensor.simple_chore_alice_dishes"
    );

    el.hass = makeHass([chore("alice", "trash"), chore("alice", "dishes", "Complete")]);
    await el.updateComplete;
    expect(childCard(el)).toBeNull();
  });

  it("stub config picks the first known assignee", () => {
    const stub = SimpleChoresActiveChoreCard.getStubConfig(
      makeHass([chore("bob", "trash"), chore("alice", "dishes")])
    );
    expect(stub).toEqual({ assignee: "alice" });
  });

  it("registers in window.customCards with an editor", async () => {
    expect(window.customCards?.some((c) => c.type === "simple-chores-active-chore-card")).toBe(
      true
    );
    const editor = (await SimpleChoresActiveChoreCard.getConfigElement()) as SimpleChoresActiveChoreCardEditor;
    expect(editor.tagName.toLowerCase()).toBe("simple-chores-active-chore-card-editor");
  });
});
