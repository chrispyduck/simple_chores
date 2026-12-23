import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import {
  DEFAULT_PRIVILEGE_ICON,
  DOMAIN as SERVICE_DOMAIN,
  HomeAssistant,
  PrivilegeAssigneeStatus,
  PrivilegeDefinition,
  knownAssignees,
  parseChores,
  parsePrivileges,
} from "./types";
import { AssigneeNames } from "./assignee-names";
import { formatUntil, privilegeProgress } from "./privilege-helpers";
import type { SimpleChoresPrivilegeBlockDialog } from "./simple-chores-privilege-block-dialog";
import "./simple-chores-privilege-block-dialog";
// Registers <simple-chores-privilege-card-editor>, returned by
// getConfigElement() - imported for its side effect.
import "./simple-chores-privilege-card-editor";

export interface PrivilegeCardConfig {
  type: string;
  /** Assignee (HA username) whose privileges this card manages. */
  assignee: string;
  title?: string;
  /** Set false to hide the title, e.g. under a regular heading card. */
  show_title?: boolean;
  /** Only show these privilege slugs; empty or absent shows every one. */
  privileges?: string[];
}

/**
 * Lovelace card for managing one person's privileges from a dashboard: see
 * at a glance who is allowed what (and how close they are to earning it),
 * block a privilege for a while, unblock it, or switch a manual one on and
 * off. The same actions as the admin panel's Privileges tab, scoped to one
 * assignee, so it works on a wall tablet or a parent's own dashboard.
 */
