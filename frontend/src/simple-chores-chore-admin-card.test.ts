import { afterEach, describe, expect, it, vi } from "vitest";

import "./simple-chores-chore-admin-card";
import type { SimpleChoresChoreAdminCard } from "./simple-chores-chore-admin-card";
import type { SimpleChoresChoreAdminCardEditor } from "./simple-chores-chore-admin-card-editor";
import type { HassEntity, HomeAssistant } from "./types";

function chore(assignee: string, slug: string, state: string): [string, HassEntity] {
  const id = `sensor.simple_chore_${assignee}_${slug}`;
  return [
    id,
    {
      entity_id: id,
      state,
      attributes: { chore_slug: slug, chore_name: slug.toUpperCase(), assignee, points: 1 },
    },
  ];
}

function makeHass(entries: [string, HassEntity][], isAdmin = true): HomeAssistant {
  return {
    states: Object.fromEntries(entries),
    user: { is_admin: isAdmin },
    callService: vi.fn().mockResolvedValue(undefined),
    callWS: vi.fn().mockResolvedValue([]),
  };
}

async function mount(hass: HomeAssistant, slug = "dishes"): Promise<SimpleChoresChoreAdminCard> {
  const el = document.createElement("simple-chores-chore-admin-card");
  el.setConfig({ type: "custom:simple-chores-chore-admin-card", chore: slug });
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

const qa = (el: HTMLElement, sel: string) =>
  [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(sel)];

describe("simple-chores-chore-admin-card", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("requires a chore", () => {
    const el = document.createElement("simple-chores-chore-admin-card");
    expect(() => el.setConfig({ type: "x", chore: "" })).toThrow();
  });

  it("lists only the configured chore's assignees", async () => {
    const el = await mount(
      makeHass([
        chore("alice", "dishes", "Pending"),
        chore("bob", "dishes", "Complete"),
        chore("carol", "laundry", "Pending"),
      ])
    );
    expect(qa(el, ".name").map((n) => n.textContent)).toEqual(["alice", "bob"]);
  });

  it("shows display names, to non-admins too", async () => {
    const hass = makeHass([chore("alice", "dishes", "Pending")], false);
    hass.callWS = vi.fn().mockResolvedValue({ alice: "Alice Smith" });
    const el = await mount(hass);
    await vi.waitFor(() => expect(qa(el, ".name")[0].textContent).toBe("Alice Smith"));
    expect(hass.callWS).toHaveBeenCalledWith({ type: "simple_chores/assignee_names" });
  });

  it("offers only request and reset", async () => {
    const el = await mount(makeHass([chore("alice", "dishes", "Complete")]));
    expect(qa(el, "button").map((b) => b.textContent!.trim())).toEqual(["Request", "Reset"]);
  });

  it.each([
    [".request", "Not Requested", "mark_pending"],
    [".reset", "Pending", "mark_not_requested"],
  ])("%s calls the service for that assignee", async (selector, state, service) => {
    const hass = makeHass([chore("alice", "dishes", state)]);
    const el = await mount(hass);
    qa(el, selector)[0].click();
    expect(hass.callService).toHaveBeenCalledWith("simple_chores", service, {
      chore_slug: "dishes",
      user: "alice",
    });
  });

  it("disables the button that would change nothing", async () => {
    const el = await mount(
      makeHass([chore("alice", "dishes", "Pending"), chore("bob", "dishes", "Not Requested")])
    );
    expect(qa(el, ".request").map((b) => b.disabled)).toEqual([true, false]);
    expect(qa(el, ".reset").map((b) => b.disabled)).toEqual([false, true]);
  });

  it("shows status only to non-admins", async () => {
    const el = await mount(makeHass([chore("alice", "dishes", "Pending")], false));
    expect(qa(el, "button")).toEqual([]);
    expect(qa(el, ".pill")).toHaveLength(1);
  });

  it("says when the chore doesn't exist", async () => {
    const el = await mount(makeHass([]), "gone");
    expect(el.shadowRoot!.textContent).toContain('Chore "gone" not found');
  });

  it("editor emits the chosen chore", async () => {
    const editor = document.createElement(
      "simple-chores-chore-admin-card-editor"
    ) as SimpleChoresChoreAdminCardEditor;
    editor.hass = makeHass([chore("alice", "dishes", "Pending")]);
    document.body.appendChild(editor);
    await editor.updateComplete;
    const changed = vi.fn();
    editor.addEventListener("config-changed", changed);
    const select = editor.shadowRoot!.querySelector("select")!;
    select.value = "dishes";
    select.dispatchEvent(new Event("change"));
    expect(changed.mock.calls[0][0].detail.config.chore).toBe("dishes");
  });
});
