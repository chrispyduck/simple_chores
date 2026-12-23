import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import {
  DOMAIN as SERVICE_DOMAIN,
  HomeAssistant,
  PrivilegeAssigneeStatus,
  PrivilegeDefinition,
  parsePrivileges,
} from "./types";
import { AssigneeNames } from "./assignee-names";
import { BLOCK_PRESETS, blockMinutes, formatUntil } from "./privilege-helpers";

/**
 * Modal for blocking one privilege for one person, or - if it's already
 * blocked - editing that block (change the end time, edit the reason, or
 * unblock). The card appends this to document.body rather than rendering it
 * inside itself, so dashboard layouts that clip or reposition children
 * (sections views, scrolling containers) can't trap or cut it off.
 *
 * Fires a `closed` event when the user is done; the owner removes it.
 */
@customElementOnce("simple-chores-privilege-block-dialog")
export class SimpleChoresPrivilegeBlockDialog extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property() assignee = "";
  @property() slug = "";

  @state() private _preset = "1h";
  @state() private _customAmount = "2";
  @state() private _customUnit: "hours" | "days" = "hours";
  @state() private _reason = "";
  /** Reason text for an existing block; undefined until the user edits it. */
  @state() private _reasonEdit: string | undefined;
  @state() private _busy = false;
  @state() private _error: string | null = null;

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this._onKeydown);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this._onKeydown);
  }

  private _onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape") this._close();
  };

  private _names = new AssigneeNames(this);

  private _close = () => {
    this.dispatchEvent(new CustomEvent("closed", { bubbles: true, composed: true }));
  };

  private _lookup(): { privilege: PrivilegeDefinition; status: PrivilegeAssigneeStatus } | null {
    const wanted = this.assignee.toLowerCase();
    for (const privilege of parsePrivileges(this.hass.states)) {
      if (privilege.slug !== this.slug) continue;
      const status = privilege.assignees.find((a) => a.assignee.toLowerCase() === wanted);
      if (status) return { privilege, status };
    }
    return null;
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

  private async _block(user: string) {
    const minutes = blockMinutes(this._preset, this._customAmount, this._customUnit);
    if (minutes < 1) {
      this._error = "Enter how long to block it for.";
      return;
    }
    const reason = this._reason.trim();
    const ok = await this._call("temporarily_disable_privilege", {
      user,
      privilege_slug: this.slug,
      duration: minutes,
      ...(reason ? { reason } : {}),
    });
    if (ok) this._close();
  }

  private _adjust(user: string, minutes: number) {
    return this._call("adjust_temporary_disable", {
      user,
      privilege_slug: this.slug,
      adjustment: minutes,
    });
  }

  private async _done(user: string, original: string | undefined) {
    const edited = this._reasonEdit?.trim();
    if (edited !== undefined && edited !== (original ?? "")) {
      const ok = await this._call("adjust_temporary_disable", {
        user,
        privilege_slug: this.slug,
        adjustment: 0,
        reason: edited,
      });
      if (!ok) return;
    }
    this._close();
  }

  private async _unblock(user: string) {
    const ok = await this._call("clear_temporary_disable", {
      user,
      privilege_slug: this.slug,
    });
    if (ok) this._close();
  }

  protected render() {
    if (!this.hass) return nothing;
    const found = this._lookup();
    if (!found) return nothing;
    const { privilege, status } = found;
    const blocked = status.state === "Temporarily Disabled";

    return html`
      <div class="overlay" @click=${(e: MouseEvent) => e.target === e.currentTarget && this._close()}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="header">
            <h2>${blocked ? `${privilege.name} is blocked` : `Block ${privilege.name}`}</h2>
            <button class="icon" title="Close" @click=${this._close}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="body">
            ${blocked ? this._renderEdit(status) : this._renderNew(status)}
            ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : nothing}
          </div>
          <div class="footer">
            ${blocked
        ? html`
                  <button
                    class="unblock"
                    ?disabled=${this._busy}
                    @click=${() => this._unblock(status.assignee)}
                  >
                    <ha-icon icon="mdi:lock-open-variant-outline"></ha-icon>Unblock now
                  </button>
                  <span class="spacer"></span>
                  <button
                    class="primary"
                    ?disabled=${this._busy}
                    @click=${() => this._done(status.assignee, status.disableReason)}
                  >
                    Done
                  </button>
                `
        : html`
                  <span class="spacer"></span>
                  <button @click=${this._close}>Cancel</button>
                  <button
                    class="danger"
                    ?disabled=${this._busy}
                    @click=${() => this._block(status.assignee)}
                  >
                    Block
                  </button>
                `}
          </div>
        </div>
      </div>
    `;
  }

  private _renderNew(status: PrivilegeAssigneeStatus) {
    return html`
      <p class="hint">
        ${this._names.name(status.assignee)} won't be able to use this until the block ends, even
        if they finish their chores. You can unblock at any time.
      </p>
      <div class="presets">
        ${BLOCK_PRESETS.map(
      (p) => html`
            <button
              class="preset ${this._preset === p.id ? "selected" : ""}"
              aria-pressed=${this._preset === p.id ? "true" : "false"}
              @click=${() => (this._preset = p.id)}
            >
              ${p.label}
            </button>
          `
    )}
      </div>
      ${this._preset === "custom"
        ? html`<div class="custom">
            <input
              type="number"
              min="1"
              aria-label="How long"
              .value=${this._customAmount}
              @input=${(e: Event) => (this._customAmount = (e.target as HTMLInputElement).value)}
            />
            <select
              aria-label="Unit"
              @change=${(e: Event) =>
            (this._customUnit = (e.target as HTMLSelectElement).value as "hours" | "days")}
            >
              <option value="hours" ?selected=${this._customUnit === "hours"}>hours</option>
              <option value="days" ?selected=${this._customUnit === "days"}>days</option>
            </select>
          </div>`
        : nothing}
      <label>
        Reason <span class="optional">(optional)</span>
        <input
          type="text"
          .value=${this._reason}
          @input=${(e: Event) => (this._reason = (e.target as HTMLInputElement).value)}
        />
      </label>
    `;
  }

  private _renderEdit(status: PrivilegeAssigneeStatus) {
    const adjust = (label: string, minutes: number) => html`
      <button
        class="preset"
        ?disabled=${this._busy}
        @click=${() => this._adjust(status.assignee, minutes)}
      >
        ${label}
      </button>
    `;
    return html`
      <div class="until">
        <ha-icon icon="mdi:cancel"></ha-icon>
        <span
          >Blocked${status.disableUntil
            ? ` ${formatUntil(status.disableUntil).replace(/^Until/, "until")}`
            : ""}</span
        >
      </div>
      <div class="group-label">Change the time</div>
      <div class="adjust">
        ${adjust("− 1 hour", -60)} ${adjust("+ 1 hour", 60)} ${adjust("− 1 day", -1440)}
        ${adjust("+ 1 day", 1440)}
      </div>
      <label>
        Reason <span class="optional">(optional)</span>
        <input
          type="text"
          .value=${this._reasonEdit ?? status.disableReason ?? ""}
          @input=${(e: Event) => (this._reasonEdit = (e.target as HTMLInputElement).value)}
        />
      </label>
    `;
  }

  static styles = css`
    :host {
      --hover-bg: color-mix(in srgb, var(--primary-text-color, #000) 16%, transparent);
    }
    .overlay {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(0, 0, 0, 0.5);
      font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif);
    }
    .dialog {
      width: 100%;
      max-width: 420px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 14px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 12px 0 20px;
    }
    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 10px 20px 16px;
      overflow-y: auto;
    }
    .footer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px 18px;
    }
    .spacer {
      flex: 1;
    }
    .hint {
      margin: 0;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
      font-size: 13px;
    }
    /* A larger version of the status pill shown on the card's rows. */
    .until {
      display: flex;
      align-self: flex-start;
      align-items: center;
      gap: 8px;
      padding: 8px 16px 8px 12px;
      border-radius: 999px;
      font-size: 15px;
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
      font-weight: 500;
    }
    .group-label {
      margin-bottom: -6px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--secondary-text-color, #727272);
    }
    .presets,
    .adjust {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .adjust {
      grid-template-columns: repeat(2, 1fr);
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .optional {
      font-size: 12px;
      opacity: 0.8;
    }
    input[type="text"],
    input[type="number"],
    select {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
      box-sizing: border-box;
    }
    .custom {
      display: flex;
      gap: 8px;
    }
    .custom input {
      width: 90px;
    }
    button {
      font: inherit;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 36px;
      padding: 6px 14px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      cursor: pointer;
    }
    button ha-icon {
      --mdc-icon-size: 18px;
    }
    button:hover:not(:disabled) {
      background: var(--hover-bg);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    button.icon {
      border: none;
      background: none;
      padding: 6px;
      min-height: 0;
      border-radius: 50%;
      color: var(--secondary-text-color, #727272);
    }
    button.preset.selected {
      border-color: var(--primary-color, #03a9f4);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.14);
      color: var(--primary-color, #03a9f4);
      font-weight: 500;
    }
    button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: #fff;
    }
    button.danger {
      background: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
      color: #fff;
    }
    button.unblock {
      border-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-privilege-block-dialog": SimpleChoresPrivilegeBlockDialog;
  }
}
