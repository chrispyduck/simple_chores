# Simple Chores

A Home Assistant custom integration for managing household chores.

Why? Because the Grocy integration isn't working and KidsChores is buggy. I'll add features as needed to motivate the kiddos, but this is for adults, too.

## Basics

* All configuration is file-based, in a single yaml file. State is maintained within Home Assistant.
* Chores consist of a name, description, frequency (daily, weekly, manual, once), list of assignees, and slug (used to identify the chore in code).
* Assignees are Home Assistant users and are identified by name, not ID, in the config file.
* Each chore is represented in Home Assistant as a sensor following the format `sensor.simple_chore_{assignee}_{slug}`.
  * Attributes: the sensor includes all configured chore information (full name, description, frequency, points) as sensor attributes.
  * State: chore state is one of: `Pending`, `Complete`, `Not Requested`
  * **Note**: A daily or weekly chore must be requested at least once (marked as Pending or Complete) before it starts resetting on its schedule. Until then, it behaves like a manual chore.
* Each assignee has a summary sensor at `sensor.simple_chore_summary_{assignee}` that tracks:
  * Count of pending/active/complete/not requested chores (`total_pending`, `total_active`, `total_complete`, `total_chores_today`)
  * `total_suggested_duration`: Sum of `suggested_duration` (minutes) across pending and active chores (chores without one count as 0)
  * Lists of chores in each state (`pending_chores`, `active_chores`, `complete_chores`, `not_requested_chores`). Active chores are also included in `pending_chores` / `total_pending`.
  * **Points tracking**:
    * `total_points`: Lifetime earned points (cumulative)
    * `points_missed`: Cumulative total of all missed opportunities (updated by `start_new_day` for manual/once chores, and automatically for daily/weekly chores at their own scheduled reset - see "Automatic daily/weekly reset" below)
    * `points_possible`: Current sum of points from pending + complete chores (calculated in real-time)
* **Points System**: Each chore can have a point value (default: 1). When a chore is marked complete, the assignee earns those points immediately. Points can be set when creating/updating chores. Before a pending chore is reset, its points are added to the cumulative `points_missed` total. The summary sensor calculates `points_possible` in real-time based on current chore states.
* **Automatic daily/weekly reset**: Completed `daily` chores are automatically reset to Pending at `new_day_time` (local time, default `02:00:00`) every day - no automation needed. Completed `weekly` chores work the same way, resetting at `new_week_time` on `new_week_day` (default Monday). Either pending chore's points are counted towards `points_missed` first, same as `start_new_day` does for manual/once chores. A completed chore comes back even if it has already been finalized to `Not Requested` (by auto-finalize, `finalize_one` or `reset_completed`); calling `mark_not_requested` (or `mark_not_requested_by_category`) on it stops that until it is next requested. All three settings are configurable via the admin panel's Settings tab, or the `simple_chores.update_settings` service, and persist in `simple_chores.yaml` under a `settings:` section.
* **Auto-finalize**: A chore left in the `Complete` state is automatically reset to `Not Requested` after a delay (the same reset `reset_completed` performs; 60 minutes by default), so completed chores don't keep piling up on dashboards throughout the day. Points were already awarded at completion time, so nothing about them changes. Marking the chore pending, not requested, or otherwise resetting it before the delay is up cancels the pending auto-finalize. Both whether this runs at all (`auto_finalize_enabled`) and its delay (`auto_finalize_delay_minutes`) are configurable - via the admin panel's Settings tab, or the `simple_chores.update_settings` service - and persist in `simple_chores.yaml` under a `settings:` section.
  * Each chore's completion time is persisted, so auto-finalize survives a Home Assistant restart: on startup, any chore whose delay already elapsed while HA was down is finalized immediately, and any still within its delay gets a fresh timer for whatever time is left. A chore that was already `Complete` before this feature existed (no tracked completion time) is left alone until it's next completed.
