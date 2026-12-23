import { afterEach, describe, expect, it, vi } from "vitest";

import "./simple-chores-privilege-card";
import {
  SimpleChoresPrivilegeCard,
  type PrivilegeCardConfig,
} from "./simple-chores-privilege-card";
import type { SimpleChoresPrivilegeCardEditor } from "./simple-chores-privilege-card-editor";
import { blockMinutes, formatUntil } from "./privilege-helpers";
import type { HassEntity, HomeAssistant } from "./types";

function privilege(
  assignee: string,
  slug: string,
  state: string,
  attrs: Record<string, unknown> = {}
): [string, HassEntity] {
  const id = `sensor.simple_chore_privilege_${assignee}_${slug}`;
  return [
    id,
    {
      entity_id: id,
      state,
      attributes: {
        privilege_slug: slug,
        privilege_name: slug.toUpperCase(),
        assignee,
        behavior: "automatic",
        linked_chores: [],
        ...attrs,
      },
    },
  ];
}

function chore(assignee: string, slug: string, state: string): [string, HassEntity] {
  const id = `sensor.simple_chore_${assignee}_${slug}`;
  return [
    id,
    {
      entity_id: id,
      state,
      attributes: { chore_slug: slug, chore_name: slug, assignee, points: 1 },
    },
  ];
}

function makeHass(entries: [string, HassEntity][]): HomeAssistant {
  return {
    states: Object.fromEntries(entries),
    user: { is_admin: true },
    callService: vi.fn().mockResolvedValue(undefined),
    callWS: vi.fn().mockResolvedValue({}),
  };
}

