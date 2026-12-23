import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import { HomeAssistant, parseChores } from "./types";
import type { ChoreAdminCardConfig } from "./simple-chores-chore-admin-card";

/** Visual config editor for simple-chores-chore-admin-card. */
@customElementOnce("simple-chores-chore-admin-card-editor")
export class SimpleChoresChoreAdminCardEditor extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _config: ChoreAdminCardConfig = {
    type: "custom:simple-chores-chore-admin-card",
    chore: "",
  };

  setConfig(config: ChoreAdminCardConfig): void {
    this._config = config;
  }

  protected render() {
    if (!this.hass) return nothing;
    const config = this._config;
    const chores = parseChores(this.hass.states);

    return html`
      <div class="form">
        <label>
          Chore
          <select
            @change=${(e: Event) =>
              this._update({ chore: (e.target as HTMLSelectElement).value })}
          >
            <option value="" disabled ?selected=${!config.chore}>Choose a chore</option>
            ${chores.map(
              (c) =>
                html`<option value=${c.slug} ?selected=${c.slug === config.chore}>
                  ${c.name}
                </option>`
            )}
          </select>
        </label>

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
                placeholder="Defaults to the chore's name"
                .value=${config.title ?? ""}
                @input=${(e: Event) =>
                  this._update({ title: (e.target as HTMLInputElement).value })}
              />
            </label>`
          : nothing}
      </div>
    `;
  }

  private _update(changes: Partial<ChoreAdminCardConfig>): void {
    const next: ChoreAdminCardConfig = { ...this._config, ...changes };
    if (!next.title) delete next.title;
    if (next.show_title !== false) delete next.show_title;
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
    input[type="text"],
    select {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-chore-admin-card-editor": SimpleChoresChoreAdminCardEditor;
  }
}
