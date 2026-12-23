import { html, type ReactiveController, type ReactiveControllerHost } from "lit";

import { DOMAIN, HomeAssistant, displayName } from "./types";

/**
 * Looks up assignees' display names for a card or editor, so it shows
 * "Alice Smith" instead of the login username stored as `assignee`. Asks the
 * integration rather than "config/auth/list", which is admin-only. Until the
 * answer arrives (or if it can't), name() returns the username.
 */
export class AssigneeNames implements ReactiveController {
  private _names: Record<string, string> = {};
  private _requested = false;

  constructor(private _host: ReactiveControllerHost & { hass?: HomeAssistant }) {
    _host.addController(this);
  }

  hostUpdated(): void {
    if (this._requested || !this._host.hass) return;
    this._requested = true;
    void this._load(this._host.hass);
  }

  name(assignee: string): string {
    return displayName(assignee, this._names);
  }

  private async _load(hass: HomeAssistant) {
    try {
      this._names = (await hass.callWS({ type: `${DOMAIN}/assignee_names` })) ?? {};
      this._host.requestUpdate();
    } catch (err) {
      console.warn("simple-chores: failed to load assignee names", err);
    }
  }
}

/** A person picker for card editors: shows names, stores usernames. */
export function assigneeSelect(
  assignees: string[],
  selected: string,
  names: AssigneeNames,
  onChange: (assignee: string) => void
) {
  // Keep a configured person selectable even if nothing is assigned to them.
  const options = !selected || assignees.includes(selected) ? assignees : [selected, ...assignees];
  return html`
    <select @change=${(e: Event) => onChange((e.target as HTMLSelectElement).value)}>
      <option value="" disabled ?selected=${!selected}>Choose a person</option>
      ${options.map(
        (a) => html`<option value=${a} ?selected=${a === selected}>${names.name(a)}</option>`
      )}
    </select>
  `;
}
