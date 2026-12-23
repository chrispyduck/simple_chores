import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import {
  ChoreAssigneeStatus,
  ChoreDefinition,
  ChoreStateValue,
  DEFAULT_CHORE_ICON,
  DOMAIN,
  HomeAssistant,
  parseChores,
} from "./types";
import { AssigneeNames } from "./assignee-names";
// Registers <simple-chores-chore-admin-card-editor>, returned by
// getConfigElement() - imported for its side effect.
import "./simple-chores-chore-admin-card-editor";

export interface ChoreAdminCardConfig {
  type: string;
  /** Slug of the chore this card manages. */
  chore: string;
  /** Defaults to the chore's name. */
  title?: string;
  /** Set false to hide the title, e.g. under a regular heading card. */
  show_title?: boolean;
}

const STATE_LABELS: Record<ChoreStateValue, string> = {
  Pending: "Pending",
  Active: "In progress",
  Complete: "Done",
  "Not Requested": "Not needed",
};

const STATE_CLASSES: Record<ChoreStateValue, string> = {
  Pending: "warn",
  Active: "active",
  Complete: "good",
  "Not Requested": "",
};

/**
 * Lovelace card giving an admin a cut-down view of one chore: each
 * assignee's status, with buttons to request it or reset it. Deliberately
 * has no way to edit or delete the chore - that stays in the admin panel.
 */
@customElementOnce("simple-chores-chore-admin-card")
export class SimpleChoresChoreAdminCard extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _config!: ChoreAdminCardConfig;
  @state() private _busy = false;
  @state() private _error: string | null = null;
  private _names = new AssigneeNames(this);

  setConfig(config: ChoreAdminCardConfig): void {
    if (!config.chore) {
      throw new Error("simple-chores-chore-admin-card: 'chore' is required");
    }
    this._config = config;
    this._error = null;
  }

  getCardSize(): number {
    return 3;
  }

  static getStubConfig(hass?: HomeAssistant): Partial<ChoreAdminCardConfig> {
    return { chore: (hass && parseChores(hass.states)[0]?.slug) || "" };
  }

  static async getConfigElement(): Promise<HTMLElement> {
    return document.createElement("simple-chores-chore-admin-card-editor");
  }

  /**
   * Only administrators get buttons: everyone else sees status only. This is
   * a UI gate, like the privilege card's - HA doesn't restrict who may call
   * this integration's services.
   */
  private _canEdit(): boolean {
    return this.hass?.user?.is_admin === true;
  }

  private async _mark(service: "mark_pending" | "mark_not_requested", assignee: string) {
    if (!this._canEdit()) return;
    this._busy = true;
    this._error = null;
    try {
      await this.hass.callService(DOMAIN, service, {
        chore_slug: this._config.chore,
        user: assignee,
      });
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
    } finally {
      this._busy = false;
    }
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;
    const chore = parseChores(this.hass.states).find((c) => c.slug === this._config.chore);
    const title =
      this._config.show_title === false ? "" : (this._config.title ?? chore?.name ?? "");

    return html`
      <ha-card>
        ${title
          ? html`<div class="title">
              <ha-icon .icon=${chore?.icon || DEFAULT_CHORE_ICON}></ha-icon>${title}
            </div>`
          : nothing}
        ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : nothing}
        ${chore
          ? chore.assignees.map((a) => this._renderRow(chore, a))
          : html`<div class="empty">Chore "${this._config.chore}" not found</div>`}
      </ha-card>
    `;
  }

  private _renderRow(chore: ChoreDefinition, a: ChoreAssigneeStatus) {
    const name = this._names.name(a.assignee);
    // Requesting a finished chore again takes back what it earned (see
    // mark_pending in services.py), so say so before it's pressed.
    const requestHint =
      a.state === "Complete"
        ? `Request ${chore.name} again (takes back the points it earned)`
        : `Request ${chore.name}`;

    return html`
      <div class="item">
        <div class="info">
          <span class="name">${name}</span>
          <span class="pill ${STATE_CLASSES[a.state] ?? ""}"
            >${STATE_LABELS[a.state] ?? a.state}</span
          >
        </div>
        ${this._canEdit()
          ? html`<div class="actions">
              <button
                class="request"
                title=${requestHint}
                aria-label="Request for ${name}"
                ?disabled=${this._busy || a.state === "Pending"}
                @click=${() => this._mark("mark_pending", a.assignee)}
              >
                <ha-icon icon="mdi:plus-circle-outline"></ha-icon>Request
              </button>
              <button
                class="reset"
                title="Take it off their list"
                aria-label="Reset for ${name}"
                ?disabled=${this._busy || a.state === "Not Requested"}
                @click=${() => this._mark("mark_not_requested", a.assignee)}
              >
                <ha-icon icon="mdi:restore"></ha-icon>Reset
              </button>
            </div>`
          : nothing}
      </div>
    `;
  }

  static styles = css`
    :host {
      display: block;
      --hover-bg: color-mix(in srgb, var(--primary-text-color, #000) 16%, transparent);
    }
    ha-card {
      padding: 8px 16px 12px;
    }
    .title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 500;
      padding: 8px 0;
    }
    .empty,
    .error {
      padding: 12px 0;
      font-size: 14px;
    }
    .empty {
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
    }
    .item {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px 12px;
      padding: 10px 0;
    }
    .item + .item {
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .info {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
    }
    .name {
      font-size: 15px;
      font-weight: 500;
    }
    .pill {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--secondary-background-color, #f0f0f0);
      color: var(--secondary-text-color, #727272);
    }
    .pill.good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .pill.warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .pill.active {
      background: color-mix(in srgb, var(--accent-color, #ff9800) 15%, transparent);
      color: var(--accent-color, #ff9800);
    }
    .actions {
      display: flex;
      gap: 6px;
      margin-left: auto;
    }
    button {
      font: inherit;
      font-size: 13px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: 30px;
      padding: 3px 12px 3px 8px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 999px;
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #727272);
      cursor: pointer;
      white-space: nowrap;
    }
    button ha-icon {
      --mdc-icon-size: 16px;
    }
    button:hover:not(:disabled) {
      background: var(--hover-bg);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-chore-admin-card": SimpleChoresChoreAdminCard;
  }
}

window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-chore-admin-card",
  name: "Chore admin",
  description: "Request or reset one Simple Chores chore for the people assigned to it.",
  preview: true,
});
