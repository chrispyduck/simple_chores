import { LitElement, html, css, nothing, PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";
import { formatUntil, privilegeProgress } from "./privilege-helpers";
// The same block / edit-block modal the dashboard privilege card uses.
import type { SimpleChoresPrivilegeBlockDialog } from "./simple-chores-privilege-block-dialog";
import "./simple-chores-privilege-block-dialog";

import {
  CategoryDefinition,
  CategoryDraft,
  ChoreAssigneeStatus,
  ChoreDefinition,
  ChoreDraft,
  ChoreFrequency,
  CHORE_FREQUENCIES,
  DEFAULT_CATEGORY_ICON,
  DEFAULT_CHORE_ICON,
  DEFAULT_PRIVILEGE_ICON,
  HaUserInfo,
  HistoryAction,
  HistoryEntry,
  HISTORY_ACTIONS,
  HomeAssistant,
  MAX_SUGGESTED_DURATION_MINUTES,
  PointGoalDefinition,
  PrivilegeAssigneeStatus,
  PrivilegeBehavior,
  PrivilegeDefinition,
  PrivilegeDraft,
  PRIVILEGE_BEHAVIORS,
  SettingsDefinition,
  SummaryDefinition,
  UNCATEGORIZED,
  Weekday,
  WEEKDAYS,
  categoryToDraft,
  choreToDraft,
  displayName,
  emptyCategoryDraft,
  emptyChoreDraft,
  emptyPrivilegeDraft,
  formatDuration,
  historyActionClass,
  historyActionLabel,
  knownAssignees,
  parseCategories,
  parseChores,
  describeActivityClock,
  parseHistoryEntries,
  parsePointGoals,
  parsePrivileges,
  parseSettings,
  parseSuggestedDuration,
  parseSummaries,
  privilegeToDraft,
  sanitizeSlug,
  userDisplayNameMap,
} from "./types";

const SERVICE_DOMAIN = "simple_chores";

// Sentinel for the chores-tab category filter's "show only uncategorized
// chores" option. Distinct from UNCATEGORIZED ("") so "" can keep meaning
// "no filter, show every chore" in the filter dropdown.
const UNCATEGORIZED_FILTER = "__uncategorized__";

type Tab = "chores" | "privileges" | "categories" | "users" | "history" | "settings";

type ChoreSortKey = "name" | "points" | "frequency" | "category";

interface DialogState {
  kind: "chore" | "privilege" | "category";
  original?: string; // slug being edited; undefined when creating
  draft: ChoreDraft | PrivilegeDraft | CategoryDraft;
}

/** Local editable copy of SettingsDefinition, backing the Settings tab. */
interface SettingsDraft {
  autoFinalizeEnabled: boolean;
  autoFinalizeDelayMinutes: number;
  newDayTime: string;
  newWeekDay: Weekday;
  newWeekTime: string;
}

/** Draft backing the Settings tab's "reset points" danger-zone dialog. */
interface ResetPointsDraft {
  user: string; // "" means all users
  resetTotal: boolean;
}

/** Friendly wording for each chore state. */
const CHORE_STATE_LABELS: Record<string, string> = {
  "Not Requested": "Not needed",
  Pending: "To do",
  Active: "In progress",
  Complete: "Done",
};

const TAB_ICONS: Record<Tab, string> = {
  chores: "mdi:broom",
  privileges: "mdi:star-circle-outline",
  categories: "mdi:shape-outline",
  users: "mdi:account-multiple-outline",
  history: "mdi:history",
  settings: "mdi:cog-outline",
};

/** Draft backing the Chores tab's "start chore" (mark active) dialog. */
interface StartChoreDraft {
  slug: string;
  choreName: string;
  assignee: string;
  /** Raw input text; blank means no timer. */
  timerMinutes: string;
}

/** Draft backing the Users tab's "edit point goal" dialog. */
interface PointGoalDraft {
  entityId: string;
  assignee: string;
  /** Raw input text. */
  value: string;
}

/** Draft backing the Users tab's "adjust points" dialog. */
interface AdjustPointsDraft {
  assignee: string;
  /** Raw input text. */
  adjustment: string;
  reason: string;
}

/** Draft backing the History tab's "undo completion" dialog. */
interface UndoCompletionDraft {
  entryId: string;
  choreName: string;
  assignee: string;
  awarded: number; // the original entry's points_delta, for the confirmation copy
  reason: string;
  penalty: number;
}

/**
 * Admin panel for managing Simple Chores chore and privilege definitions,
 * and for day-to-day operations (marking chores, enabling/disabling
 * privileges, starting a new day) that would otherwise require calling
 * services by hand.
 *
 * There is no dedicated backend API for this panel: chore/privilege
 * definitions are reconstructed from the `sensor.simple_chore_*` entities
 * the integration already publishes (see types.ts), and every mutation is a
 * plain `hass.callService` call to the same services the YAML dashboards and
 * automations use. Home Assistant only shows this panel to administrators
 * (see panel.py's require_admin=True), which is what actually restricts it.
 */
@customElementOnce("simple-chores-panel")
export class SimpleChoresPanel extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ type: Boolean }) narrow = false;

  @state() private _tab: Tab = "chores";
  @state() private _dialog: DialogState | null = null;
  @state() private _busy = false;
  @state() private _error: string | null = null;
  @state() private _bulkUser = "";
  @state() private _categoryFilter = "";
  @state() private _choreSort: ChoreSortKey = "name";
  @state() private _userDisplayNames: Record<string, string> = {};
  @state() private _settingsDraft: SettingsDraft | null = null;
  @state() private _resetPointsDialog: ResetPointsDraft | null = null;
  @state() private _undoDialog: UndoCompletionDraft | null = null;
  @state() private _startDialog: StartChoreDraft | null = null;
  @state() private _goalDialog: PointGoalDraft | null = null;
  @state() private _adjustDialog: AdjustPointsDraft | null = null;
  /**
   * Wall-clock time (ms) used to render Active chores' running clocks. Ticks
   * once a second, but only while some chore is Active (see _hasActiveChore),
   * so an idle panel doesn't re-render needlessly.
   */
  @state() private _now = Date.now();
  private _hasActiveChore = false;
  private _clockInterval: number | undefined;
  /**
   * Rows (keyed by `${slug}:${assignee}`) whose temporary-block "until" time
   * just changed server-side, so the date should flash briefly. Populated by
   * `_detectUntilChanges` and self-clears after the animation finishes.
   */
  @state() private _untilFlash: Record<string, boolean> = {};
  /** Last-seen `disableUntil` per row, used to detect the change above. */
  private _lastDisableUntil: Record<string, string | undefined> = {};
  @state() private _historyEntries: HistoryEntry[] | null = null;
  @state() private _historyLoading = false;
  @state() private _historyUserFilter = "";
  @state() private _historyCategoryFilter = "";
  @state() private _historyChoreFilter = "";
  /** Empty means no event-type filter is applied (all actions shown). */
  @state() private _historyActionFilter: HistoryAction[] = [];
  private _loadedUserDisplayNames = false;
  /** Key of the open "more actions" menu (a chore row, or "day"), if any. */
  @state() private _openMenu: string | null = null;
  /** Brief confirmation message shown at the bottom of the panel. */
  @state() private _toast: string | null = null;
  private _toastTimer: number | undefined;
  /** Whether the create/edit dialog's "Advanced" section is expanded. */
  @state() private _showAdvanced = false;
  /** Privilege form: earned by all requested chores, or a specific list. */
  @state() private _linkedMode: "all" | "specific" = "all";
  /** The open block / edit-block modal (attached to document.body), if any. */
  private _blockModal?: SimpleChoresPrivilegeBlockDialog;

  protected updated(changed: PropertyValues): void {
    if (this._blockModal && this.hass) this._blockModal.hass = this.hass;
    if (changed.has("hass") && !this.hass?.user?.is_admin) {
      // The panel is only registered for admins, but guard anyway in case a
      // token is shared or the frontend caches a stale panel list.
      this._error =
        "You must be an administrator to manage chores and privileges.";
    }
    if (this.hass && !this._loadedUserDisplayNames) {
      this._loadedUserDisplayNames = true;
      this._loadUserDisplayNames();
    }
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("_dialog") && !this._dialog) this._showAdvanced = false;
    if (changed.has("hass") && this.hass) {
      this._detectUntilChanges();
      this._hasActiveChore = Object.entries(this.hass.states).some(
        ([id, entity]) =>
          id.startsWith("sensor.simple_chore_") && entity.state === "Active"
      );
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._clockInterval = window.setInterval(() => {
      if (this._hasActiveChore) this._now = Date.now();
    }, 1000);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._closeBlockModal();
    window.clearInterval(this._clockInterval);
    this._clockInterval = undefined;
  }

  /**
   * Compare each privilege assignee's `disableUntil` against what we last
   * saw, so a server-side change (extending/shortening a block, or a fresh
   * block appearing) can flash the "until" date instead of silently
   * updating - easy to miss otherwise since it's just text in a chip.
   */
  private _detectUntilChanges(): void {
    const privileges = parsePrivileges(this.hass.states);
    let flashed: Record<string, boolean> | null = null;
    for (const p of privileges) {
      for (const a of p.assignees) {
        const key = this._disableReasonKey(p.slug, a.assignee);
        const previous = this._lastDisableUntil[key];
        if (previous !== undefined && previous !== a.disableUntil) {
          flashed = flashed ?? {};
          flashed[key] = true;
          this._scheduleUntilFlashClear(key);
        }
        this._lastDisableUntil[key] = a.disableUntil;
      }
    }
    if (flashed) {
      this._untilFlash = { ...this._untilFlash, ...flashed };
    }
  }

  private _scheduleUntilFlashClear(key: string): void {
    setTimeout(() => {
      if (!this._untilFlash[key]) return;
      const { [key]: _discard, ...rest } = this._untilFlash;
      this._untilFlash = rest;
    }, 900);
  }

  /**
   * Fetch every HA user's display name, keyed by their lowercased login
   * username, so assignees (stored as usernames - see README) can be shown
   * as people's actual names. Best-effort: falls back to raw usernames
   * everywhere if this fails, rather than blocking the panel on it.
   */
  private async _loadUserDisplayNames(): Promise<void> {
    try {
      const users = await this.hass.callWS<HaUserInfo[]>({
        type: "config/auth/list",
      });
      this._userDisplayNames = userDisplayNameMap(users);
    } catch (err) {
      console.warn("simple-chores-panel: failed to load user display names", err);
    }
  }

  private _displayName(assignee: string): string {
    return displayName(assignee, this._userDisplayNames);
  }

  render() {
    if (!this.hass) return nothing;

    const chores = parseChores(this.hass.states);
    const privileges = parsePrivileges(this.hass.states);
    const categories = parseCategories(this.hass.states);
    const settings = parseSettings(this.hass.states);
    const summaries = parseSummaries(this.hass.states);
    const pointGoals = parsePointGoals(this.hass.states);
    const assignees = knownAssignees(chores, privileges);

    return html`
      <div class="toolbar">
        <ha-icon icon="mdi:clipboard-check-outline"></ha-icon>
        <span class="toolbar-title">Chores</span>
        ${this._busy
          ? html`<ha-icon class="spin" icon="mdi:loading"></ha-icon>`
          : nothing}
      </div>

      <div class="content">
        ${this._error
          ? html`
              <div class="banner error">
                <span>${this._error}</span>
                <button class="icon-button" @click=${this._dismissError}>
                  <ha-icon icon="mdi:close"></ha-icon>
                </button>
              </div>
            `
          : nothing}

        <div class="tabs">
          ${(
            [
              ["chores", "Chores"],
              ["privileges", "Privileges"],
              ["categories", "Categories"],
              ["users", "Users"],
              ["history", "History"],
              ["settings", "Settings"],
            ] as Array<[Tab, string]>
          ).map(
            ([id, label]) => html`
              <button
                class="tab ${this._tab === id ? "active" : ""}"
                @click=${() =>
                  id === "history" ? this._openHistoryTab() : this._selectTab(id)}
              >
                <ha-icon icon=${TAB_ICONS[id]}></ha-icon>
                ${label}
              </button>
            `
          )}
        </div>

        ${this._tab === "chores"
          ? this._renderChoresTab(chores, categories, assignees)
          : this._tab === "privileges"
            ? this._renderPrivilegesTab(privileges, chores, assignees)
            : this._tab === "categories"
              ? this._renderCategoriesTab(categories, assignees)
              : this._tab === "users"
                ? this._renderUsersTab(assignees, summaries, pointGoals)
                : this._tab === "history"
                  ? this._renderHistoryTab(chores, categories, assignees)
                  : this._renderSettingsTab(settings, assignees)}
      </div>

      ${this._dialog ? this._renderDialog(chores, categories, assignees) : nothing}
      ${this._resetPointsDialog ? this._renderResetPointsDialog(assignees) : nothing}
      ${this._undoDialog ? this._renderUndoDialog() : nothing}
      ${this._startDialog ? this._renderStartDialog() : nothing}
      ${this._goalDialog ? this._renderGoalDialog() : nothing}
      ${this._adjustDialog ? this._renderAdjustDialog() : nothing}
      ${this._toast
        ? html`<div class="toast" role="status">${this._toast}</div>`
        : nothing}
      ${this._openMenu
        ? html`<div class="menu-backdrop" @click=${this._closeMenu}></div>`
        : nothing}
    `;
  }

  private _selectTab(tab: Tab) {
    this._tab = tab;
    this._openMenu = null;
  }

  private _toggleMenu(key: string) {
    this._openMenu = this._openMenu === key ? null : key;
  }

  private _closeMenu = () => {
    this._openMenu = null;
  };

  /** Show a short confirmation at the bottom of the panel. */
  private _notify(message: string) {
    this._toast = message;
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this._toast = null;
    }, 2500);
  }

  // --- Chores tab ----------------------------------------------------

  private _renderChoresTab(
    chores: ChoreDefinition[],
    categories: CategoryDefinition[],
    assignees: string[]
  ) {
    const filtered = chores.filter((chore) => {
      if (this._categoryFilter) {
        if (this._categoryFilter === UNCATEGORIZED_FILTER) {
          if (chore.category) return false;
        } else if (chore.category !== this._categoryFilter) {
          return false;
        }
      }
      if (this._bulkUser && !chore.assignees.some((a) => a.assignee === this._bulkUser)) {
        return false;
      }
      return true;
    });
    const sorted = this._sortChores(filtered, categories);

    // Only offer "Finalize by category" once a specific category is picked -
    // it needs one to scope to, unlike Reset completed / Start new day.
    const canFinalizeByCategory =
      this._categoryFilter && this._categoryFilter !== UNCATEGORIZED_FILTER;

    return html`
      <div class="actions-row">
        <button class="primary" @click=${this._openCreateChore}>
          <ha-icon icon="mdi:plus"></ha-icon> New chore
        </button>
        <div class="spacer"></div>
        <div class="menu-wrap">
          <button
            title="Reset or roll over chores for everyone (or just the person picked below)"
            @click=${() => this._toggleMenu("day")}
          >
            <ha-icon icon="mdi:calendar-refresh-outline"></ha-icon> Day actions
            <ha-icon icon="mdi:menu-down"></ha-icon>
          </button>
          ${this._openMenu === "day"
            ? html`
                <div class="menu menu-right" role="menu">
                  <button class="menu-item" @click=${() => this._resetCompleted(chores)}>
                    <ha-icon icon="mdi:broom"></ha-icon>
                    <span>
                      Clear completed chores
                      <small>Put every done chore back to "not needed"</small>
                    </span>
                  </button>
                  <button class="menu-item" @click=${() => this._startNewDay()}>
                    <ha-icon icon="mdi:weather-sunset-up"></ha-icon>
                    <span>
                      Start a new day
                      <small>Score today's chores, then reset them</small>
                    </span>
                  </button>
                  ${canFinalizeByCategory
                    ? html`
                        <button
                          class="menu-item"
                          @click=${() =>
                            this._categoryAction(
                              this._categoryFilter,
                              "finalize_by_category"
                            )}
                        >
                          <ha-icon icon="mdi:flag-checkered"></ha-icon>
                          <span>
                            Finish up this category
                            <small>
                              Clear done chores in the chosen category; chores
                              still to do count as missed
                            </small>
                          </span>
                        </button>
                      `
                    : nothing}
                </div>
              `
            : nothing}
        </div>
      </div>

      <div class="filter-bar">
        <ha-icon icon="mdi:filter-variant"></ha-icon>
        ${this._renderBulkUserPicker(assignees)}
        ${this._renderCategoryFilterPicker(categories)}
        ${this._renderChoreSortPicker()}
      </div>

      ${this._renderPointsSummary(filtered)}
      ${this._renderDurationSummary(filtered)}

      ${sorted.length === 0
        ? html`<p class="empty">
            ${chores.length === 0
              ? "No chores yet. Create one to get started."
              : "No chores match the current filters."}
            ${chores.length === 0
              ? html`<br /><button class="primary" @click=${this._openCreateChore}>
                  <ha-icon icon="mdi:plus"></ha-icon> Add your first chore
                </button>`
              : nothing}
          </p>`
        : html`<div class="card-grid">
            ${sorted.map((chore) => this._renderChoreCard(chore, categories))}
          </div>`}
    `;
  }

  private _renderChoreSortPicker() {
    const options: Array<{ value: ChoreSortKey; label: string }> = [
      { value: "name", label: "Sort by name" },
      { value: "points", label: "Sort by points (most first)" },
      { value: "frequency", label: "Sort by how often" },
      { value: "category", label: "Sort by category" },
    ];
    return html`
      <select
        class="user-picker"
        title="Sort chores"
        .value=${this._choreSort}
        @change=${(e: Event) =>
          (this._choreSort = (e.target as HTMLSelectElement).value as ChoreSortKey)}
      >
        ${options.map((o) => html`<option value=${o.value}>${o.label}</option>`)}
      </select>
    `;
  }

  private _sortChores(
    chores: ChoreDefinition[],
    categories: CategoryDefinition[]
  ): ChoreDefinition[] {
    const sorted = [...chores];
    const categoryName = (slug: string | null) =>
      slug ? (categories.find((c) => c.slug === slug)?.name ?? slug) : "";

    switch (this._choreSort) {
      case "points":
        sorted.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
        break;
      case "frequency":
        sorted.sort(
          (a, b) => a.frequency.localeCompare(b.frequency) || a.name.localeCompare(b.name)
        );
        break;
      case "category":
        sorted.sort(
          (a, b) =>
            categoryName(a.category).localeCompare(categoryName(b.category)) ||
            a.name.localeCompare(b.name)
        );
        break;
      case "name":
      default:
        sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }

  /**
   * A "points possible" line summing each displayed assignee's points
   * across the currently-filtered chores - "if you did everything shown
   * here, how many points could you earn". Respects the same per-assignee
   * filter the chore cards themselves apply (see _renderChoreCard).
   */
  private _renderPointsSummary(chores: ChoreDefinition[]) {
    const totals = new Map<string, number>();
    for (const chore of chores) {
      for (const a of chore.assignees) {
        if (this._bulkUser && a.assignee !== this._bulkUser) continue;
        totals.set(a.assignee, (totals.get(a.assignee) ?? 0) + a.points);
      }
    }
    if (totals.size === 0) return nothing;

    const entries = [...totals.entries()].sort((a, b) => a[0].localeCompare(b[0]));

    return html`
      <div class="points-summary">
        <ha-icon icon="mdi:star-outline"></ha-icon>
        <span>Points possible:</span>
        ${entries.map(
          ([assignee, total], i) => html`
            ${i > 0 ? html`<span class="points-summary-sep">·</span>` : nothing}
            <span
              ><strong>${this._displayName(assignee)}</strong> ${total}</span
            >
          `
        )}
      </div>
    `;
  }

  /**
   * A "time estimated" line, the duration counterpart to the points
   * summary: each displayed assignee's total suggested_duration across the
   * currently-filtered chores. Chores without a suggested duration count as
   * 0, and the line is hidden entirely when nothing shown has one.
   */
  private _renderDurationSummary(chores: ChoreDefinition[]) {
    const totals = new Map<string, number>();
    for (const chore of chores) {
      if (!chore.suggestedDuration) continue;
      for (const a of chore.assignees) {
        if (this._bulkUser && a.assignee !== this._bulkUser) continue;
        totals.set(
          a.assignee,
          (totals.get(a.assignee) ?? 0) + chore.suggestedDuration
        );
      }
    }
    if (totals.size === 0) return nothing;

    const entries = [...totals.entries()].sort((a, b) => a[0].localeCompare(b[0]));

    return html`
      <div class="points-summary duration-summary">
        <ha-icon icon="mdi:timer-outline"></ha-icon>
        <span>Time estimated:</span>
        ${entries.map(
          ([assignee, total], i) => html`
            ${i > 0 ? html`<span class="points-summary-sep">·</span>` : nothing}
            <span
              ><strong>${this._displayName(assignee)}</strong> ${formatDuration(
                total
              )}</span
            >
          `
        )}
      </div>
    `;
  }

  private _renderCategoryFilterPicker(categories: CategoryDefinition[]) {
    return html`
      <select
        class="user-picker"
        title="Filter chores by category"
        .value=${this._categoryFilter}
        @change=${(e: Event) =>
          (this._categoryFilter = (e.target as HTMLSelectElement).value)}
      >
        <option value="">All categories</option>
        <option value=${UNCATEGORIZED_FILTER}>Uncategorized</option>
        ${categories.map(
          (c) => html`<option value=${c.slug}>${c.name}</option>`
        )}
      </select>
    `;
  }

  private _renderBulkUserPicker(assignees: string[]) {
    return html`
      <select
        class="user-picker"
        title="Filter the chores shown below, and limit Reset completed / Start new day, to one assignee"
        .value=${this._bulkUser}
        @change=${(e: Event) =>
          (this._bulkUser = (e.target as HTMLSelectElement).value)}
      >
        <option value="">Everyone</option>
        ${assignees.map(
          (a) => html`<option value=${a}>${this._displayName(a)}</option>`
        )}
      </select>
    `;
  }

  private _renderChoreCard(chore: ChoreDefinition, categories: CategoryDefinition[]) {
    const hasOverrides = chore.assignees.some((a) => a.points !== chore.points);
    const pointsLabel = `${chore.points} pt${chore.points === 1 ? "" : "s"}${hasOverrides ? " (default)" : ""}`;
    const categoryName = chore.category
      ? (categories.find((c) => c.slug === chore.category)?.name ?? chore.category)
      : null;
    return html`
      <div class="card">
        <div class="card-header">
          <ha-icon .icon=${chore.icon || DEFAULT_CHORE_ICON}></ha-icon>
          <div class="card-title">
            <div class="name">${chore.name}</div>
          </div>
          <div class="card-actions">
            <button
              class="icon-button"
              title="Edit"
              @click=${() => this._openEditChore(chore)}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </button>
            <button
              class="icon-button danger"
              title="Delete"
              @click=${() => this._deleteChore(chore)}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </button>
          </div>
        </div>
        <div class="card-details">
            <div class="meta-chips">
              <span class="meta-chip" title="How often">
                <ha-icon icon="mdi:repeat"></ha-icon>${chore.frequency}
              </span>
              <span class="meta-chip" title="Points">
                <ha-icon icon="mdi:star-outline"></ha-icon>${pointsLabel}
              </span>
              ${categoryName
                ? html`<span class="meta-chip" title="Category">
                    <ha-icon icon="mdi:shape-outline"></ha-icon>${categoryName}
                  </span>`
                : nothing}
              ${chore.suggestedDuration
                ? html`<span class="meta-chip" title="Typical time">
                    <ha-icon icon="mdi:clock-outline"></ha-icon>~${formatDuration(
                      chore.suggestedDuration
                    )}
                  </span>`
                : nothing}
            </div>
            ${chore.description
              ? html`<div class="description">${chore.description}</div>`
              : nothing}
        </div>
        <div class="assignee-list">
          ${chore.assignees
            .filter((a) => !this._bulkUser || a.assignee === this._bulkUser)
            .map((a) => this._renderChoreAssigneeRow(chore, a))}
        </div>
      </div>
    `;
  }

  /**
   * One person's row on a chore card: their status, one obvious next-step
   * button for the current state, and a "more" menu for everything else.
   */
  private _renderChoreAssigneeRow(chore: ChoreDefinition, a: ChoreAssigneeStatus) {
    const menuKey = `${chore.slug}:${a.assignee}`;
    const who = a.assignee;
    const request = () => this._markChore(chore.slug, who, "mark_pending");
    const complete = () => this._markChore(chore.slug, who, "mark_complete");
    const clear = () => this._markChore(chore.slug, who, "mark_not_requested");

    // The single most likely next step for this state.
    const primary: { label: string; icon: string; run: () => unknown; title?: string } =
      a.state === "Not Requested"
        ? { label: "Request", icon: "mdi:plus-circle-outline", run: request }
        : a.state === "Complete"
          ? {
              label: "Clear now",
              icon: "mdi:flag-checkered",
              run: () => this._finalizeOne(chore.slug, who),
              title: "Finish up and reset it now, instead of waiting for auto-clear",
            }
          : { label: "Mark done", icon: "mdi:check-circle-outline", run: complete };

    return html`
      <div class="assignee-row ${a.state === "Active" ? "active-row" : ""}">
        <span class="assignee-name">${this._displayName(a.assignee)}</span>
        ${a.points !== chore.points
          ? html`<span class="points-override-badge" title="Custom points for this person"
              >${a.points}pt</span
            >`
          : nothing}
        <span class="state-chip ${this._choreStateClass(a.state)}"
          >${CHORE_STATE_LABELS[a.state] ?? a.state}</span
        >
        ${a.state === "Active" ? this._renderActivityClock(a) : nothing}
        <div class="row-actions">
          <button
            class="action-chip primary-action"
            title=${primary.title ?? primary.label}
            @click=${primary.run}
          >
            <ha-icon icon=${primary.icon}></ha-icon>
            <span>${primary.label}</span>
          </button>
          <div class="menu-wrap">
            <button
              class="icon-button"
              title="More actions"
              aria-haspopup="menu"
              @click=${() => this._toggleMenu(menuKey)}
            >
              <ha-icon icon="mdi:dots-vertical"></ha-icon>
            </button>
            ${this._openMenu === menuKey
              ? html`
                  <div class="menu menu-right" role="menu">
                    <button
                      class="menu-item"
                      @click=${() => {
                        this._closeMenu();
                        this._openStartDialog(chore, a.assignee);
                      }}
                    >
                      <ha-icon icon="mdi:timer-play-outline"></ha-icon>
                      <span>${a.state === "Active" ? "Restart timer" : "Start with a timer"}</span>
                    </button>
                    ${a.state !== "Pending" && primary.label !== "Request"
                      ? html`<button class="menu-item" @click=${() => (this._closeMenu(), request())}>
                          <ha-icon icon="mdi:plus-circle-outline"></ha-icon>
                          <span>Request it</span>
                        </button>`
                      : nothing}
                    ${a.state !== "Complete" && primary.label !== "Mark done"
                      ? html`<button class="menu-item" @click=${() => (this._closeMenu(), complete())}>
                          <ha-icon icon="mdi:check-circle-outline"></ha-icon>
                          <span>Mark done</span>
                        </button>`
                      : nothing}
                    ${a.state !== "Not Requested"
                      ? html`<button class="menu-item" @click=${() => (this._closeMenu(), clear())}>
                          <ha-icon icon="mdi:close-circle-outline"></ha-icon>
                          <span>
                            Not needed today
                            <small>Take it off their list</small>
                          </span>
                        </button>`
                      : nothing}
                  </div>
                `
              : nothing}
          </div>
        </div>
      </div>
    `;
  }

  private _renderActivityClock(a: ChoreAssigneeStatus) {
    const clock = describeActivityClock(a.activeSince, a.timerEndsAt, this._now);
    if (!clock) return nothing;
    return html`<span
      class="activity-clock ${clock.overdue ? "overdue" : ""}"
      title=${a.activeSince
        ? `Started ${new Date(a.activeSince).toLocaleTimeString()}`
        : ""}
      ><ha-icon icon=${clock.overdue ? "mdi:timer-alert-outline" : "mdi:timer-outline"}></ha-icon
      >${clock.label}</span
    >`;
  }

  private _choreStateClass(state: string): string {
    if (state === "Active") return "state-active";
    if (state === "Complete") return "state-good";
    if (state === "Pending") return "state-warn";
    return "state-neutral";
  }

  // --- Privileges tab --------------------------------------------------

  private _renderPrivilegesTab(
    privileges: PrivilegeDefinition[],
    chores: ChoreDefinition[],
    assignees: string[]
  ) {
    return html`
      <div class="actions-row">
        <button class="primary" @click=${this._openCreatePrivilege}>
          <ha-icon icon="mdi:plus"></ha-icon> New privilege
        </button>
        <span class="hint">
          Privileges are rewards, like screen time, that people earn by doing
          their chores.
        </span>
      </div>

      ${privileges.length === 0
        ? html`<p class="empty">
            No privileges yet. Create one to get started.<br />
            <button class="primary" @click=${this._openCreatePrivilege}>
              <ha-icon icon="mdi:plus"></ha-icon> Add your first privilege
            </button>
          </p>`
        : html`<div class="card-grid">
            ${privileges.map((p) => this._renderPrivilegeCard(p, chores, assignees))}
          </div>`}
    `;
  }

  private _renderPrivilegeCard(
    privilege: PrivilegeDefinition,
    chores: ChoreDefinition[],
    assignees: string[]
  ) {
    void assignees; // reserved for future per-card assignee suggestions
    const linked = privilege.linkedChores.map((slug) => ({
      slug,
      name: chores.find((c) => c.slug === slug)?.name ?? slug,
    }));
    return html`
      <div class="card">
        <div class="card-header">
          <ha-icon .icon=${privilege.icon || DEFAULT_PRIVILEGE_ICON}></ha-icon>
          <div class="card-title">
            <div class="name">${privilege.name}</div>
          </div>
          <div class="card-actions">
            <button
              class="icon-button"
              title="Edit"
              @click=${() => this._openEditPrivilege(privilege)}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </button>
            <button
              class="icon-button danger"
              title="Delete"
              @click=${() => this._deletePrivilege(privilege)}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </button>
          </div>
        </div>
        <div class="card-details">
            <div class="description">
              ${privilege.behavior === "manual"
                ? "You turn this on and off yourself."
                : linked.length
                  ? "Earned by finishing:"
                  : "Earned by finishing every chore that's been requested."}
            </div>
            ${privilege.behavior === "automatic" && linked.length
              ? html`<div class="meta-chips">
                  ${linked.map(
                    (c) => html`<span class="meta-chip">${c.name}</span>`
                  )}
                </div>`
              : nothing}
        </div>
        <div class="assignee-list">
          ${privilege.assignees.map((a) =>
            this._renderPrivilegeRow(privilege, a, chores)
          )}
        </div>
      </div>
    `;
  }

  private _renderPrivilegeRow(
    privilege: PrivilegeDefinition,
    a: PrivilegeAssigneeStatus,
    chores: ChoreDefinition[]
  ) {
    const isTemp = a.state === "Temporarily Disabled";
    const reasonKey = this._disableReasonKey(privilege.slug, a.assignee);
    const manual = privilege.behavior === "manual";
    const progress =
      a.state === "Disabled" && !manual
        ? privilegeProgress(privilege, a.assignee, chores)
        : null;

    const blockNote = isTemp
      ? [a.disableUntil ? formatUntil(a.disableUntil) : "", a.disableReason]
          .filter(Boolean)
          .join(": ")
      : "";
    const pill = isTemp
      ? html`<ha-icon icon="mdi:cancel"></ha-icon>Blocked`
      : a.state === "Enabled"
        ? html`<ha-icon icon="mdi:check-circle-outline"></ha-icon>Allowed`
        : manual
          ? html`<ha-icon icon="mdi:toggle-switch-off-outline"></ha-icon>Turned off`
          : html`<ha-icon icon="mdi:progress-clock"></ha-icon>Not earned yet`;

    return html`
      <div class="assignee-row privilege-row">
        <div class="assignee-main">
          <span class="assignee-name">${this._displayName(a.assignee)}</span>
          <span class="state-chip with-icon ${this._privilegeStateClass(a.state)}"
            >${pill}</span
          >
          ${blockNote
            ? html`<span
                class="progress-text until-date ${this._untilFlash[reasonKey] ? "until-flash" : ""}"
                >${blockNote}</span
              >`
            : nothing}
          ${progress
            ? html`<span class="progress-text"
                >${progress.done} of ${progress.total} chore${progress.total === 1
                  ? ""
                  : "s"} done</span
              >`
            : nothing}
          <div class="row-actions">
            ${manual && !isTemp
              ? html`<button
                  class="action-chip"
                  @click=${() => this._setManualPrivilege(privilege, a.assignee, a.state !== "Enabled")}
                >
                  <ha-icon
                    icon=${a.state === "Enabled"
                      ? "mdi:toggle-switch-off-outline"
                      : "mdi:toggle-switch"}
                  ></ha-icon>
                  <span>${a.state === "Enabled" ? "Turn off" : "Turn on"}</span>
                </button>`
              : nothing}
            ${isTemp
              ? html`<button
                  class="action-chip primary-action"
                  title="Change the end time or reason, or unblock"
                  @click=${() => this._openBlockModal(privilege, a.assignee)}
                >
                  <ha-icon icon="mdi:pencil-outline"></ha-icon>
                  <span>Edit block</span>
                </button>`
              : html`<button
                  class="action-chip"
                  title="Block this privilege for a while"
                  @click=${() => this._openBlockModal(privilege, a.assignee)}
                >
                  <ha-icon icon="mdi:cancel"></ha-icon>
                  <span>Block…</span>
                </button>`}
          </div>
        </div>
      </div>
    `;
  }

  private async _setManualPrivilege(
    privilege: PrivilegeDefinition,
    user: string,
    enable: boolean
  ) {
    const ok = await this._call(
      SERVICE_DOMAIN,
      enable ? "enable_privilege" : "disable_privilege",
      { user, privilege_slug: privilege.slug }
    );
    if (ok) this._notify(enable ? "Turned on ✓" : "Turned off ✓");
  }

  private _openBlockModal(privilege: PrivilegeDefinition, assignee: string) {
    this._error = null;
    this._closeBlockModal();
    const modal = document.createElement(
      "simple-chores-privilege-block-dialog"
    ) as SimpleChoresPrivilegeBlockDialog;
    modal.assignee = assignee;
    modal.slug = privilege.slug;
    modal.hass = this.hass;
    modal.addEventListener("closed", () => this._closeBlockModal());
    document.body.appendChild(modal);
    this._blockModal = modal;
  }

  private _closeBlockModal() {
    this._blockModal?.remove();
    this._blockModal = undefined;
  }

  private _privilegeStateClass(state: string): string {
    if (state === "Enabled") return "state-good";
    // Temporarily Disabled (an admin actively blocked it) is the more
    // severe state, so it gets red; plain Disabled (requirements not met
    // yet, or a manual privilege simply switched off) gets orange/yellow.
    if (state === "Temporarily Disabled") return "state-bad";
    return "state-warn";
  }

  // --- Categories tab --------------------------------------------------

  private _renderCategoriesTab(categories: CategoryDefinition[], assignees: string[]) {
    return html`
      <div class="actions-row">
        <button class="primary" @click=${this._openCreateCategory}>
          <ha-icon icon="mdi:plus"></ha-icon> New category
        </button>
        <div class="spacer"></div>
        ${this._renderBulkUserPicker(assignees)}
      </div>

      ${categories.length === 0
        ? html`<p class="empty">
            No categories yet. Categories group chores (like Kitchen or
            Bedroom) so you can filter and manage them together.<br />
            <button class="primary" @click=${this._openCreateCategory}>
              <ha-icon icon="mdi:plus"></ha-icon> Add your first category
            </button>
          </p>`
        : html`<div class="card-grid">
            ${categories.map((category) => this._renderCategoryCard(category))}
          </div>`}
    `;
  }

  private _renderCategoryCard(category: CategoryDefinition) {
    const choreLabel = `${category.choreCount} chore${category.choreCount === 1 ? "" : "s"}`;
    return html`
      <div class="card">
        <div class="card-header">
          <ha-icon .icon=${category.icon || DEFAULT_CATEGORY_ICON}></ha-icon>
          <div class="card-title">
            <div class="name">${category.name}</div>
            <div class="meta">${choreLabel}</div>
          </div>
          <div class="card-actions">
            <button
              class="icon-button"
              title="Edit"
              @click=${() => this._openEditCategory(category)}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </button>
            <button
              class="icon-button danger"
              title="Delete"
              @click=${() => this._deleteCategory(category)}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </button>
          </div>
        </div>
        <div class="row-actions category-actions">
          <button
            class="action-chip"
            title="Request every chore in this category"
            @click=${() => this._categoryAction(category.slug, "mark_pending_by_category")}
          >
            <ha-icon icon="mdi:plus-circle-outline"></ha-icon>
            <span>Request</span>
          </button>
          <button
            class="action-chip"
            title="Mark every chore in this category as done"
            @click=${() => this._categoryAction(category.slug, "mark_complete_by_category")}
          >
            <ha-icon icon="mdi:check-circle-outline"></ha-icon>
            <span>Mark done</span>
          </button>
          <button
            class="action-chip"
            title="Take every chore in this category off the list"
            @click=${() =>
              this._categoryAction(category.slug, "mark_not_requested_by_category")}
          >
            <ha-icon icon="mdi:close-circle-outline"></ha-icon>
            <span>Not needed</span>
          </button>
          <button
            class="action-chip"
            title="Clear done chores in this category; chores still to do count as missed"
            @click=${() => this._categoryAction(category.slug, "finalize_by_category")}
          >
            <ha-icon icon="mdi:flag-checkered"></ha-icon>
            <span>Finalize</span>
          </button>
        </div>
      </div>
    `;
  }

  // --- Settings tab ------------------------------------------------------

  private _renderSettingsTab(settings: SettingsDefinition, assignees: string[]) {
    // Lazily seed the editable draft from the live sensor the first time
    // this tab is rendered (or after a save clears it back to null), so
    // in-progress edits aren't clobbered by unrelated hass state updates.
    if (!this._settingsDraft) {
      this._settingsDraft = {
        autoFinalizeEnabled: settings.autoFinalizeEnabled,
        autoFinalizeDelayMinutes: settings.autoFinalizeDelayMinutes,
        newDayTime: settings.newDayTime,
        newWeekDay: settings.newWeekDay,
        newWeekTime: settings.newWeekTime,
      };
    }
    const draft = this._settingsDraft;
    const dirty =
      draft.autoFinalizeEnabled !== settings.autoFinalizeEnabled ||
      draft.autoFinalizeDelayMinutes !== settings.autoFinalizeDelayMinutes ||
      draft.newDayTime !== settings.newDayTime ||
      draft.newWeekDay !== settings.newWeekDay ||
      draft.newWeekTime !== settings.newWeekTime;

    return html`
      <div class="settings-section">
        <h3>Tidy up finished chores</h3>
        <p class="hint">
          Once a chore is marked done, clear it from the list after a short
          wait. Points are already awarded, so this never changes them.
        </p>

        <label class="checkbox-item settings-toggle">
          <input
            type="checkbox"
            .checked=${draft.autoFinalizeEnabled}
            @change=${(e: Event) => {
              draft.autoFinalizeEnabled = (e.target as HTMLInputElement).checked;
              this.requestUpdate();
            }}
          />
          Clear finished chores automatically
        </label>

        <label>
          Wait this many minutes first
          <input
            type="number"
            min="1"
            ?disabled=${!draft.autoFinalizeEnabled}
            .value=${String(draft.autoFinalizeDelayMinutes)}
            @input=${(e: Event) => {
              draft.autoFinalizeDelayMinutes =
                Number((e.target as HTMLInputElement).value) || 1;
              this.requestUpdate();
            }}
          />
        </label>
      </div>

      <div class="settings-section">
        <h3>When does a new day start?</h3>
        <p class="hint">
          Daily chores come back at this time. Weekly chores come back at
          the start of the chosen day.
        </p>

        <label>
          New day starts at
          <input
            type="time"
            step="1"
            .value=${draft.newDayTime}
            @input=${(e: Event) => {
              draft.newDayTime = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}
          />
        </label>

        <label>
          Week starts on
          <select
            .value=${draft.newWeekDay}
            @change=${(e: Event) => {
              draft.newWeekDay = (e.target as HTMLSelectElement).value as Weekday;
              this.requestUpdate();
            }}
          >
            ${WEEKDAYS.map(
              (day) => html`<option value=${day} ?selected=${day === draft.newWeekDay}>
                ${day[0].toUpperCase()}${day.slice(1)}
              </option>`
            )}
          </select>
        </label>

        <label>
          Week starts at
          <input
            type="time"
            step="1"
            .value=${draft.newWeekTime}
            @input=${(e: Event) => {
              draft.newWeekTime = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}
          />
        </label>

      </div>

      ${dirty
        ? html`<div class="save-bar" role="status">
            <span>You have unsaved changes</span>
            <button @click=${() => (this._settingsDraft = null)}>Discard</button>
            <button
              class="primary"
              ?disabled=${this._busy}
              @click=${() => this._saveSettings()}
            >
              Save changes
            </button>
          </div>`
        : nothing}

      <div class="danger-zone">
        <h3>Danger zone: these can't be undone</h3>
        <div class="danger-zone-row">
          <div class="danger-zone-text">
            <div class="danger-zone-title">Reset points</div>
            <p class="hint">
              Clears daily point stats (earned/missed) for one or every
              assignee. Optionally wipes their lifetime point total too.
              This cannot be undone.
            </p>
          </div>
          <button class="danger" @click=${() => this._openResetPointsDialog(assignees)}>
            Reset points&hellip;
          </button>
        </div>
        <div class="danger-zone-row">
          <div class="danger-zone-text">
            <div class="danger-zone-title">Clear chore history</div>
            <p class="hint">
              Permanently deletes every entry in the History tab's chore
              audit log. Point totals are not affected. This cannot be
              undone.
            </p>
          </div>
          <button class="danger" @click=${() => this._clearHistory()}>
            Clear history&hellip;
          </button>
        </div>
      </div>
    `;
  }

  private async _saveSettings() {
    const draft = this._settingsDraft;
    if (!draft) return;

    const ok = await this._call(SERVICE_DOMAIN, "update_settings", {
      auto_finalize_enabled: draft.autoFinalizeEnabled,
      auto_finalize_delay_minutes: draft.autoFinalizeDelayMinutes,
      new_day_time: draft.newDayTime,
      new_week_day: draft.newWeekDay,
      new_week_time: draft.newWeekTime,
    });

    if (ok) {
      this._settingsDraft = null;
      this._notify("Settings saved ✓");
    }
  }

  private _openResetPointsDialog = (assignees: string[]) => {
    this._error = null;
    this._resetPointsDialog = {
      user: assignees.length === 1 ? assignees[0] : "",
      resetTotal: false,
    };
  };

  private _renderResetPointsDialog(assignees: string[]) {
    const draft = this._resetPointsDialog;
    if (!draft) return nothing;

    return html`
      <div class="overlay" @click=${this._onResetPointsOverlayClick}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Reset points</h2>
            <button
              class="icon-button"
              @click=${() => (this._resetPointsDialog = null)}
            >
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <p class="hint danger-text">
              This clears daily point stats and cannot be undone.
            </p>
            <label>
              Assignee
              <select
                .value=${draft.user}
                @change=${(e: Event) => {
                  draft.user = (e.target as HTMLSelectElement).value;
                  this.requestUpdate();
                }}
              >
                <option value="">All users</option>
                ${assignees.map(
                  (a) => html`<option value=${a}>${this._displayName(a)}</option>`
                )}
              </select>
            </label>
            <label class="checkbox-item">
              <input
                type="checkbox"
                .checked=${draft.resetTotal}
                @change=${(e: Event) => {
                  draft.resetTotal = (e.target as HTMLInputElement).checked;
                  this.requestUpdate();
                }}
              />
              Also reset lifetime total points
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${() => (this._resetPointsDialog = null)}>Cancel</button>
            <button
              class="danger"
              ?disabled=${this._busy}
              @click=${() => this._confirmResetPoints()}
            >
              Reset points
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private _onResetPointsOverlayClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) this._resetPointsDialog = null;
  };

  private async _confirmResetPoints() {
    const draft = this._resetPointsDialog;
    if (!draft) return;

    const ok = await this._call(SERVICE_DOMAIN, "reset_points", {
      ...(draft.user ? { user: draft.user } : {}),
      reset_total: draft.resetTotal,
    });

    if (ok) this._resetPointsDialog = null;
  }

  // --- Users tab -----------------------------------------------------

  private _renderUsersTab(
    assignees: string[],
    summaries: SummaryDefinition[],
    pointGoals: PointGoalDefinition[]
  ) {
    const byAssignee = new Map(summaries.map((s) => [s.assignee, s]));
    const goalByAssignee = new Map(pointGoals.map((g) => [g.assignee, g]));

    return html`
      ${assignees.length === 0
        ? html`<p class="empty">
            No assignees yet. Add one to a chore or privilege to get started.
          </p>`
        : html`<div class="card-grid">
            ${assignees.map((a) =>
              this._renderUserCard(a, byAssignee.get(a), goalByAssignee.get(a))
            )}
          </div>`}
    `;
  }

  private _renderUserCard(
    assignee: string,
    summary: SummaryDefinition | undefined,
    pointGoal: PointGoalDefinition | undefined
  ) {
    const totalPoints = summary?.totalPoints ?? 0;
    const pointsEarned = summary?.pointsEarned ?? 0;
    const pointsMissed = summary?.pointsMissed ?? 0;
    const pointsPossible = summary?.pointsPossible ?? 0;

    return html`
      <div class="card">
        <div class="user-card-header">
          <div class="user-identity">
            <ha-icon icon="mdi:account-outline"></ha-icon>
            <span class="name">${this._displayName(assignee)}</span>
          </div>
          <div class="user-totals">
            <button
              class="user-points-total"
              title="Lifetime total points - click to adjust"
              @click=${() => this._openAdjustDialog(assignee)}
            >
              <span class="user-points-label">points</span>
              <span class="user-points-value">${totalPoints}</span>
            </button>
            ${pointGoal
              ? html`<button
                  class="user-goal"
                  title="Edit point goal"
                  @click=${() => this._openGoalDialog(assignee, pointGoal)}
                >
                  <span class="user-points-label">goal</span>
                  <span class="user-goal-value">${pointGoal.value}</span>
                </button>`
              : nothing}
          </div>
        </div>
        <div class="points-stats">
          <div class="points-stat">
            <span class="points-stat-value">${pointsEarned}</span>
            <span class="points-stat-label">earned today</span>
          </div>
          <div class="points-stat">
            <span class="points-stat-value">${pointsMissed}</span>
            <span class="points-stat-label">missed</span>
          </div>
          <div class="points-stat">
            <span class="points-stat-value">${pointsPossible}</span>
            <span class="points-stat-label">possible today</span>
          </div>
        </div>
      </div>
    `;
  }

  private _openGoalDialog(assignee: string, pointGoal: PointGoalDefinition) {
    this._error = null;
    this._goalDialog = {
      entityId: pointGoal.entityId,
      assignee,
      value: String(pointGoal.value),
    };
  }

  private _renderGoalDialog() {
    const draft = this._goalDialog;
    if (!draft) return nothing;
    const close = () => (this._goalDialog = null);

    return html`
      <div
        class="overlay"
        @click=${(e: MouseEvent) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Point goal for ${this._displayName(draft.assignee)}</h2>
            <button class="icon-button" @click=${close}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <label>
              Point goal
              <input
                type="number"
                min="0"
                class="goal-input"
                .value=${draft.value}
                @input=${(e: Event) => {
                  draft.value = (e.target as HTMLInputElement).value;
                  this.requestUpdate();
                }}
                @keydown=${(e: KeyboardEvent) => {
                  if (e.key === "Enter") this._saveGoal();
                }}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${close}>Cancel</button>
            <button
              class="primary"
              ?disabled=${this._busy || !draft.value.trim()}
              @click=${() => this._saveGoal()}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /** Save the edited point goal via the standard `number.set_value` service. */
  private async _saveGoal() {
    const draft = this._goalDialog;
    if (!draft || !draft.value.trim()) return;

    const value = Math.max(0, Math.round(Number(draft.value) || 0));
    const ok = await this._call("number", "set_value", {
      entity_id: draft.entityId,
      value,
    });
    if (ok) this._goalDialog = null;
  }

  private _openAdjustDialog(assignee: string) {
    this._error = null;
    this._adjustDialog = { assignee, adjustment: "", reason: "" };
  }

  private _renderAdjustDialog() {
    const draft = this._adjustDialog;
    if (!draft) return nothing;
    const close = () => (this._adjustDialog = null);
    const onEnter = (e: KeyboardEvent) => {
      if (e.key === "Enter") this._applyPointsAdjustment();
    };

    return html`
      <div
        class="overlay"
        @click=${(e: MouseEvent) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Adjust points for ${this._displayName(draft.assignee)}</h2>
            <button class="icon-button" @click=${close}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <label>
              Points to add (negative to subtract)
              <input
                type="number"
                class="adjust-input"
                placeholder="±points"
                .value=${draft.adjustment}
                @input=${(e: Event) => {
                  draft.adjustment = (e.target as HTMLInputElement).value;
                  this.requestUpdate();
                }}
                @keydown=${onEnter}
              />
            </label>
            <label>
              Reason (optional)
              <input
                type="text"
                class="adjust-reason-input"
                .value=${draft.reason}
                @input=${(e: Event) => {
                  draft.reason = (e.target as HTMLInputElement).value;
                }}
                @keydown=${onEnter}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${close}>Cancel</button>
            <button
              class="primary"
              ?disabled=${this._busy || !Number(draft.adjustment)}
              @click=${() => this._applyPointsAdjustment()}
            >
              Apply adjustment
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private async _applyPointsAdjustment() {
    const draft = this._adjustDialog;
    const adjustment = Number(draft?.adjustment);
    if (!draft || !adjustment) return;

    const reason = draft.reason.trim();
    const ok = await this._call(SERVICE_DOMAIN, "adjust_points", {
      user: draft.assignee,
      adjustment,
      ...(reason ? { reason } : {}),
    });
    if (ok) this._adjustDialog = null;
  }

  // --- History tab -----------------------------------------------------

  private _openHistoryTab = () => {
    this._tab = "history";
    if (this._historyEntries === null) void this._loadHistory();
  };

  /**
   * Fetch the chore audit log via the get_history service's response data.
   * There's no entity backing this (unlike chores/privileges/categories) -
   * a growing list of history entries doesn't fit in entity attributes - so
   * this calls the service directly over the websocket connection and asks
   * for its response, the same way `_loadUserDisplayNames` uses `callWS`
   * for a websocket command with no `hass.callService` equivalent.
   */
  private async _loadHistory(): Promise<void> {
    this._historyLoading = true;
    try {
      const result = await this.hass.callWS<{
        response?: { entries?: unknown[] };
      }>({
        type: "call_service",
        domain: SERVICE_DOMAIN,
        service: "get_history",
        service_data: {},
        return_response: true,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this._historyEntries = parseHistoryEntries(result?.response?.entries as any[]);
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
    } finally {
      this._historyLoading = false;
    }
  }

  private async _clearHistory() {
    if (
      !confirm("Permanently delete every chore history entry? This cannot be undone.")
    ) {
      return;
    }
    const ok = await this._call(SERVICE_DOMAIN, "reset_history", {});
    if (ok) this._historyEntries = [];
  }

  private _renderHistoryTab(
    chores: ChoreDefinition[],
    categories: CategoryDefinition[],
    assignees: string[]
  ) {
    const entries = this._historyEntries ?? [];
    const filtered = entries.filter((entry) => {
      if (this._historyUserFilter && entry.assignee !== this._historyUserFilter) {
        return false;
      }
      if (this._historyCategoryFilter) {
        if (this._historyCategoryFilter === UNCATEGORIZED_FILTER) {
          if (entry.category) return false;
        } else if (entry.category !== this._historyCategoryFilter) {
          return false;
        }
      }
      if (this._historyChoreFilter && entry.choreSlug !== this._historyChoreFilter) {
        return false;
      }
      if (
        this._historyActionFilter.length > 0 &&
        !this._historyActionFilter.includes(entry.action)
      ) {
        return false;
      }
      return true;
    });

    // Newest first - this is an audit log, so the most recent activity is
    // what an admin checking in on it wants to see first.
    const sorted = [...filtered].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const choreOptions = [...chores].sort((a, b) => a.name.localeCompare(b.name));

    return html`
      <div class="actions-row">
        <select
          class="user-picker"
          title="Filter history by assignee"
          .value=${this._historyUserFilter}
          @change=${(e: Event) =>
            (this._historyUserFilter = (e.target as HTMLSelectElement).value)}
        >
          <option value="">All assignees</option>
          ${assignees.map(
            (a) => html`<option value=${a}>${this._displayName(a)}</option>`
          )}
        </select>
        <select
          class="user-picker"
          title="Filter history by category"
          .value=${this._historyCategoryFilter}
          @change=${(e: Event) =>
            (this._historyCategoryFilter = (e.target as HTMLSelectElement).value)}
        >
          <option value="">All categories</option>
          <option value=${UNCATEGORIZED_FILTER}>Uncategorized</option>
          ${categories.map((c) => html`<option value=${c.slug}>${c.name}</option>`)}
        </select>
        <select
          class="user-picker"
          title="Filter history by chore"
          .value=${this._historyChoreFilter}
          @change=${(e: Event) =>
            (this._historyChoreFilter = (e.target as HTMLSelectElement).value)}
        >
          <option value="">All chores</option>
          ${choreOptions.map((c) => html`<option value=${c.slug}>${c.name}</option>`)}
        </select>
        <div
          class="chip-toggle-group"
          role="group"
          aria-label="Filter history by event type"
        >
          ${HISTORY_ACTIONS.map((action) => {
            const selected = this._historyActionFilter.includes(action);
            return html`
              <button
                type="button"
                class="chip-toggle ${historyActionClass(action)} ${selected
                  ? "selected"
                  : ""}"
                aria-pressed=${selected}
                @click=${() => this._toggleHistoryActionFilter(action)}
              >
                ${historyActionLabel(action)}
              </button>
            `;
          })}
        </div>
        <div class="spacer"></div>
        <button ?disabled=${this._historyLoading} @click=${() => this._loadHistory()}>
          ${this._historyLoading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      ${this._historyEntries === null
        ? html`<p class="empty">Loading history&hellip;</p>`
        : sorted.length === 0
          ? html`<p class="empty">
              ${entries.length === 0
                ? "No chore history yet. Complete a chore to get started."
                : "No history entries match the current filters."}
            </p>`
          : html`
              <div class="history-list">
                <div class="history-row history-header">
                  <div class="history-cell history-time">Time</div>
                  <div class="history-cell history-chore">Chore</div>
                  <div class="history-cell history-assignee">Assignee</div>
                  <div class="history-cell history-action">Action</div>
                  <div class="history-cell history-earned">Earned</div>
                  <div class="history-cell history-missed">Missed</div>
                  <div class="history-cell history-undo">Undo</div>
                </div>
                ${sorted.map((entry) => this._renderHistoryRow(entry, categories))}
              </div>
            `}
    `;
  }

  private _renderHistoryRow(entry: HistoryEntry, categories: CategoryDefinition[]) {
    const categoryName = entry.category
      ? (categories.find((c) => c.slug === entry.category)?.name ?? entry.category)
      : null;
    const pointsClass =
      entry.pointsDelta > 0
        ? "points-positive"
        : entry.pointsDelta < 0
          ? "points-negative"
          : "";
    const pointsLabel = entry.pointsDelta > 0 ? `+${entry.pointsDelta}` : entry.pointsDelta;
    // Undoing a completion doesn't change the chore - only an admin can do
    // it, and only once (see undo_completion's `undone` guard).
    const canUndo =
      entry.action === "completed" && !entry.undone && Boolean(this.hass.user?.is_admin);

    return html`
      <div class="history-row ${entry.undone ? "history-row-undone" : ""}">
        <div class="history-cell history-time">
          ${this._formatHistoryTimestamp(entry.timestamp)}
        </div>
        <div class="history-cell history-chore">
          <div class="name">${entry.choreName}</div>
          ${categoryName ? html`<div class="meta">${categoryName}</div>` : nothing}
          ${entry.reason ? html`<div class="meta">"${entry.reason}"</div>` : nothing}
          ${entry.penalty
            ? html`<div class="meta points-negative">Penalty: -${entry.penalty}</div>`
            : nothing}
        </div>
        <div class="history-cell history-assignee">
          ${this._displayName(entry.assignee)}
        </div>
        <div class="history-cell history-action">
          <span class="state-chip ${historyActionClass(entry.action)}">
            ${historyActionLabel(entry.action)}
          </span>
        </div>
        <div class="history-cell history-earned" title="Points balance after this entry">
          ${entry.pointsTotal}
          ${entry.pointsDelta !== 0
            ? html`<div class="meta ${pointsClass}">${pointsLabel}</div>`
            : nothing}
        </div>
        <div
          class="history-cell history-missed"
          title="Cumulative missed points after this entry"
        >
          ${entry.missedTotal ?? "—"}
          ${entry.pointsMissed > 0
            ? html`<div class="meta points-negative">+${entry.pointsMissed}</div>`
            : nothing}
        </div>
        <div class="history-cell history-undo">
          ${canUndo
            ? html`
                <button
                  type="button"
                  class="action-chip history-undo-button"
                  title="Reverse this completion's points"
                  @click=${() => this._openUndoDialog(entry)}
                >
                  <ha-icon icon="mdi:undo"></ha-icon>
                  <span>Undo</span>
                </button>
              `
            : entry.undone
              ? html`<span class="meta">Undone</span>`
              : html`<span class="meta">—</span>`}
        </div>
      </div>
    `;
  }

  private _openStartDialog(chore: ChoreDefinition, assignee: string) {
    this._error = null;
    this._startDialog = {
      slug: chore.slug,
      choreName: chore.name,
      assignee,
      // Pre-fill the timer with the chore's suggested duration, if any.
      timerMinutes: chore.suggestedDuration ? String(chore.suggestedDuration) : "",
    };
  }

  private _renderStartDialog() {
    const draft = this._startDialog;
    if (!draft) return nothing;
    const close = () => (this._startDialog = null);

    return html`
      <div
        class="overlay"
        @click=${(e: MouseEvent) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Start chore</h2>
            <button class="icon-button" @click=${close}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <p class="hint">
              Marks "${draft.choreName}" active for ${this._displayName(draft.assignee)}.
              It stays outstanding until marked complete.
            </p>
            <label>
              Timer (minutes, optional)
              <input
                type="number"
                min="1"
                max="1440"
                placeholder="No timer"
                .value=${draft.timerMinutes}
                @input=${(e: Event) => {
                  draft.timerMinutes = (e.target as HTMLInputElement).value;
                  this.requestUpdate();
                }}
                @keydown=${(e: KeyboardEvent) => {
                  if (e.key === "Enter") this._confirmStart();
                }}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${close}>Cancel</button>
            <button class="primary" ?disabled=${this._busy} @click=${() => this._confirmStart()}>
              Start
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private async _confirmStart() {
    const draft = this._startDialog;
    if (!draft) return;

    const minutes = Math.floor(Number(draft.timerMinutes));
    const data: Record<string, unknown> = {
      chore_slug: draft.slug,
      user: draft.assignee,
    };
    if (draft.timerMinutes.trim() && minutes > 0) {
      data.timer_minutes = Math.min(minutes, 1440);
    }

    if (await this._call(SERVICE_DOMAIN, "mark_active", data)) {
      this._startDialog = null;
    }
  }

  private _openUndoDialog = (entry: HistoryEntry) => {
    this._error = null;
    this._undoDialog = {
      entryId: entry.id,
      choreName: entry.choreName,
      assignee: entry.assignee,
      awarded: entry.pointsDelta,
      reason: "",
      penalty: 0,
    };
  };

  private _renderUndoDialog() {
    const draft = this._undoDialog;
    if (!draft) return nothing;
    const total = draft.awarded + draft.penalty;

    return html`
      <div class="overlay" @click=${this._onUndoOverlayClick}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Undo completion</h2>
            <button class="icon-button" @click=${() => (this._undoDialog = null)}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <p class="hint danger-text">
              Reverses "${draft.choreName}" for ${this._displayName(draft.assignee)},
              clawing back the ${draft.awarded} point(s) it awarded${draft.penalty
                ? html` plus a ${draft.penalty}-point penalty (${total} total)`
                : nothing}. This cannot be undone.
            </p>
            <label>
              Reason
              <input
                type="text"
                placeholder="Why is this being undone?"
                .value=${draft.reason}
                @input=${(e: Event) => {
                  draft.reason = (e.target as HTMLInputElement).value;
                  this.requestUpdate();
                }}
              />
            </label>
            <label>
              Penalty (extra points to withhold)
              <input
                type="number"
                min="0"
                .value=${String(draft.penalty)}
                @input=${(e: Event) => {
                  draft.penalty = Math.max(
                    0,
                    Number((e.target as HTMLInputElement).value) || 0
                  );
                  this.requestUpdate();
                }}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${() => (this._undoDialog = null)}>Cancel</button>
            <button class="danger" ?disabled=${this._busy} @click=${() => this._confirmUndo()}>
              Undo completion
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private _onUndoOverlayClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) this._undoDialog = null;
  };

  private async _confirmUndo() {
    const draft = this._undoDialog;
    if (!draft) return;

    const ok = await this._call(SERVICE_DOMAIN, "undo_completion", {
      entry_id: draft.entryId,
      penalty: draft.penalty,
      ...(draft.reason.trim() ? { reason: draft.reason.trim() } : {}),
    });

    if (ok) {
      this._undoDialog = null;
      await this._loadHistory();
    }
  }

  private _toggleHistoryActionFilter(action: HistoryAction): void {
    this._historyActionFilter = this._historyActionFilter.includes(action)
      ? this._historyActionFilter.filter((a) => a !== action)
      : [...this._historyActionFilter, action];
  }

  private _formatHistoryTimestamp(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  // --- Dialog ------------------------------------------------------------

  private _renderDialog(
    chores: ChoreDefinition[],
    categories: CategoryDefinition[],
    assignees: string[]
  ) {
    if (!this._dialog) return nothing;
    const kind = this._dialog.kind;
    const verb = this._dialog.original ? "Edit" : "New";
    const noun =
      kind === "chore" ? "chore" : kind === "privilege" ? "privilege" : "category";

    return html`
      <div class="overlay" @click=${this._onOverlayClick}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>${verb} ${noun}</h2>
            <button class="icon-button" @click=${this._closeDialog}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            ${kind === "chore"
              ? this._renderChoreForm(categories, assignees)
              : kind === "privilege"
                ? this._renderPrivilegeForm(chores, assignees)
                : this._renderCategoryForm()}
          </div>
          <div class="dialog-footer">
            <button @click=${this._closeDialog}>Cancel</button>
            <button
              class="primary"
              ?disabled=${this._busy}
              @click=${() =>
                kind === "chore"
                  ? this._saveChoreDialog()
                  : kind === "privilege"
                    ? this._savePrivilegeDialog()
                    : this._saveCategoryDialog()}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private _onOverlayClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) this._closeDialog();
  };

  private _renderChoreForm(categories: CategoryDefinition[], assignees: string[]) {
    const draft = this._dialog!.draft as ChoreDraft;
    const editing = Boolean(this._dialog!.original);
    const previewSlug = sanitizeSlug(draft.slug || draft.name);
    const willRename =
      editing && previewSlug && previewSlug !== this._dialog!.original;

    const FREQUENCY_HINTS: Record<ChoreFrequency, string> = {
      daily: "Comes back every day",
      weekly: "Comes back once a week",
      manual: "Only when someone requests it",
      once: "One time only, then it's removed",
    };

    return html`
      <div class="form-section">
        <h4>The basics</h4>
        <label>
          Name
          <input
            type="text"
            placeholder="e.g. Unload the dishwasher"
            .value=${draft.name}
            @input=${(e: Event) => {
              draft.name = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}
          />
        </label>

        <label>
          Notes <span class="optional">(optional)</span>
          <input
            type="text"
            .value=${draft.description}
            @input=${(e: Event) => {
              draft.description = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}
          />
        </label>

        <label>
          Category
          <select
            .value=${draft.category}
            @change=${(e: Event) => {
              draft.category = (e.target as HTMLSelectElement).value;
              this.requestUpdate();
            }}
          >
            <option value=${UNCATEGORIZED} ?selected=${!draft.category}>
              No category
            </option>
            ${categories.map(
              (c) =>
                html`<option value=${c.slug} ?selected=${c.slug === draft.category}>
                  ${c.name}
                </option>`
            )}
          </select>
        </label>

        ${this._renderIconField(draft.icon, DEFAULT_CHORE_ICON, (icon) => {
          draft.icon = icon;
          this.requestUpdate();
        })}
      </div>

      <div class="form-section">
        <h4>When &amp; how much</h4>
        <div class="form-row">
          <label>
            Repeats
            <select
              .value=${draft.frequency}
              @change=${(e: Event) => {
                draft.frequency = (e.target as HTMLSelectElement)
                  .value as ChoreFrequency;
                this.requestUpdate();
              }}
            >
              ${CHORE_FREQUENCIES.map(
                (f) =>
                  html`<option value=${f} ?selected=${f === draft.frequency}>
                    ${f[0].toUpperCase()}${f.slice(1)}
                  </option>`
              )}
            </select>
          </label>

          <label>
            Points earned
            <input
              type="number"
              min="0"
              .value=${String(draft.points)}
              @input=${(e: Event) => {
                draft.points = Number((e.target as HTMLInputElement).value) || 0;
                this.requestUpdate();
              }}
            />
          </label>
        </div>
        <span class="hint">${FREQUENCY_HINTS[draft.frequency]}</span>

        <label>
          Typical time in minutes <span class="optional">(optional)</span>
          <input
            type="number"
            min="1"
            max=${String(MAX_SUGGESTED_DURATION_MINUTES)}
            placeholder="e.g. 15"
            .value=${draft.suggestedDuration}
            @input=${(e: Event) => {
              draft.suggestedDuration = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}
          />
        </label>
      </div>

      <div class="form-section">
        <h4>Who does it</h4>
        ${this._renderAssigneeEditor(draft, assignees)}
        ${this._renderPointsByAssigneeEditor(draft)}
      </div>

      ${this._renderAdvanced(draft, editing, previewSlug, willRename)}
    `;
  }

  /**
   * Per-assignee point override inputs, one row per currently-listed
   * assignee. An input left matching the shared "Points" field above
   * follows it automatically; typing a different value overrides it just
   * for that assignee (see ChoreDraft.pointsByAssignee).
   */
  private _renderPointsByAssigneeEditor(draft: ChoreDraft) {
    if (draft.assignees.length === 0) return nothing;

    const overridden = Object.keys(draft.pointsByAssignee).length;
    return html`
      <details class="points-details" ?open=${overridden > 0}>
        <summary>Give different people different points</summary>
        <span class="hint"
          >Each person earns the points above unless you change their
          number here.</span
        >
        <div class="points-override-list">
          ${draft.assignees.map((name) => {
            const value = draft.pointsByAssignee[name] ?? draft.points;
            return html`
              <div class="points-override-row">
                <span class="points-override-name">${this._displayName(name)}</span>
                <input
                  type="number"
                  min="0"
                  class="points-override-input"
                  .value=${String(value)}
                  @input=${(e: Event) => {
                    const typed = Number((e.target as HTMLInputElement).value) || 0;
                    const rest = { ...draft.pointsByAssignee };
                    if (typed === draft.points) {
                      delete rest[name];
                    } else {
                      rest[name] = typed;
                    }
                    draft.pointsByAssignee = rest;
                    this.requestUpdate();
                  }}
                />
              </div>
            `;
          })}
        </div>
      </details>
    `;
  }

  private _renderPrivilegeForm(chores: ChoreDefinition[], assignees: string[]) {
    const draft = this._dialog!.draft as PrivilegeDraft;
    const editing = Boolean(this._dialog!.original);
    const previewSlug = sanitizeSlug(draft.slug || draft.name);
    const willRename =
      editing && previewSlug && previewSlug !== this._dialog!.original;

    return html`
      <label>
        Name
        <input
          type="text"
          .value=${draft.name}
          @input=${(e: Event) => {
            draft.name = (e.target as HTMLInputElement).value;
            this.requestUpdate();
          }}
        />
      </label>

      <div class="form-section">
        <h4>How is it earned?</h4>
        <div class="radio-group">
          <label class="radio-item">
            <input
              type="radio"
              name="privilege-behavior"
              .checked=${draft.behavior === "automatic"}
              @change=${() => {
                draft.behavior = "automatic";
                this.requestUpdate();
              }}
            />
            <span>
              <strong>Automatically</strong>
              <small>Allowed once the chores below are done</small>
            </span>
          </label>
          <label class="radio-item">
            <input
              type="radio"
              name="privilege-behavior"
              .checked=${draft.behavior === "manual"}
              @change=${() => {
                draft.behavior = "manual";
                this.requestUpdate();
              }}
            />
            <span>
              <strong>Manually</strong>
              <small>You turn it on and off yourself</small>
            </span>
          </label>
        </div>

        ${draft.behavior === "automatic"
          ? html`
              <div class="radio-group">
                <label class="radio-item">
                  <input
                    type="radio"
                    name="privilege-linked"
                    .checked=${this._linkedMode === "all"}
                    @change=${() => (this._linkedMode = "all")}
                  />
                  <span>
                    <strong>All requested chores</strong>
                    <small>Whatever is on their list that day</small>
                  </span>
                </label>
                <label class="radio-item">
                  <input
                    type="radio"
                    name="privilege-linked"
                    .checked=${this._linkedMode === "specific"}
                    @change=${() => (this._linkedMode = "specific")}
                  />
                  <span>
                    <strong>Only certain chores</strong>
                    <small>Pick which ones below</small>
                  </span>
                </label>
              </div>
              ${this._linkedMode === "specific"
                ? html`<div class="checkbox-list">
                    ${chores.length === 0
                      ? html`<span class="hint">No chores defined yet.</span>`
                      : chores.map(
                          (c) => html`
                            <label class="checkbox-item">
                              <input
                                type="checkbox"
                                .checked=${draft.linkedChores.includes(c.slug)}
                                @change=${(e: Event) => {
                                  const checked = (e.target as HTMLInputElement)
                                    .checked;
                                  draft.linkedChores = checked
                                    ? [...draft.linkedChores, c.slug]
                                    : draft.linkedChores.filter((s) => s !== c.slug);
                                  this.requestUpdate();
                                }}
                              />
                              ${c.name}
                            </label>
                          `
                        )}
                  </div>`
                : nothing}
            `
          : nothing}
      </div>

      ${this._renderIconField(draft.icon, DEFAULT_PRIVILEGE_ICON, (icon) => {
        draft.icon = icon;
        this.requestUpdate();
      })}

      ${this._renderAssigneeEditor(draft, assignees)}
      ${this._renderAdvanced(draft, editing, previewSlug, willRename)}
    `;
  }

  private _renderCategoryForm() {
    const draft = this._dialog!.draft as CategoryDraft;
    const editing = Boolean(this._dialog!.original);
    const previewSlug = sanitizeSlug(draft.slug || draft.name);
    const willRename =
      editing && previewSlug && previewSlug !== this._dialog!.original;

    return html`
      <label>
        Name
        <input
          type="text"
          .value=${draft.name}
          @input=${(e: Event) => {
            draft.name = (e.target as HTMLInputElement).value;
            this.requestUpdate();
          }}
        />
      </label>

      ${this._renderAdvanced(draft, editing, previewSlug, willRename)}

      ${this._renderIconField(draft.icon, DEFAULT_CATEGORY_ICON, (icon) => {
        draft.icon = icon;
        this.requestUpdate();
      })}
    `;
  }

  /**
   * Collapsed-by-default "Advanced" section holding the technical ID (slug),
   * which is auto-generated from the name and rarely needs touching.
   */
  private _renderAdvanced(
    draft: { slug: string },
    editing: boolean,
    previewSlug: string,
    willRename: boolean | string
  ) {
    return html`
      <div class="advanced">
        <button
          type="button"
          class="link-button"
          aria-expanded=${this._showAdvanced ? "true" : "false"}
          @click=${() => (this._showAdvanced = !this._showAdvanced)}
        >
          <ha-icon
            icon=${this._showAdvanced ? "mdi:chevron-down" : "mdi:chevron-right"}
          ></ha-icon>
          Advanced
        </button>
        ${this._showAdvanced
          ? html`
              <label>
                Internal ID
                <input
                  type="text"
                  .value=${draft.slug}
                  placeholder=${previewSlug || "made from the name"}
                  @input=${(e: Event) => {
                    draft.slug = (e.target as HTMLInputElement).value;
                    this.requestUpdate();
                  }}
                />
                ${willRename
                  ? html`<span class="hint">Will be renamed to "${previewSlug}"</span>`
                  : editing
                    ? html`<span class="hint">
                        Used by automations. Changing it renames the entity IDs.
                      </span>`
                    : html`<span class="hint">
                        Will be saved as "${previewSlug}". It's made from the
                        name, so you can normally leave this alone.
                      </span>`}
              </label>
            `
          : nothing}
      </div>
    `;
  }

  private _renderIconField(
    icon: string,
    fallback: string,
    onChange: (icon: string) => void
  ) {
    return html`
      <label>
        Icon
        <div class="icon-field">
          <ha-icon .icon=${icon || fallback}></ha-icon>
          <input
            type="text"
            .value=${icon}
            placeholder=${fallback}
            @input=${(e: Event) => onChange((e.target as HTMLInputElement).value)}
          />
        </div>
      </label>
    `;
  }

  private _renderAssigneeEditor(
    draft: { assignees: string[] },
    suggestions: string[]
  ) {
    return html`
      <label>
        Who is this for?
        <div class="chip-list">
          ${draft.assignees.map(
            (name) => html`
              <span class="chip">
                ${this._displayName(name)}
                <button
                  class="chip-remove"
                  @click=${() => {
                    draft.assignees = draft.assignees.filter((n) => n !== name);
                    this.requestUpdate();
                  }}
                >
                  ✕
                </button>
              </span>
            `
          )}
          <input
            type="text"
            list="simple-chores-known-assignees"
            placeholder="Type a name, press Enter"
            @keydown=${(e: KeyboardEvent) => this._onAssigneeKeydown(e, draft)}
            @blur=${(e: FocusEvent) =>
              this._commitAssigneeInput(e.target as HTMLInputElement, draft)}
          />
        </div>
      </label>
      <datalist id="simple-chores-known-assignees">
        ${suggestions.map(
          (a) => html`<option value=${a} label=${this._displayName(a)}></option>`
        )}
      </datalist>
    `;
  }

  private _onAssigneeKeydown(e: KeyboardEvent, draft: { assignees: string[] }) {
    if (e.key !== "Enter" && e.key !== ",") return;
    e.preventDefault();
    this._commitAssigneeInput(e.target as HTMLInputElement, draft);
  }

  private _commitAssigneeInput(
    input: HTMLInputElement,
    draft: { assignees: string[] }
  ) {
    const name = input.value.trim().replace(/,$/, "");
    if (name && !draft.assignees.includes(name)) {
      draft.assignees = [...draft.assignees, name];
    }
    input.value = "";
    this.requestUpdate();
  }

  // --- Actions -------------------------------------------------------

  private _dismissError = () => {
    this._error = null;
  };

  private _closeDialog = () => {
    this._dialog = null;
  };

  private _openCreateChore = () => {
    this._error = null;
    this._dialog = { kind: "chore", draft: emptyChoreDraft() };
  };

  private _openEditChore(chore: ChoreDefinition) {
    this._error = null;
    this._dialog = {
      kind: "chore",
      original: chore.slug,
      draft: choreToDraft(chore),
    };
  }

  private _openCreatePrivilege = () => {
    this._error = null;
    this._linkedMode = "all";
    this._dialog = { kind: "privilege", draft: emptyPrivilegeDraft() };
  };

  private _openEditPrivilege(privilege: PrivilegeDefinition) {
    this._error = null;
    this._linkedMode = privilege.linkedChores.length ? "specific" : "all";
    this._dialog = {
      kind: "privilege",
      original: privilege.slug,
      draft: privilegeToDraft(privilege),
    };
  }

  private _openCreateCategory = () => {
    this._error = null;
    this._dialog = { kind: "category", draft: emptyCategoryDraft() };
  };

  private _openEditCategory(category: CategoryDefinition) {
    this._error = null;
    this._dialog = {
      kind: "category",
      original: category.slug,
      draft: categoryToDraft(category),
    };
  }

  /**
   * Build the `new_slug` field for an update_* service call, if the slug
   * field was actually edited to something new - `{}` otherwise, so
   * spreading this into the call data is a no-op when nothing changed.
   */
  private _renameField(
    originalSlug: string,
    slugFieldValue: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Record<string, any> {
    const sanitized = sanitizeSlug(slugFieldValue);
    return sanitized && sanitized !== originalSlug ? { new_slug: sanitized } : {};
  }

  private async _call(
    domain: string,
    service: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: Record<string, any>
  ): Promise<boolean> {
    this._busy = true;
    try {
      await this.hass.callService(domain, service, data);
      return true;
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
      return false;
    } finally {
      this._busy = false;
    }
  }

  private async _markChore(
    slug: string,
    user: string,
    service: "mark_complete" | "mark_pending" | "mark_not_requested"
  ) {
    const ok = await this._call(SERVICE_DOMAIN, service, { chore_slug: slug, user });
    if (ok) {
      this._notify(
        service === "mark_complete"
          ? "Marked as done ✓"
          : service === "mark_pending"
            ? "Requested ✓"
            : "Taken off the list ✓"
      );
    }
    return ok;
  }

  /**
   * Immediately finalize one completed chore for one assignee - the same
   * reset auto-finalize performs after its delay, triggered on demand.
   */
  private async _finalizeOne(slug: string, user: string) {
    const ok = await this._call(SERVICE_DOMAIN, "finalize_one", {
      chore_slug: slug,
      user,
    });
    if (ok) this._notify("Cleared ✓");
    return ok;
  }

  private _scopeLabel(): string {
    return this._bulkUser ? this._displayName(this._bulkUser) : "everyone";
  }

  private async _resetCompleted(chores: ChoreDefinition[]) {
    this._closeMenu();
    const done = chores.reduce(
      (n, c) =>
        n +
        c.assignees.filter(
          (a) => a.state === "Complete" && (!this._bulkUser || a.assignee === this._bulkUser)
        ).length,
      0
    );
    if (done === 0) {
      this._notify("Nothing is marked done right now");
      return;
    }
    if (
      !confirm(
        `Clear ${done} completed chore${done === 1 ? "" : "s"} for ${this._scopeLabel()}? They'll go back to "not needed".`
      )
    ) {
      return;
    }
    const data = this._bulkUser ? { user: this._bulkUser } : {};
    if (await this._call(SERVICE_DOMAIN, "reset_completed", data)) {
      this._notify("Completed chores cleared ✓");
    }
  }

  private async _startNewDay() {
    this._closeMenu();
    if (
      !confirm(
        `Start a new day for ${this._scopeLabel()}? Chores marked done earn their points and are reset; chores still to do count as missed.`
      )
    ) {
      return;
    }
    const data = this._bulkUser ? { user: this._bulkUser } : {};
    if (await this._call(SERVICE_DOMAIN, "start_new_day", data)) {
      this._notify("New day started ✓");
    }
  }

  private _categoryAction(
    categorySlug: string,
    service:
      | "mark_complete_by_category"
      | "mark_pending_by_category"
      | "mark_not_requested_by_category"
      | "finalize_by_category"
  ) {
    this._closeMenu();
    const data = {
      category_slug: categorySlug,
      ...(this._bulkUser ? { user: this._bulkUser } : {}),
    };
    return this._call(SERVICE_DOMAIN, service, data).then((ok) => {
      if (ok) this._notify("Done ✓");
      return ok;
    });
  }

  private async _deleteChore(chore: ChoreDefinition) {
    const names = chore.assignees.map((a) => this._displayName(a.assignee)).join(", ");
    if (
      !confirm(
        `Delete "${chore.name}"? This removes it for every assignee (${names}).`
      )
    ) {
      return;
    }
    await this._call(SERVICE_DOMAIN, "delete_chore", { slug: chore.slug });
  }

  private async _deletePrivilege(privilege: PrivilegeDefinition) {
    const names = privilege.assignees
      .map((a) => this._displayName(a.assignee))
      .join(", ");
    if (
      !confirm(
        `Delete "${privilege.name}"? This removes it for every assignee (${names}).`
      )
    ) {
      return;
    }
    await this._call(SERVICE_DOMAIN, "delete_privilege", { slug: privilege.slug });
  }

  private async _deleteCategory(category: CategoryDefinition) {
    if (
      !confirm(
        `Delete "${category.name}"? Chores must be uncategorized or reassigned first.`
      )
    ) {
      return;
    }
    await this._call(SERVICE_DOMAIN, "delete_category", { slug: category.slug });
  }

  /** Key identifying one privilege/assignee row (for the "until" flash). */
  private _disableReasonKey(slug: string, user: string): string {
    return `${slug}:${user}`;
  }

  private async _saveChoreDialog() {
    const dialog = this._dialog!;
    const draft = dialog.draft as ChoreDraft;

    if (!draft.name.trim()) {
      this._error = "Name is required.";
      return;
    }
    if (draft.assignees.length === 0) {
      this._error = "At least one assignee is required.";
      return;
    }

    const assignees = draft.assignees.join(",");
    // Drop overrides for anyone no longer listed as an assignee.
    const pointsByAssignee = Object.entries(draft.pointsByAssignee)
      .filter(([name]) => draft.assignees.includes(name))
      .map(([name, points]) => `${name}:${points}`)
      .join(",");
    // 0 = no suggested duration (and clears an existing one on update).
    const suggestedDuration = parseSuggestedDuration(draft.suggestedDuration);
    const ok = dialog.original
      ? await this._call(SERVICE_DOMAIN, "update_chore", {
          slug: dialog.original,
          name: draft.name,
          description: draft.description,
          frequency: draft.frequency,
          assignees,
          icon: draft.icon || DEFAULT_CHORE_ICON,
          points: draft.points,
          points_by_assignee: pointsByAssignee,
          category: draft.category,
          suggested_duration: suggestedDuration,
          ...this._renameField(dialog.original, draft.slug || draft.name),
        })
      : await this._call(SERVICE_DOMAIN, "create_chore", {
          name: draft.name,
          slug: sanitizeSlug(draft.slug || draft.name),
          description: draft.description,
          frequency: draft.frequency,
          assignees,
          icon: draft.icon || DEFAULT_CHORE_ICON,
          points: draft.points,
          points_by_assignee: pointsByAssignee,
          category: draft.category,
          suggested_duration: suggestedDuration,
        });

    if (ok) this._dialog = null;
  }

  private async _saveCategoryDialog() {
    const dialog = this._dialog!;
    const draft = dialog.draft as CategoryDraft;

    if (!draft.name.trim()) {
      this._error = "Name is required.";
      return;
    }

    const ok = dialog.original
      ? await this._call(SERVICE_DOMAIN, "update_category", {
          slug: dialog.original,
          name: draft.name,
          icon: draft.icon || DEFAULT_CATEGORY_ICON,
          ...this._renameField(dialog.original, draft.slug || draft.name),
        })
      : await this._call(SERVICE_DOMAIN, "create_category", {
          name: draft.name,
          slug: sanitizeSlug(draft.slug || draft.name),
          icon: draft.icon || DEFAULT_CATEGORY_ICON,
        });

    if (ok) this._dialog = null;
  }

  private async _savePrivilegeDialog() {
    const dialog = this._dialog!;
    const draft = dialog.draft as PrivilegeDraft;

    if (!draft.name.trim()) {
      this._error = "Name is required.";
      return;
    }
    if (draft.assignees.length === 0) {
      this._error = "At least one assignee is required.";
      return;
    }

    const assignees = draft.assignees.join(",");
    if (
      draft.behavior === "automatic" &&
      this._linkedMode === "specific" &&
      draft.linkedChores.length === 0
    ) {
      this._error = "Pick at least one chore, or choose \"All requested chores\".";
      return;
    }
    const linkedChores = this._linkedMode === "all" ? "" : draft.linkedChores.join(",");
    const ok = dialog.original
      ? await this._call(SERVICE_DOMAIN, "update_privilege", {
          slug: dialog.original,
          name: draft.name,
          icon: draft.icon || DEFAULT_PRIVILEGE_ICON,
          behavior: draft.behavior,
          linked_chores: linkedChores,
          assignees,
          ...this._renameField(dialog.original, draft.slug || draft.name),
        })
      : await this._call(SERVICE_DOMAIN, "create_privilege", {
          name: draft.name,
          slug: sanitizeSlug(draft.slug || draft.name),
          icon: draft.icon || DEFAULT_PRIVILEGE_ICON,
          behavior: draft.behavior,
          linked_chores: linkedChores,
          assignees,
        });

    if (ok) this._dialog = null;
  }

  static styles = css`
    :host {
      /* Hover/press tints that stay visible in both light and dark themes. */
      --hover-bg: color-mix(in srgb, var(--primary-text-color, #000) 16%, transparent);
      --press-bg: color-mix(in srgb, var(--primary-text-color, #000) 28%, transparent);
      display: block;
      height: 100vh;
      overflow-y: auto;
      background: var(--primary-background-color, #fafafa);
      color: var(--primary-text-color, #212121);
      padding-bottom: env(safe-area-inset-bottom);
      box-sizing: border-box;
      font-family: var(
        --paper-font-body1_-_font-family,
        Roboto,
        system-ui,
        sans-serif
      );
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      height: 64px;
      padding: 0 16px;
      background: var(--app-header-background-color, var(--primary-color, #03a9f4));
      color: var(--app-header-text-color, #fff);
      box-sizing: border-box;
    }

    .toolbar-title {
      font-size: 20px;
      font-weight: 400;
      flex: 1;
    }

    .spin {
      animation: spin 1.2s linear infinite;
    }
    @keyframes spin {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
    }

    .content {
      max-width: 960px;
      margin: 0 auto;
      padding: 16px;
      box-sizing: border-box;
    }

    .banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 8px;
      margin-bottom: 16px;
    }
    .banner.error {
      background: var(--error-color, #db4437);
      color: #fff;
    }
    .banner button {
      color: inherit;
    }

    .tabs {
      display: flex;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      margin-bottom: 16px;
    }
    .tabs {
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tabs::-webkit-scrollbar {
      display: none;
    }
    .tab {
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      padding: 8px 14px;
      font-size: 14px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      min-height: 40px;
    }
    .tab ha-icon {
      --mdc-icon-size: 18px;
    }
    .tab.active {
      color: var(--primary-color, #03a9f4);
      border-bottom-color: var(--primary-color, #03a9f4);
    }

    .actions-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }
    .spacer {
      flex: 1;
    }

    button {
      font: inherit;
      cursor: pointer;
    }

    button.primary,
    button.danger:not(.icon-button),
    .actions-row button,
    .dialog-footer button {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    button.primary,
    .dialog-footer button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: #fff;
    }
    /* :not(.icon-button) keeps this out of the circular icon-button.danger
       delete buttons below, which have their own (transparent-background)
       danger styling. */
    button.danger:not(.icon-button),
    .dialog-footer button.danger {
      background: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
      color: #fff;
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }

    select.user-picker {
      border-radius: 8px;
      border: 1px solid var(--divider-color, #e0e0e0);
      padding: 8px 10px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
    }

    .icon-button {
      border: none;
      background: none;
      padding: 6px;
      min-width: 34px;
      min-height: 34px;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      border-radius: 50%;
      display: inline-flex;
      color: var(--secondary-text-color, #727272);
      transition: transform 0.12s ease, background 0.12s ease;
    }
    .icon-button:hover {
      background: var(--hover-bg);
    }
    .icon-button:active {
      transform: scale(0.88);
      background: var(--press-bg);
    }
    .icon-button.danger {
      color: var(--error-color, #db4437);
    }

    .action-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #727272);
      border-radius: 999px;
      padding: 3px 10px 3px 7px;
      min-height: 28px;
      font: inherit;
      font-size: 12px;
      white-space: nowrap;
      transition: transform 0.12s ease, background 0.12s ease;
    }
    .action-chip ha-icon {
      --mdc-icon-size: 16px;
    }
    .action-chip:hover:not(:disabled) {
      background: var(--hover-bg);
    }
    .action-chip:active:not(:disabled) {
      transform: scale(0.94);
      background: var(--press-bg);
    }
    .action-chip:disabled {
      opacity: 0.5;
      cursor: default;
    }

    .empty {
      color: var(--secondary-text-color, #727272);
      text-align: center;
      padding: 32px 0;
      line-height: 2;
    }

    /* --- filters, menus, toast ---------------------------------------- */
    .filter-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 14px;
      color: var(--secondary-text-color, #727272);
    }
    .filter-bar select.user-picker {
      padding: 5px 8px;
      font-size: 13px;
    }
    .menu-wrap {
      position: relative;
      display: inline-flex;
    }
    .menu-backdrop {
      position: fixed;
      inset: 0;
      z-index: 20;
    }
    .menu {
      position: absolute;
      top: 100%;
      z-index: 21;
      margin-top: 4px;
      min-width: 220px;
      max-width: min(320px, 90vw);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 10px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
      padding: 4px;
      display: flex;
      flex-direction: column;
    }
    .menu-right {
      right: 0;
    }
    button.menu-item,
    .actions-row button.menu-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      width: 100%;
      border: none;
      background: none;
      border-radius: 8px;
      padding: 8px 10px;
      text-align: left;
      font-size: 13px;
      color: var(--primary-text-color, #212121);
    }
    button.menu-item:hover {
      background: var(--hover-bg);
    }
    .menu-item ha-icon {
      color: var(--secondary-text-color, #727272);
      flex-shrink: 0;
    }
    .menu-item small {
      display: block;
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(24px + env(safe-area-inset-bottom));
      transform: translateX(-50%);
      z-index: 40;
      background: var(--primary-text-color, #323232);
      color: var(--card-background-color, #fff);
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      animation: toast-in 0.18s ease;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translate(-50%, 8px);
      }
    }

    /* --- chore / privilege cards -------------------------------------- */
    .meta-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .meta-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      text-transform: capitalize;
      color: var(--secondary-text-color, #727272);
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
      border-radius: 999px;
      padding: 2px 10px 2px 6px;
    }
    .meta-chip ha-icon {
      --mdc-icon-size: 14px;
    }
    .card-title .description,
    .description {
      margin-top: 6px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .action-chip.primary-action {
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.1);
      border-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
      font-weight: 500;
    }
    .state-chip.with-icon {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .state-chip.with-icon ha-icon {
      --mdc-icon-size: 14px;
    }
    .progress-text {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .assignee-main > .row-actions {
      margin-left: auto;
    }

    /* --- forms -------------------------------------------------------- */
    .form-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .form-section h4 {
      margin: 0;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--primary-color, #03a9f4);
    }
    .optional {
      font-size: 12px;
      opacity: 0.8;
    }
    .advanced {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    button.link-button {
      align-self: flex-start;
      border: none;
      background: none;
      padding: 4px 0;
      color: var(--secondary-text-color, #727272);
      font-size: 13px;
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }
    button.link-button ha-icon {
      --mdc-icon-size: 18px;
    }
    .points-details summary {
      cursor: pointer;
      font-size: 13px;
      color: var(--primary-color, #03a9f4);
      margin-bottom: 8px;
    }
    .radio-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    label.radio-item {
      flex-direction: row;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 10px;
      color: var(--primary-text-color, #212121);
      font-size: 14px;
      cursor: pointer;
    }
    label.radio-item small {
      display: block;
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    label.radio-item:has(input:checked) {
      border-color: var(--primary-color, #03a9f4);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.08);
    }

    .save-bar {
      position: sticky;
      bottom: 12px;
      z-index: 5;
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: 420px;
      margin-top: 16px;
      padding: 10px 14px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--primary-color, #03a9f4);
      border-radius: 12px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
    }
    .save-bar span {
      flex: 1;
      font-size: 14px;
    }
    .save-bar button {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 8px;
      padding: 8px 14px;
    }
    .save-bar button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: #fff;
    }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
    }

    .card {
      background: var(--card-background-color, #fff);
      border-radius: 12px;
      box-shadow: var(
        --ha-card-box-shadow,
        0 2px 4px rgba(0, 0, 0, 0.1)
      );
      padding: 16px;
    }

    .card-header {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .card-title {
      flex: 1;
      min-width: 0;
    }
    .card-title .name {
      font-size: 16px;
      font-weight: 500;
    }
    .card-title .meta {
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
      text-transform: capitalize;
    }
    .card-actions {
      display: flex;
      gap: 0;
    }
    .card-header {
      align-items: center;
    }
    .card-details {
      margin-top: 2px;
    }
    .card-details .description {
      margin-top: 6px;
    }

    .assignee-list {
      margin-top: 12px;
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .assignee-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 0;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .assignee-row:last-child {
      border-bottom: none;
    }
    .assignee-row.active-row {
      margin: 0 -8px;
      padding: 8px;
      border-radius: 8px;
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.1);
      box-shadow: inset 3px 0 0 var(--primary-color, #03a9f4);
    }
    .activity-clock {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--primary-color, #03a9f4);
    }
    .activity-clock ha-icon {
      --mdc-icon-size: 16px;
    }
    .activity-clock.overdue {
      color: var(--error-color, #db4437);
      font-weight: 500;
    }
    .assignee-row.privilege-row {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }
    .assignee-name {
      flex: 1;
      font-size: 14px;
    }
    .row-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      margin-left: auto;
    }
    .category-actions {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .assignee-main {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .state-chip {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .until-date {
      display: inline-block;
    }
    .until-flash {
      animation: until-pulse 0.9s ease;
    }
    @keyframes until-pulse {
      0% {
        transform: scale(1);
      }
      25% {
        transform: scale(1.18);
        color: var(--primary-color, #03a9f4);
      }
      100% {
        transform: scale(1);
      }
    }
    .state-active {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
    }
    .state-good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .state-warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .state-bad {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .state-neutral {
      background: rgba(0, 0, 0, 0.06);
      color: var(--secondary-text-color, #727272);
    }

    .chip-toggle-group {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .actions-row button.chip-toggle {
      border: 1px solid transparent;
      cursor: pointer;
      font: inherit;
      font-size: 12px;
      border-radius: 999px;
      padding: 2px 8px;
      opacity: 0.45;
    }
    .actions-row button.chip-toggle.selected {
      border-color: currentColor;
      opacity: 1;
    }
    .actions-row button.chip-toggle.state-good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .actions-row button.chip-toggle.state-warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .actions-row button.chip-toggle.state-bad {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .actions-row button.chip-toggle.state-neutral {
      background: rgba(0, 0, 0, 0.06);
      color: var(--secondary-text-color, #727272);
    }

    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 5vh 16px;
      z-index: 10;
      overflow-y: auto;
    }
    .dialog {
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 12px;
      width: 100%;
      max-width: 480px;
      display: flex;
      flex-direction: column;
      max-height: 90vh;
    }
    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 16px 0 20px;
    }
    .dialog-header h2 {
      font-size: 18px;
      font-weight: 500;
      margin: 0;
    }
    .dialog-body {
      padding: 8px 20px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px 20px;
    }

    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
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
    }
    .form-row {
      display: flex;
      gap: 12px;
    }
    .form-row label {
      flex: 1;
    }
    .hint {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }

    .icon-field {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .icon-field input {
      flex: 1;
    }

    .checkbox-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-height: 160px;
      overflow-y: auto;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px;
    }
    .checkbox-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }

    .settings-section {
      background: var(--card-background-color, #fff);
      border-radius: 12px;
      box-shadow: var(--ha-card-box-shadow, 0 2px 4px rgba(0, 0, 0, 0.1));
      padding: 16px;
      max-width: 420px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .settings-section h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
    }
    .settings-toggle {
      font-size: 14px;
    }

    .danger-zone {
      max-width: 420px;
      margin-top: 20px;
      border: 1px solid var(--error-color, #db4437);
      border-radius: 12px;
      padding: 16px;
      background: rgba(219, 68, 55, 0.05);
    }
    .danger-zone h3 {
      margin: 0 0 12px;
      font-size: 16px;
      font-weight: 500;
      color: var(--error-color, #db4437);
    }
    .danger-zone-row {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .danger-zone-text {
      flex: 1;
      min-width: 180px;
    }
    .danger-zone-title {
      font-size: 14px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
      margin-bottom: 2px;
    }
    .danger-zone .hint {
      margin: 0;
    }
    .danger-text {
      color: var(--error-color, #db4437);
    }

    .points-summary {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
      margin-bottom: 12px;
    }
    .points-summary ha-icon {
      --mdc-icon-size: 16px;
      color: var(--primary-color, #03a9f4);
    }
    .points-summary strong {
      color: var(--primary-text-color, #212121);
      font-weight: 500;
    }
    .points-summary-sep {
      opacity: 0.5;
    }
    .points-summary + .duration-summary {
      margin-top: -6px;
    }

    /* The list owns the column tracks and every row borrows them (subgrid),
       so a wide cell in one row can't shift that row out of alignment. */
    .history-list {
      display: grid;
      grid-template-columns: 1.2fr 1.5fr 0.9fr auto 0.8fr 0.7fr auto;
      column-gap: 8px;
      align-content: start;
      background: var(--card-background-color, #fff);
      border-radius: 12px;
      box-shadow: var(--ha-card-box-shadow, 0 2px 4px rgba(0, 0, 0, 0.1));
      overflow-x: auto;
    }
    .history-row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      align-items: center;
      padding: 10px 14px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      font-size: 13px;
      min-width: 760px;
    }
    .history-row:last-child {
      border-bottom: none;
    }
    /* A reversed completion stays in the log (it's an audit trail) but
       reads as struck-through, matching the done-and-undone state. */
    .history-row-undone {
      opacity: 0.7;
    }
    .history-row-undone .history-cell.history-chore .name,
    .history-row-undone .history-action .state-chip {
      text-decoration: line-through;
    }
    .history-header {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      background: rgba(0, 0, 0, 0.03);
    }
    .history-time {
      white-space: nowrap;
    }
    .history-cell.history-chore .name {
      font-weight: 500;
      color: var(--primary-text-color, #212121);
    }
    .history-cell .meta {
      font-size: 11px;
      color: var(--secondary-text-color, #727272);
    }
    .history-cell.history-undo {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      text-align: right;
    }
    .history-undo-button {
      font-size: 11px;
      padding: 2px 8px 2px 6px;
      white-space: nowrap;
    }
    .history-undo-button ha-icon {
      --mdc-icon-size: 14px;
    }
    .history-earned,
    .history-missed {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    /* .meta prefix matches ".history-cell .meta"'s specificity so these
       actually win (a delta is always rendered as class="meta
       points-positive" or "meta points-negative" - see _renderHistoryRow). */
    .meta.points-positive {
      color: #2e7d32;
    }
    .meta.points-negative {
      color: var(--error-color, #db4437);
    }

    .user-card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .user-identity {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .user-identity .name {
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .user-points-total,
    .user-goal {
      width: 5em;
    }
    .user-totals {
      display: flex;
      gap: 20px;
      flex-shrink: 0;
    }
    .user-points-total,
    .user-goal {
      display: flex;
      flex-direction: column;
      align-items: center;
      font: inherit;
      background: none;
      border: none;
      border-radius: 8px;
      padding: 0;
      cursor: pointer;
    }
    .user-points-total:hover .user-points-value,
    .user-goal:hover .user-goal-value {
      text-decoration: underline;
    }
    .user-points-value,
    .user-goal-value {
      font-size: 28px;
      font-weight: 600;
      line-height: 1.1;
      color: var(--primary-color, #03a9f4);
    }
    .user-points-label {
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color, #727272);
    }

    .points-stats {
      display: flex;
      gap: 16px;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .points-stat {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .points-stat-value {
      font-size: 18px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
    }
    .points-stat-label {
      font-size: 11px;
      color: var(--secondary-text-color, #727272);
      text-align: center;
    }

    .points-override-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px;
      max-height: 160px;
      overflow-y: auto;
    }
    .points-override-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .points-override-name {
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
    .points-override-input {
      width: 70px;
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 6px 8px;
    }
    .points-override-badge {
      font-size: 11px;
      font-weight: 500;
      color: var(--primary-color, #03a9f4);
      background: rgba(3, 169, 244, 0.12);
      border-radius: 999px;
      padding: 2px 7px;
    }

    .chip-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 6px;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: rgba(3, 169, 244, 0.12);
      color: var(--primary-color, #03a9f4);
      border-radius: 999px;
      padding: 4px 6px 4px 10px;
      font-size: 13px;
    }
    .chip-remove {
      border: none;
      background: none;
      color: inherit;
      cursor: pointer;
      padding: 0 2px;
      font-size: 12px;
    }
    .chip-list input {
      border: none;
      flex: 1;
      min-width: 120px;
      padding: 4px;
    }
    .chip-list input:focus {
      outline: none;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-panel": SimpleChoresPanel;
  }
}