async function mount(
  hass: HomeAssistant,
  config: Partial<PrivilegeCardConfig> = {}
): Promise<SimpleChoresPrivilegeCard> {
  const el = document.createElement("simple-chores-privilege-card") as SimpleChoresPrivilegeCard;
  el.setConfig({ type: "custom:simple-chores-privilege-card", assignee: "alice", ...config });
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

const q = (el: HTMLElement, sel: string) => el.shadowRoot!.querySelector<HTMLElement>(sel);
const qa = (el: HTMLElement, sel: string) =>
  [...el.shadowRoot!.querySelectorAll<HTMLElement>(sel)];
const buttonByText = (el: HTMLElement, text: string) =>
  qa(el, "button").find((b) => b.textContent?.includes(text))!;
async function click(el: SimpleChoresPrivilegeCard, target: HTMLElement) {
  target.click();
  await el.updateComplete;
}

describe("simple-chores-privilege-card", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("requires an assignee", () => {
    const el = document.createElement("simple-chores-privilege-card") as SimpleChoresPrivilegeCard;
    expect(() => el.setConfig({ type: "x", assignee: "" })).toThrow(/assignee/);
  });

  it("shows only the configured person's privileges, with a default title", async () => {
    const el = await mount(
      makeHass([privilege("alice", "tv", "Enabled"), privilege("bob", "games", "Enabled")])
    );
    expect(q(el, ".title")?.textContent).toBe("Alice's privileges");
    expect(qa(el, ".name").map((n) => n.textContent)).toEqual(["TV"]);
  });

  it("honours a custom title and the privilege filter", async () => {
    const el = await mount(
      makeHass([privilege("alice", "tv", "Enabled"), privilege("alice", "games", "Enabled")]),
      { title: "Rewards", privileges: ["games"] }
    );
    expect(q(el, ".title")?.textContent).toBe("Rewards");
    expect(qa(el, ".name").map((n) => n.textContent)).toEqual(["GAMES"]);
  });

  it("shows an empty message when the person has no privileges", async () => {
    const el = await mount(makeHass([privilege("bob", "tv", "Enabled")]));
    expect(q(el, ".empty")?.textContent).toContain("No privileges for alice");
  });

  it("shows plain status and chore progress for an unearned privilege", async () => {
    const el = await mount(
      makeHass([
        privilege("alice", "tv", "Disabled"),
        chore("alice", "dishes", "Complete"),
        chore("alice", "trash", "Pending"),
      ])
    );
    expect(q(el, ".pill")?.textContent?.trim()).toBe("Not earned yet");
    expect(q(el, ".progress")?.textContent?.trim()).toBe("1 of 2 chores done");
  });

  /** The block modal the card attaches to document.body. */
  const modal = () =>
    document.body.querySelector<HTMLElement>("simple-chores-privilege-block-dialog");
  const mq = (sel: string) => modal()!.shadowRoot!.querySelector<HTMLElement>(sel)!;
  const mButton = (text: string) =>
    [...modal()!.shadowRoot!.querySelectorAll<HTMLElement>("button")].find((b) =>
      b.textContent?.includes(text)
    )!;
  const settle = async (el: SimpleChoresPrivilegeCard) => {
    await new Promise((r) => setTimeout(r, 0));
    await el.updateComplete;
    await (modal() as unknown as { updateComplete?: Promise<unknown> } | null)?.updateComplete;
  };

  it("hides the title with show_title: false or an empty title", async () => {
    const hass = makeHass([privilege("alice", "tv", "Enabled")]);
    const el = await mount(hass, { show_title: false, title: "Ignored" });
    expect(q(el, ".title")).toBeNull();

    document.body.innerHTML = "";
    const el2 = await mount(hass, { title: "" });
    expect(q(el2, ".title")).toBeNull();
    // Rows are separated by dividers between them, never above the first.
    expect(el2.shadowRoot!.querySelector(".item")?.previousElementSibling).toBeNull();
  });

  it("blocks a privilege from a modal with a preset and reason", async () => {
    const hass = makeHass([privilege("alice", "tv", "Enabled")]);
    const el = await mount(hass);
    expect(q(el, ".pill")?.textContent?.trim()).toBe("Allowed");

    await click(el, buttonByText(el, "Block…"));
    await settle(el);
    expect(modal()).not.toBeNull();
    expect(mq("h2").textContent).toBe("Block TV");

    mButton("3 hours").click();
    const reason = mq("input[type=text]") as HTMLInputElement;
    reason.value = "Homework first";
    reason.dispatchEvent(new Event("input"));
    await (modal() as any).updateComplete;
    mButton("Block").click();
    await settle(el);

    expect(hass.callService).toHaveBeenCalledWith(
      "simple_chores",
      "temporarily_disable_privilege",
      { user: "alice", privilege_slug: "tv", duration: 180, reason: "Homework first" }
    );
    expect(modal()).toBeNull();
  });

  it("closes the modal with Cancel, Escape or a backdrop click", async () => {
    const el = await mount(makeHass([privilege("alice", "tv", "Enabled")]));
    for (const close of [
      () => mButton("Cancel").click(),
      () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
      () => mq(".overlay").click(),
    ]) {
      await click(el, buttonByText(el, "Block…"));
      await settle(el);
      expect(modal()).not.toBeNull();
      close();
      await settle(el);
      expect(modal()).toBeNull();
    }
  });

  it("rejects an empty custom duration", async () => {
    const hass = makeHass([privilege("alice", "tv", "Enabled")]);
    const el = await mount(hass);
    await click(el, buttonByText(el, "Block…"));
    await settle(el);
    mButton("Custom").click();
    await (modal() as any).updateComplete;
    const amount = mq(".custom input") as HTMLInputElement;
    amount.value = "";
    amount.dispatchEvent(new Event("input"));
    await (modal() as any).updateComplete;
    mButton("Block").click();
    await (modal() as any).updateComplete;
    await settle(el);

    expect(mq(".error").textContent).toContain("how long");
    expect(hass.callService).not.toHaveBeenCalled();
  });

  it("shows the reason and offers a single Edit block button while blocked", async () => {
    const hass = makeHass([
      privilege("alice", "tv", "Temporarily Disabled", {
        disable_until: "2999-01-01T00:00:00+00:00",
        disable_reason: "Homework",
      }),
    ]);
    const el = await mount(hass);

    expect(q(el, ".pill")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Blocked");
    expect(q(el, ".progress")?.textContent?.replace(/\s+/g, " ").trim()).toMatch(
      /^Until .+: Homework$/
    );
    expect(q(el, ".reason")).toBeNull();
    expect(buttonByText(el, "Block…")).toBeUndefined();
    expect(buttonByText(el, "Unblock")).toBeUndefined();
    expect(qa(el, ".actions button").map((b) => b.textContent?.trim())).toEqual([
      "Edit block",
    ]);
  });

  it("edits an existing block in the modal: time, reason, unblock", async () => {
    const hass = makeHass([
      privilege("alice", "tv", "Temporarily Disabled", {
        disable_until: "2999-01-01T00:00:00+00:00",
        disable_reason: "Homework",
      }),
    ]);
    const el = await mount(hass);
    await click(el, buttonByText(el, "Edit block"));
    await settle(el);
    expect(mq("h2").textContent).toBe("TV is blocked");
    expect(mq(".until").textContent?.replace(/\s+/g, " ").trim()).toMatch(
      /^Blocked Until [^:]+:\d\d( [AP]M)?$/
    );

    mButton("+ 1 day").click();
    await settle(el);
    expect(hass.callService).toHaveBeenCalledWith("simple_chores", "adjust_temporary_disable", {
      user: "alice",
      privilege_slug: "tv",
      adjustment: 1440,
    });

    const reason = mq("input[type=text]") as HTMLInputElement;
    expect(reason.value).toBe("Homework");
    reason.value = "Chores first";
    reason.dispatchEvent(new Event("input"));
    await (modal() as any).updateComplete;
    mButton("Done").click();
    await settle(el);
    expect(hass.callService).toHaveBeenCalledWith("simple_chores", "adjust_temporary_disable", {
      user: "alice",
      privilege_slug: "tv",
      adjustment: 0,
      reason: "Chores first",
    });
    expect(modal()).toBeNull();

    await click(el, buttonByText(el, "Edit block"));
    await settle(el);
    mButton("Unblock now").click();
    await settle(el);
    expect(hass.callService).toHaveBeenCalledWith("simple_chores", "clear_temporary_disable", {
      user: "alice",
      privilege_slug: "tv",
    });
    expect(modal()).toBeNull();
  });

  it("removes its modal when the card is removed", async () => {
    const el = await mount(makeHass([privilege("alice", "tv", "Enabled")]));
    await click(el, buttonByText(el, "Block…"));
    await settle(el);
    el.remove();
    expect(modal()).toBeNull();
  });

  it("shows status only, with no controls, to non-admins", async () => {
    const hass = makeHass([
      privilege("alice", "tv", "Enabled"),
      privilege("alice", "games", "Temporarily Disabled", {
        disable_until: "2999-01-01T00:00:00+00:00",
        disable_reason: "Fighting",
      }),
      privilege("alice", "movies", "Disabled", { behavior: "manual" }),
    ]);
    hass.user = { is_admin: false };
    const el = await mount(hass);

    expect(qa(el, ".pill").length).toBe(3);
    expect(qa(el, ".pill").map((p) => p.textContent?.replace(/\s+/g, " ").trim())).toEqual(
      expect.arrayContaining([
        "Allowed",
        "Turned off",
        "Blocked",
      ])
    );
    expect(qa(el, "button")).toEqual([]);
    expect(hass.callService).not.toHaveBeenCalled();
  });

  it("shows controls to admins", async () => {
    const el = await mount(makeHass([privilege("alice", "tv", "Enabled")]));
    expect(buttonByText(el, "Block…")).toBeDefined();
  });

  it("turns a manual privilege on and off", async () => {
    const hass = makeHass([privilege("alice", "tv", "Disabled", { behavior: "manual" })]);
    const el = await mount(hass);
    expect(q(el, ".pill")?.textContent?.trim()).toBe("Turned off");
    expect(q(el, ".progress")).toBeNull();

    await click(el, buttonByText(el, "Turn on"));
    expect(hass.callService).toHaveBeenCalledWith("simple_chores", "enable_privilege", {
      user: "alice",
      privilege_slug: "tv",
    });
  });

  it("surfaces a failed service call", async () => {
    const hass = makeHass([privilege("alice", "tv", "Enabled", { behavior: "manual" })]);
    hass.callService = vi.fn().mockRejectedValue(new Error("nope"));
    const el = await mount(hass);
    await click(el, buttonByText(el, "Turn off"));
    await new Promise((r) => setTimeout(r, 0));
    await el.updateComplete;
    expect(q(el, ".error")?.textContent).toBe("nope");
  });
});

describe("simple-chores-privilege-card-editor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("emits config-changed with the chosen person and privileges", async () => {
    const editor = document.createElement(
      "simple-chores-privilege-card-editor"
    ) as SimpleChoresPrivilegeCardEditor;
    editor.hass = makeHass([privilege("alice", "tv", "Enabled")]);
    editor.setConfig({ type: "custom:simple-chores-privilege-card", assignee: "" });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const events: PrivilegeCardConfig[] = [];
    editor.addEventListener("config-changed", (e) =>
      events.push((e as CustomEvent).detail.config)
    );

    const person = editor.shadowRoot!.querySelector<HTMLSelectElement>('select')!;
    person.value = "alice";
    person.dispatchEvent(new Event("change"));
    await editor.updateComplete;
    const box = editor.shadowRoot!.querySelector<HTMLInputElement>('.checkboxes input[type="checkbox"]')!;
    box.checked = true;
    box.dispatchEvent(new Event("change"));

    expect(events.at(-1)).toEqual({
      type: "custom:simple-chores-privilege-card",
      assignee: "alice",
      privileges: ["tv"],
    });

    const showTitle = editor.shadowRoot!.querySelector<HTMLInputElement>(
      '.form > label.checkbox-item input[type="checkbox"]'
    )!;
    showTitle.checked = false;
    showTitle.dispatchEvent(new Event("change"));
    expect(events.at(-1)?.show_title).toBe(false);
  });
});

describe("privilege helpers", () => {
  it("computes block durations", () => {
    expect(blockMinutes("1h", "", "hours")).toBe(60);
    expect(blockMinutes("1w", "", "hours")).toBe(10080);
    expect(blockMinutes("custom", "2", "days")).toBe(2880);
    expect(blockMinutes("custom", "0", "hours")).toBe(0);
    expect(blockMinutes("custom", "abc", "hours")).toBe(0);
    // 10pm -> 120 minutes left today
    expect(blockMinutes("today", "", "hours", new Date(2026, 0, 5, 22, 0, 0))).toBe(120);
  });

  it("formats a same-day block as a bare time", () => {
    expect(formatUntil(new Date().toISOString())).toMatch(/^Until \d/);
  });
});
