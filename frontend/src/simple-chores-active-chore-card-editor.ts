import { html } from "lit";
import { state } from "lit/decorators.js";
import { customElementOnce } from "./define-once";

import type { ChoreOptionsEditorConfig, FormSchema } from "./simple-chores-chore-card-editor";
import { SimpleChoresChoreListCardEditor } from "./simple-chores-chore-list-card-editor";

const HELPERS: Record<string, string> = {
  timer_entity:
    "Only show the chore driving this timer helper. Leave empty to show whichever chore most recently started a timer.",
};

/**
 * Visual config editor for simple-chores-active-chore-card: the chore list
 * card's editor (assignee picker plus every chore card option) without the
 * list-only options, which don't apply to a single chore.
 */
@customElementOnce("simple-chores-active-chore-card-editor")
export class SimpleChoresActiveChoreCardEditor extends SimpleChoresChoreListCardEditor {
  @state() protected _config: ChoreOptionsEditorConfig = {
    type: "custom:simple-chores-active-chore-card",
    assignee: "",
  };

  protected _extraToggles(): string[] {
    return [];
  }

  protected _extraDefaults(): Record<string, unknown> {
    return {};
  }

  protected _extraSchema(): FormSchema[] {
    return [];
  }

  protected _renderFallbackExtras() {
    return html``;
  }

  protected _helper(name: string): string | undefined {
    return HELPERS[name] ?? super._helper(name);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "simple-chores-active-chore-card-editor": SimpleChoresActiveChoreCardEditor;
  }
}
