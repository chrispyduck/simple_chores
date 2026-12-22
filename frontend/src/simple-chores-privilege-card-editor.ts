import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import { HomeAssistant, knownAssignees, parseChores, parsePrivileges } from "./types";
import type { PrivilegeCardConfig } from "./simple-chores-privilege-card";

const DATALIST_ID = "simple-chores-privilege-card-editor-assignees";

/**
 * Visual config editor for simple-chores-privilege-card (see
 * SimpleChoresPrivilegeCard.getConfigElement). Suggestions come from live
 * sensors rather than the admin-only user list, so it works for non-admin
 * dashboard editors too.
 */
@customElementOnce("simple-chores-privilege-card-editor")
export class SimpleChoresPrivilegeCardEditor extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _config: PrivilegeCardConfig = {
    type: "custom:simple-chores-privilege-card",
    assignee: "",
  };

  setConfig(config: PrivilegeCardConfig): void {
    this._config = config;
  }

  protected render() {
    if (!this.hass) return nothing;
    const config = this._config;
    const assignees = knownAssignees(
      parseChores(this.hass.states),
      parsePrivileges(this.hass.states)
    );
    const privileges = parsePrivileges(this.hass.states);
    const selected = new Set(config.privileges ?? []);

    return html`
      <div class="form">
        <label>
          Person
          <input
            type="text"
            list=${DATALIST_ID}
            placeholder="e.g. alice"
            .value=${config.assignee ?? ""}
            @input=${(e: Event) =>
              this._update({ assignee: (e.target as HTMLInputElement).value })}
          />
        </label>
        <datalist id=${DATALIST_ID}>
          ${assignees.map((a) => html`<option value=${a}></option>`)}
        </datalist>

        <label class="checkbox-item">
          <input
            type="checkbox"
            .checked=${config.show_title !== false}
            @change=${(e: Event) =>
              this._update({ show_title: (e.target as HTMLInputElement).checked })}
          />
          Show a title (turn off to use a heading card instead)
        </label>

        ${config.show_title !== false
          ? html`<label>
              Title (optional)
              <input
                type="text"
                placeholder="e.g. Alice's privileges"
                .value=${config.title ?? ""}
                @input=${(e: Event) =>
                  this._update({ title: (e.target as HTMLInputElement).value })}
              />
            </label>`
          : nothing}

        <div class="hint">
          Privileges to show. Leave all unticked to show every privilege this
          person has.
        </div>
        <div class="checkboxes">
          ${privileges.length === 0
            ? html`<span class="hint">No privileges defined yet.</span>`
            : privileges.map(
                (p) => html`
                  <label class="checkbox-item">
                    <input
                      type="checkbox"
                      .checked=${selected.has(p.slug)}
                      @change=${(e: Event) => {
                        const next = new Set(selected);
                        if ((e.target as HTMLInputElement).checked) next.add(p.slug);
                        else next.delete(p.slug);
                        this._update({ privileges: [...next] });
                      }}
                    />
                    ${p.name}
                  </label>
                `
              )}
        </div>
      </div>
    `;
  }

  private _update(changes: Partial<PrivilegeCardConfig>): void {
    const next: PrivilegeCardConfig = { ...this._config, ...changes };
    if (!next.title) delete next.title;
    if (next.show_title !== false) delete next.show_title;
    if (!next.privileges?.length) delete next.privileges;
    this._config = next;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: next },
        bubbles: true,
        composed: true,
      })
    );
  }

  static styles = css`
    .form {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 8px 0;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    input[type="text"] {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
    }
    .hint {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .checkboxes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
    }
    .checkbox-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-privilege-card-editor": SimpleChoresPrivilegeCardEditor;
  }
}