@customElementOnce("simple-chores-privilege-card")
export class SimpleChoresPrivilegeCard extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _config!: PrivilegeCardConfig;
  @state() private _busy = false;
  @state() private _error: string | null = null;
  private _names = new AssigneeNames(this);
  /** The open block modal, if any (attached to document.body). */
  private _dialog?: SimpleChoresPrivilegeBlockDialog;

  setConfig(config: PrivilegeCardConfig): void {
    if (!config.assignee) {
      throw new Error("simple-chores-privilege-card: 'assignee' is required");
    }
    this._config = config;
  }

  getCardSize(): number {
    return 3;
  }

  static getStubConfig(hass?: HomeAssistant): Partial<PrivilegeCardConfig> {
    const assignees = hass ? knownAssignees(parseChores(hass.states), []) : [];
    return { assignee: assignees[0] ?? "" };
  }

  static async getConfigElement(): Promise<HTMLElement> {
    return document.createElement("simple-chores-privilege-card-editor");
  }

  /**
   * Only administrators get controls: everyone else sees status only. This
   * is a UI gate (like the admin panel's sidebar gating) - HA doesn't
   * restrict who may call this integration's privilege services.
   */
  private _canEdit(): boolean {
    return this.hass?.user?.is_admin === true;
  }

  private _title(): string {
    if (this._config.show_title === false) return "";
    if (this._config.title !== undefined) return this._config.title;
    const name = this._names.name(this._config.assignee);
    return `${name.charAt(0).toUpperCase()}${name.slice(1)}'s privileges`;
  }

  /** This assignee's privileges, each narrowed to just their own status. */
  private _rows(): Array<{ privilege: PrivilegeDefinition; status: PrivilegeAssigneeStatus }> {
    const wanted = this._config.assignee.toLowerCase();
    const only = this._config.privileges?.length ? new Set(this._config.privileges) : null;
    const rows: Array<{ privilege: PrivilegeDefinition; status: PrivilegeAssigneeStatus }> = [];
    for (const privilege of parsePrivileges(this.hass.states)) {
      if (only && !only.has(privilege.slug)) continue;
      const status = privilege.assignees.find((a) => a.assignee.toLowerCase() === wanted);
      if (status) rows.push({ privilege, status });
    }
    return rows;
  }

  private async _call(service: string, data: Record<string, unknown>): Promise<boolean> {
    this._busy = true;
    this._error = null;
    try {
      await this.hass.callService(SERVICE_DOMAIN, service, data);
      return true;
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
      return false;
    } finally {
      this._busy = false;
    }
  }

  private _toggleManual(p: PrivilegeDefinition, s: PrivilegeAssigneeStatus) {
    if (!this._canEdit()) return Promise.resolve(false);
    return this._call(s.state === "Enabled" ? "disable_privilege" : "enable_privilege", {
      user: s.assignee,
      privilege_slug: p.slug,
    });
  }

  /** Open the block / edit-block modal for one privilege. */
  private _openDialog(p: PrivilegeDefinition, s: PrivilegeAssigneeStatus) {
    if (!this._canEdit()) return;
    this._closeDialog();
    const dialog = document.createElement(
      "simple-chores-privilege-block-dialog"
    ) as SimpleChoresPrivilegeBlockDialog;
    dialog.assignee = s.assignee;
    dialog.slug = p.slug;
    dialog.hass = this.hass;
    dialog.addEventListener("closed", () => this._closeDialog());
    document.body.appendChild(dialog);
    this._dialog = dialog;
  }

  private _closeDialog() {
    this._dialog?.remove();
    this._dialog = undefined;
  }

  protected updated(): void {
    if (!this.hass) return;
    // Close the modal if the user stops being an admin while it is open.
    if (this._dialog && !this._canEdit()) this._closeDialog();
    if (this._dialog) this._dialog.hass = this.hass;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._closeDialog();
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;
    const rows = this._rows();
    const chores = parseChores(this.hass.states);
    const title = this._title();

    return html`
      <ha-card>
        ${title ? html`<div class="title">${title}</div>` : nothing}
        ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : nothing}
        ${rows.length === 0
          ? html`<div class="empty">No privileges for ${this._names.name(this._config.assignee)}</div>`
          : rows.map(({ privilege, status }) => this._renderRow(privilege, status, chores))}
      </ha-card>
    `;
  }

  private _renderRow(
    p: PrivilegeDefinition,
    s: PrivilegeAssigneeStatus,
    chores: ReturnType<typeof parseChores>
  ) {
    const blocked = s.state === "Temporarily Disabled";
    const allowed = s.state === "Enabled";
    const manual = p.behavior === "manual";
    const progress =
      s.state === "Disabled" && !manual ? privilegeProgress(p, s.assignee, chores) : null;
    const blockNote = blocked
      ? [s.disableUntil ? formatUntil(s.disableUntil) : "", s.disableReason]
          .filter(Boolean)
          .join(": ")
      : "";
    const cls = allowed ? "good" : blocked ? "bad" : "warn";
    const label = blocked
      ? html`<ha-icon icon="mdi:cancel"></ha-icon>Blocked`
      : allowed
        ? html`<ha-icon icon="mdi:check-circle-outline"></ha-icon>Allowed`
        : manual
          ? html`<ha-icon icon="mdi:toggle-switch-off-outline"></ha-icon>Turned off`
          : html`<ha-icon icon="mdi:progress-clock"></ha-icon>Not earned yet`;

    return html`
      <div class="item">
        <div class="line">
          <ha-icon class="icon ${cls}" .icon=${p.icon || DEFAULT_PRIVILEGE_ICON}></ha-icon>
          <div class="info">
            <div class="name">${p.name}</div>
            <div class="status">
              <span class="pill ${cls}">${label}</span>
              ${blockNote ? html`<span class="progress">${blockNote}</span>` : nothing}
              ${progress
                ? html`<span class="progress"
                    >${progress.done} of ${progress.total} chore${progress.total === 1
                      ? ""
                      : "s"} done</span
                  >`
                : nothing}
            </div>
          </div>
          <div class="actions">
            ${!this._canEdit()
              ? nothing
              : html`${manual && !blocked
              ? html`<button
                  ?disabled=${this._busy}
                  @click=${() => this._toggleManual(p, s)}
                >
                  <ha-icon
                    icon=${allowed ? "mdi:toggle-switch-off-outline" : "mdi:toggle-switch"}
                  ></ha-icon
                  >${allowed ? "Turn off" : "Turn on"}
                </button>`
              : nothing}
            ${blocked
              ? html`<button
                  class="strong"
                  ?disabled=${this._busy}
                  @click=${() => this._openDialog(p, s)}
                >
                  <ha-icon icon="mdi:pencil-outline"></ha-icon>Edit block
                </button>`
              : html`<button
                  ?disabled=${this._busy}
                  @click=${() => this._openDialog(p, s)}
                >
                  <ha-icon icon="mdi:cancel"></ha-icon>Block…
                </button>`}`}
          </div>
        </div>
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
      padding: 10px 0;
    }
    /* Dividers only between rows, so nothing draws above the first one
       whether or not a title (or error) precedes it. */
    .item + .item {
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .line {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .icon {
      --mdc-icon-size: 28px;
      flex-shrink: 0;
      color: var(--secondary-text-color, #727272);
    }
    .icon.good {
      color: var(--success-color, #2e7d32);
    }
    .icon.bad {
      color: var(--error-color, #db4437);
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    .name {
      font-size: 15px;
      font-weight: 500;
    }
    .status {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
      margin-top: 2px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .pill ha-icon {
      --mdc-icon-size: 14px;
    }
    .pill.good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .pill.warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .pill.bad {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .progress {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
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
    button.strong {
      border-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
      font-weight: 500;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-privilege-card": SimpleChoresPrivilegeCard;
  }
}

window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-privilege-card",
  name: "Privileges",
  description:
    "Manage one assignee's Simple Chores privileges: block, unblock, and turn manual ones on or off.",
  preview: true,
});
