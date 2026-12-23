import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import { HassEntity, HomeAssistant, knownAssignees, parseChores } from "./types";
import {
  isChoreEntity,
  type ChoreCardConfig,
  type ChoreCardOptions,
  type SimpleChoresChoreCard,
} from "./simple-chores-chore-card";
// Registers <simple-chores-chore-card> (which renders the active chore) and
// <simple-chores-active-chore-card-editor> - imported for side effects.
import "./simple-chores-chore-card";
import "./simple-chores-active-chore-card-editor";
import { AssigneeNames } from "./assignee-names";

export interface ActiveChoreCardConfig extends ChoreCardOptions {
  type: string;
  /** Assignee (HA username) whose timer-driving chore to show. */
  assignee: string;
}

/** Whether an Active chore sensor has a timer of any kind running or paused. */
function hasTimer(entity: HassEntity): boolean {
  const a = entity.attributes;
  return Boolean(a.timer_entity) || Boolean(a.timer_ends_at) || typeof a.timer_paused_remaining === "number";
}

/** A sortable timestamp for "how recently did this chore take over its timer". */
function timerStartedMs(entity: HassEntity): number {
  const a = entity.attributes;
  for (const value of [a.timer_started_at, a.active_since, entity.last_changed]) {
    const ms = typeof value === "string" ? Date.parse(value) : NaN;
    if (!Number.isNaN(ms)) return ms;
  }
  return -Infinity;
}

/**
 * The entity id of the chore driving `assignee`'s timer, or null if none.
 *
 * Candidates are the assignee's Active chores with a timer: those linked to
 * `timerEntity` when one is given, otherwise any with a linked helper or a
 * built-in (mark_active timer_minutes) timer. Several Active chores can share
 * one helper - starting a second chore re-links the helper without
 * unlinking the first - so the one that most recently (re)started its timer
 * wins (the sensor's timer_started_at; active_since / last_changed for
 * sensors from before that attribute existed).
 */
export function drivingChoreEntityId(
  states: Record<string, HassEntity>,
  assignee: string,
  timerEntity?: string
): string | null {
  const wanted = assignee.toLowerCase();
  let best: { id: string; at: number } | null = null;
  for (const [id, entity] of Object.entries(states)) {
    if (!isChoreEntity(id, entity) || entity.state !== "Active") continue;
    if (String(entity.attributes.assignee ?? "").toLowerCase() !== wanted) continue;
    if (timerEntity ? entity.attributes.timer_entity !== timerEntity : !hasTimer(entity)) continue;
    const at = timerStartedMs(entity);
    // Ties (e.g. no timestamps at all) go to the lowest entity id, so the
    // pick is stable across renders.
    if (!best || at > best.at || (at === best.at && id < best.id)) best = { id, at };
  }
  return best?.id ?? null;
}

/**
 * Lovelace card showing the one chore currently driving an assignee's timer,
 * drawn by a real <simple-chores-chore-card> with this card's options - so
 * it looks and behaves exactly like that chore's own card, countdown and
 * options panel included. Shows a short placeholder while nothing is.
 *
 * Without a `timer_entity` configured, the chore card is given the chore's
 * own linked helper (if it has one), so its countdown and pause / resume /
 * stop still drive the right timer.
 */
@customElementOnce("simple-chores-active-chore-card")
export class SimpleChoresActiveChoreCard extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _config!: ActiveChoreCardConfig;

  /** The chore card for the current driving chore, reused while it stays the same. */
  private _card?: SimpleChoresChoreCard;
  private _cardKey?: string;

  private _names = new AssigneeNames(this);
  setConfig(config: ActiveChoreCardConfig): void {
    if (!config.assignee) {
      throw new Error("simple-chores-active-chore-card: 'assignee' is required");
    }
    this._config = config;
  }

  getCardSize(): number {
    return 2;
  }

  static getStubConfig(hass?: HomeAssistant): Partial<ActiveChoreCardConfig> {
    const assignees = hass ? knownAssignees(parseChores(hass.states), []) : [];
    return { assignee: assignees[0] ?? "" };
  }

  static async getConfigElement(): Promise<HTMLElement> {
    return document.createElement("simple-chores-active-chore-card-editor");
  }

  protected willUpdate(): void {
    if (!this._config || !this.hass) return;
    const id = drivingChoreEntityId(
      this.hass.states,
      this._config.assignee,
      this._config.timer_entity
    );
    if (!id) {
      this._card = undefined;
      this._cardKey = undefined;
      return;
    }
    const childConfig = this._childConfig(id);
    const key = JSON.stringify(childConfig);
    if (!this._card) this._card = document.createElement("simple-chores-chore-card");
    // A new chore (or new options) gets a fresh config; the same chore keeps
    // its card untouched so its options panel and countdown aren't reset.
    if (key !== this._cardKey) {
      this._card.setConfig(childConfig);
      this._cardKey = key;
    }
    this._card.hass = this.hass;
  }

  private _childConfig(entity: string): ChoreCardConfig {
    const { type: _type, assignee: _assignee, ...options } = this._config;
    const timer =
      options.timer_entity ?? (this.hass.states[entity]?.attributes.timer_entity || undefined);
    return {
      ...options,
      ...(timer ? { timer_entity: timer } : {}),
      type: "custom:simple-chores-chore-card",
      entity,
    };
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;
    if (!this._card) {
      return html`<ha-card class="empty">No active chore for ${this._names.name(this._config.assignee)}</ha-card>`;
    }
    return html`${this._card}`;
  }

  static styles = css`
    :host {
      display: block;
    }
    .empty {
      padding: 16px;
      color: var(--secondary-text-color);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-active-chore-card": SimpleChoresActiveChoreCard;
  }
}

window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-active-chore-card",
  name: "Active chore",
  description: "Shows the Simple Chores chore currently driving one assignee's timer.",
  preview: true,
});