* The following actions are defined for interacting with chores:
  * `simple_chores.mark_complete` - Marks a chore as complete and awards points to the assignee. Takes a chore slug and optional user as parameters. If user is not specified, marks complete for all assignees.
  * `simple_chores.mark_pending` - Marks a chore as pending. Takes a chore slug and optional user as parameters. If user is not specified, marks pending for all assignees.
  * `simple_chores.mark_active` - Marks a chore as actively being worked on. Takes a chore slug, optional user, optional `timer_minutes`, and an optional `timer_entity` (a `timer.*` helper - cancelling it moves the chore back to pending). Active chores still count as outstanding (pending) for missed points, summaries, and privileges, but record `active_since` (and `timer_ends_at` when a timer is given) on the chore sensor and are highlighted in the admin panel with a running clock. The summary sensor lists them under `active_chores` / `total_active` (they're also included in `pending_chores`). An active daily/weekly chore that's still unfinished at its scheduled reset is counted as missed and drops back to pending.
  * `simple_chores.pause_timer` / `simple_chores.resume_timer` - Pause an active chore's built-in timer (keeping the time left, exposed as `timer_paused_remaining`) and resume it later. The chore stays active throughout. Take a chore slug and optional user.
  * `simple_chores.mark_not_requested` - Marks a chore as not requested. Takes a chore slug and optional user as parameters. If user is not specified, marks not requested for all assignees.
  * `simple_chores.finalize_one` - Immediately finalizes one completed chore (the same reset auto-finalize performs, on demand instead of waiting out the delay). Takes a chore slug and optional user; chores that aren't currently complete are left alone.
  * `simple_chores.reset_completed` - Resets all completed chores to not requested. Takes an optional user parameter to reset only that user's chores.
  * `simple_chores.start_new_day` - Resets completed chores based on frequency. Manual chores reset to not requested, once chores are deleted entirely. Calculates missed-points statistics for those chores before resetting. Daily and weekly chores are not touched here - they reset automatically on their own schedule (see "Automatic daily/weekly reset" above). Takes an optional user parameter.
  * `simple_chores.finalize_by_category` - Like `start_new_day`, but scoped to a single category and only for `manual` chores: completed manual chores in the category reset to not requested, and pending ones count towards missed points. Daily, weekly, and once chores in the category are left untouched. Takes a category slug and optional user parameter.
  * `simple_chores.create_chore` - Dynamically create a new chore at runtime with specified properties including points.
  * `simple_chores.update_chore` - Update an existing chore's properties including name, description, frequency, assignees, points, and icon. Pass `new_slug` to rename it; any privilege linking to it by slug is updated to match. Pass `points_by_assignee` (`"user:points,..."`) to set or clear per-assignee point overrides, and `suggested_duration` (minutes, `0` to clear) to set or clear the suggested duration.
  * `simple_chores.delete_chore` - Remove a chore from the system.
  * `simple_chores.refresh_summary` - Force refresh of summary sensor attributes for one or all assignees.
  * `simple_chores.adjust_points` - Manually adjusts an assignee's earned points by a specified amount (positive or negative). Useful for bonuses, penalties, or corrections. Takes an optional `reason`, shown in the History tab.
  * `simple_chores.reset_points` - Reset points tracking for one or all assignees. Always resets daily stats (points_missed, points_possible). Optionally resets total_points with `reset_total: true`.
  * `simple_chores.undo_completion` - Administrators only. Reverses a completed chore's history entry: claws back the points it awarded, and optionally withholds an additional `penalty`. Takes the history entry's `entry_id`, an optional `penalty` (default 0), and an optional `reason`, both shown in the History tab. The reversed entry is struck through there and can't be undone twice. Never changes the chore's current state.
  * `simple_chores.update_settings` - Update integration-wide settings: `auto_finalize_enabled`, `auto_finalize_delay_minutes` (see Auto-finalize above), and `new_day_time`, `new_week_day`, `new_week_time` (see Automatic daily/weekly reset above).

## Installation

### HACS (Recommended)

1. Make sure [HACS](https://hacs.xyz/) is installed
2. Add this repository as a custom repository in HACS
3. Search for "Simple Chores" in HACS and install it
4. Restart Home Assistant

### Manual Installation

1. Copy the `custom_components/simple_chores` folder to your Home Assistant's `custom_components` directory
2s. Restart Home Assistant

## Configuration

Configuration is file-based using a YAML file in your Home Assistant config directory.

1. Copy `simple_chores.yaml.example` to your Home Assistant config directory as `simple_chores.yaml`
2. Edit the file to define your chores
3. Add the following to your `configuration.yaml`:

```yaml
simple_chores:
```

4. Restart Home Assistant

### Configuration File Format

The configuration file (`simple_chores.yaml`) should be placed in your Home Assistant config directory (the same directory as `configuration.yaml`).

Example configuration:

```yaml
chores:
  - name: "Take Out Trash"
    slug: "take_out_trash"
    description: "Take the trash and recycling bins to the curb"
    frequency: "manual"
    assignees:
      - "john"
      - "jane"

  - name: "Wash Dishes"
    slug: "wash_dishes"
    description: "Wash and put away dishes from dinner"
    frequency: "daily"
    assignees:
      - "john"
      - "jane"
```

**Configuration Fields:**
- `name`: Display name of the chore (required)
- `slug`: Unique identifier for the chore, used in entity IDs (required, lowercase alphanumeric with hyphens/underscores)
- `description`: Description of what the chore involves (optional)
- `frequency`: How often the chore should be done - `daily`, `weekly`, `manual`, or `once` (required)
  - `daily`: Chore is automatically reset to Pending each day at `new_day_time` after being completed (must be requested at least once first)
  - `weekly`: Chore is automatically reset to Pending on `new_week_day` at `new_week_time` after being completed (must be requested at least once first)
  - `manual`: Chore is reset to Not Requested when `start_new_day` is called
  - `once`: One-off chore that is deleted entirely after completion when `start_new_day` is called (useful for temporary or ad-hoc tasks)
- `assignees`: List of Home Assistant usernames who can be assigned this chore (required, at least one)
- `points`: Default number of points awarded when the chore is completed (optional, default: 1, must be >= 0)
- `points_by_assignee`: Per-assignee point overrides, e.g. `{alice: 10, bob: 5}` (optional). An assignee not listed here earns `points` instead - useful for giving an older or younger kid a different reward for the same chore.
- `icon`: Material Design Icon for the chore (optional, default: `mdi:clipboard-list-outline`)
- `suggested_duration`: Suggested time to spend on the chore, in minutes (optional, 1-1440). Shown in the admin panel, pre-fills the timer when starting the chore there, and can be displayed on the chore card with `show_duration: true`.

The configuration file is automatically reloaded when changes are detected (checked every 5 seconds).

### Privileges Configuration

Privileges are rewards that can be earned by completing chores or managed manually. Each privilege creates a sensor at `sensor.simple_chore_privilege_{assignee}_{slug}` with state `Enabled`, `Disabled`, or `Temporarily Disabled`.

Example configuration:

```yaml
privileges:
  - name: "Screen Time"
    slug: "screen_time"
    icon: "mdi:television"
    behavior: "automatic"
    linked_chores:
      - "homework"
      - "clean_room"
    assignees:
      - "john"
      - "jane"

  - name: "Extra Dessert"
    slug: "extra_dessert"
    icon: "mdi:cupcake"
    behavior: "manual"
    assignees:
      - "john"
```

**Privilege Fields:**
- `name`: Display name of the privilege (required)
- `slug`: Unique identifier for the privilege, used in entity IDs (required, lowercase alphanumeric with hyphens/underscores)
- `icon`: Material Design Icon for the privilege (optional, default: `mdi:star`)
- `behavior`: How the privilege state is managed (required)
  - `automatic`: State is determined by linked chore completion - enabled when all linked chores are complete
  - `manual`: State is controlled via services only
- `linked_chores`: List of chore slugs that grant this privilege when completed (optional for `automatic` behavior). If omitted or empty, the privilege is enabled when ALL requested chores (pending or complete) for the assignee are complete.
- `assignees`: List of Home Assistant usernames who can earn this privilege (required, at least one)

The summary sensor for each assignee includes a `privileges` attribute containing all privileges with their current state and metadata.

## Admin Panel

Administrators get a "Chores" entry in the Home Assistant sidebar for full
management of chores, privileges, and categories - creating, editing,
renaming, and deleting any of them, marking chores complete/pending/active
(with an optional countdown timer),
enabling/disabling or temporarily blocking privileges, running
`reset_completed`/`start_new_day`/`finalize_by_category`, finalizing one
completed chore on demand, and tuning the Settings tab's auto-finalize
behavior and daily/weekly reset schedule - without needing to call services
by hand or edit the YAML file directly. The panel is registered with `require_admin=True`, so it's only
visible to, and only reachable by, Home Assistant administrators; everyone
else sees no change.

The panel's source lives in [frontend/](frontend/); see
[frontend/README.md](frontend/README.md) for how to build it.

## Dashboard Cards

The integration also registers six custom Lovelace cards, loaded
automatically on every dashboard (no resource to add by hand). Each one has
a GUI editor in the "Add Card" dialog, and none of them needs admin access to
view:

* `custom:simple-chores-history-card` - one assignee's recent chore activity.
* `custom:simple-chores-chore-card` - a single chore (`entity: sensor.simple_chore_<assignee>_<chore>`)
  as a large tappable tile with its icon, points, state, and - when active - a
  live countdown. By default a tap opens an options panel to complete the
  chore; add `timer_entity: timer.<helper>` and it also offers start,
  pause/resume, and stop, driving that timer helper alongside the chore. Set
  `show_duration: true` to show the chore's `suggested_duration`.
* `custom:simple-chores-chore-list-card` - every chore for one assignee
  (`assignee: <username>`), each rendered as a chore card with the same
  options. Completed chores fade out after `hide_completed_after` seconds
  (default 30), and Not Requested chores are hidden unless
  `show_not_requested: true`.
* `custom:simple-chores-active-chore-card` - the chore currently driving one
  assignee's timer (`assignee: <username>`, optionally `timer_entity:
  timer.<helper>`), drawn as a chore card with the same options. If several
  Active chores share the timer, only the one that started it most recently
  is shown; with none, it shows "No active chore".
* `custom:simple-chores-privilege-card` - manage one person's privileges
  (`assignee: <username>`) right from a dashboard. Each privilege shows
  whether they're Allowed, Not earned yet (with "2 of 3 chores done") or
  Blocked until a time. A modal handles blocking (preset durations or a
  custom one, plus an optional reason) and editing an active block (add or
  remove time, change the reason, unblock); manual privileges can be
  switched on and off from the card. Only administrators see those controls;
  other users see status only. Optional `title` (or `show_title:
  false` to hide it, e.g. under a regular heading card), and
  `privileges: [slug, ...]` to show only some of them.
* `custom:simple-chores-chore-admin-card` - request or reset one chore
  (`chore: <chore_slug>`). Lists everyone assigned to it with their status.
  Request puts it on their list (on a finished chore, this takes back the
  points it earned); Reset marks it not needed. There are no edit or delete
  controls, and only administrators see the buttons. Optional `title` and
  `show_title: false`.

The cards and their editors show people's Home Assistant display names, to
non-admins too; the YAML config still uses usernames.

See [frontend/README.md](frontend/README.md) for every card option and tap
action.

## Automation Examples

Daily and weekly chores reset themselves automatically (see "Automatic
daily/weekly reset" above) - no automation needed for those. Manual and
once chores still need something to call `start_new_day` on whatever
schedule you want. An example automation for this is provided in
`automations/start_new_day.yaml`, which calls the `start_new_day` service
at 2:00 AM each day to reset manual chores from Complete to Not Requested
and delete completed once chores.

You can copy this to your Home Assistant automations directory or use it as a reference for creating your own automations.

## Development

This integration is based on the [integration_blueprint template](https://github.com/ludeeus/integration_blueprint), Copyright (c) 2019 - 2025 Joakim Sørensen @ludeeus, also MIT licensed.

### Setup Development Environment

1. Clone this repository
2. Open in Visual Studio Code with devcontainer support
3. The devcontainer will automatically set up the development environment
4. Run `scripts/develop` to start Home Assistant with the integration loaded

### Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to contribute to this project.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Disclaimer

This entire integration was written by Claude Sonnet 4.5. I had no hand in it other than writing prompts. I write enough code in my day job that I'm happy supervising an agent in my downtime.