"""Sensor platform for simple_chores."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.entity import DeviceInfo
from homeassistant.helpers.restore_state import RestoreEntity

from .const import DOMAIN, LOGGER, SETTINGS_ENTITY_ID, sanitize_entity_id
from .data import HistoryStorage, PointsStorage
from .models import (
    OUTSTANDING_CHORE_STATES,
    CategoryConfig,
    ChoreConfig,
    ChoreState,
    PrivilegeBehavior,
    PrivilegeConfig,
    PrivilegeState,
    SettingsConfig,
    SimpleChoresConfig,
)

if TYPE_CHECKING:
    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant
    from homeassistant.helpers.entity_platform import AddEntitiesCallback

    from .config_loader import ConfigLoader


# We manage our own parallelism using asyncio.gather() in services.py
# Our async_update() is empty, so there's no I/O to limit
PARALLEL_UPDATES = 0


def _parse_datetime(value: Any) -> datetime | None:
    """Parse an ISO-8601 timestamp restored from a state attribute."""
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


async def _cancel_auto_finalize_timer(
    hass: HomeAssistant, entity_id: str, points_storage: PointsStorage
) -> None:
    """
    Cancel a chore sensor's pending auto-finalize timer and forget its tracking.

    services.py schedules the timer (see `_schedule_auto_finalize_at` there)
    when a chore is marked complete, keyed by entity_id in
    hass.data[DOMAIN]["auto_finalize_unsubs"], and persists when it happened
    via `points_storage.set_chore_completed_at`. A sensor being removed here
    (chore deleted, or unassigned from it) should never fire that timer, nor
    have a stale completion time picked up by a later catch-up pass.
    """
    unsubs = hass.data.get(DOMAIN, {}).get("auto_finalize_unsubs")
    unsub = unsubs.pop(entity_id, None) if unsubs else None
    if unsub:
        unsub()
    await points_storage.set_chore_completed_at(entity_id, None)
    await points_storage.set_chore_returns_at_reset(entity_id, returns=False)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,  # noqa: ARG001
    async_add_entities: AddEntitiesCallback,
) -> None:
    """
    Set up the sensor platform from a config entry.

    Args:
        hass: Home Assistant instance
        entry: Config entry
        async_add_entities: Callback to add entities

    """
    if DOMAIN not in hass.data:
        LOGGER.error("Simple Chores integration not loaded")
        return

    config_loader: ConfigLoader = hass.data[DOMAIN]["config_loader"]
    points_storage: PointsStorage | None = hass.data[DOMAIN].get("points_storage")

    # Create entity manager
    manager = ChoreSensorManager(
        hass, async_add_entities, config_loader, points_storage
    )
    await manager.async_setup()

    # Store sensors and points storage in hass.data for service access
    hass.data[DOMAIN]["sensors"] = manager.sensors
    hass.data[DOMAIN]["summary_sensors"] = manager.summary_sensors
    hass.data[DOMAIN]["privilege_sensors"] = manager.privilege_sensors
    hass.data[DOMAIN]["category_sensors"] = manager.category_sensors
    hass.data[DOMAIN]["settings_sensor"] = manager.settings_sensor
    hass.data[DOMAIN]["history_storage"] = manager.history_storage
    hass.data[DOMAIN]["sensor_manager"] = manager
    LOGGER.debug(
        "Stored %d chore sensors, %d summary sensors, %d privilege sensors, "
        "%d category sensors in hass.data (config entry setup)",
        len(manager.sensors),
        len(manager.summary_sensors),
        len(manager.privilege_sensors),
        len(manager.category_sensors),
    )

    # Register callback for config changes
    config_loader.register_callback(manager.async_config_changed)


async def async_setup_platform(
    hass: HomeAssistant,
    config: dict,  # noqa: ARG001
    async_add_entities: AddEntitiesCallback,
    discovery_info: dict | None = None,  # noqa: ARG001
) -> None:
    """
    Set up the sensor platform from YAML configuration.

    Args:
        hass: Home Assistant instance
        config: Platform configuration (unused)
        async_add_entities: Callback to add entities
        discovery_info: Discovery info (unused)

    """
    if DOMAIN not in hass.data:
        LOGGER.error("Simple Chores integration not loaded")
        return

    config_loader: ConfigLoader = hass.data[DOMAIN]["config_loader"]
    points_storage: PointsStorage | None = hass.data[DOMAIN].get("points_storage")

    # Create entity manager
    manager = ChoreSensorManager(
        hass, async_add_entities, config_loader, points_storage
    )
    await manager.async_setup()

    # Store sensors and points storage in hass.data for service access
    hass.data[DOMAIN]["sensors"] = manager.sensors
    hass.data[DOMAIN]["summary_sensors"] = manager.summary_sensors
    hass.data[DOMAIN]["privilege_sensors"] = manager.privilege_sensors
    hass.data[DOMAIN]["category_sensors"] = manager.category_sensors
    hass.data[DOMAIN]["settings_sensor"] = manager.settings_sensor
    hass.data[DOMAIN]["history_storage"] = manager.history_storage
    hass.data[DOMAIN]["sensor_manager"] = manager
    LOGGER.debug(
        "Stored %d chore sensors, %d summary sensors, %d privilege sensors, "
        "%d category sensors in hass.data (YAML setup)",
        len(manager.sensors),
        len(manager.summary_sensors),
        len(manager.privilege_sensors),
        len(manager.category_sensors),
    )

    # Register callback for config changes
    config_loader.register_callback(manager.async_config_changed)


class ChoreSensorManager:
    """Manages chore sensors based on configuration."""

    def __init__(
        self,
        hass: HomeAssistant,
        async_add_entities: AddEntitiesCallback,
        config_loader: ConfigLoader,
        points_storage: PointsStorage | None = None,
    ) -> None:
        """
        Initialize the sensor manager.

        Args:
            hass: Home Assistant instance
            async_add_entities: Callback to add entities
            config_loader: Configuration loader
            points_storage: Shared points storage (see __init__.py, which
                creates one up front so the sensor and number platforms -
                see number.py - use the same instance instead of racing to
                create their own). If omitted, a fresh one is created here.
                Either way, async_setup() below loads it - safe even if
                another platform is concurrently loading the same shared
                instance, since PointsStorage.async_load() is idempotent.

        """
        self.hass = hass
        self.async_add_entities = async_add_entities
        self.config_loader = config_loader
        self.sensors: dict[str, ChoreSensor] = {}
        self.summary_sensors: dict[str, ChoreSummarySensor] = {}  # type: ignore[name-defined]
        self.privilege_sensors: dict[str, PrivilegeSensor] = {}  # type: ignore[name-defined]
        self.category_sensors: dict[str, CategorySensor] = {}  # type: ignore[name-defined]
        self.settings_sensor: SettingsSensor | None = None
        self.points_storage = points_storage or PointsStorage(hass)
        self.history_storage = HistoryStorage(hass)

    async def async_setup(self) -> None:
        """Set up initial sensors from configuration."""
        await self.points_storage.async_load()
        await self.history_storage.async_load()
        config = self.config_loader.config
        await self._create_sensors_from_config(config)
        await self._create_privilege_sensors(config)
        await self._create_category_sensors(config)
        await self._create_summary_sensors(config)
        self._create_settings_sensor(config)

    async def async_config_changed(self, config: SimpleChoresConfig) -> None:
        """
        Handle configuration changes.

        Args:
            config: New configuration

        """
        LOGGER.debug("Config changed, updating sensors")
        await self._update_sensors_from_config(config)
        await self._update_privilege_sensors(config)
        await self._update_category_sensors(config)
        await self._update_summary_sensors(config)
        self._update_settings_sensor(config)

    def _create_settings_sensor(self, config: SimpleChoresConfig) -> None:
        """Create the singleton settings sensor from configuration."""
        self.settings_sensor = SettingsSensor(self.hass, config.settings)
        self.async_add_entities([self.settings_sensor])
        LOGGER.debug("Created settings sensor")

    def _update_settings_sensor(self, config: SimpleChoresConfig) -> None:
        """Refresh the singleton settings sensor with new configuration."""
        if self.settings_sensor is None:
            self._create_settings_sensor(config)
            return
        self.settings_sensor.update_settings(config.settings)

    async def _create_sensors_from_config(self, config: SimpleChoresConfig) -> None:
        """
        Create sensors from configuration.

        Args:
            config: Configuration to create sensors from

        """
        sensors_to_add = []

        for chore in config.chores:
            for assignee in chore.assignees:
                entity_id = (
                    f"{sanitize_entity_id(assignee)}_{sanitize_entity_id(chore.slug)}"
                )

                if entity_id not in self.sensors:
                    sensor = ChoreSensor(self.hass, chore, assignee)
                    self.sensors[entity_id] = sensor
                    sensors_to_add.append(sensor)
                    LOGGER.debug(
                        "Created sensor for chore %s, assignee %s",
                        chore.slug,
                        assignee,
                    )

        if sensors_to_add:
            self.async_add_entities(sensors_to_add)
            LOGGER.info("Added %d chore sensor(s)", len(sensors_to_add))

    async def _update_sensors_from_config(self, config: SimpleChoresConfig) -> None:
        """
        Update sensors based on new configuration.

        Args:
            config: New configuration

        """
        # Build set of expected entity IDs from config
        expected_entities = set()
        for chore in config.chores:
            for assignee in chore.assignees:
                expected_entities.add(
                    f"{sanitize_entity_id(assignee)}_{sanitize_entity_id(chore.slug)}"
                )

        # Remove sensors that are no longer in config
        sensors_to_remove = []
        for entity_id, sensor in self.sensors.items():
            if entity_id not in expected_entities:
                sensors_to_remove.append(entity_id)
                await _cancel_auto_finalize_timer(
                    self.hass, entity_id, self.points_storage
                )
                # Remove the entity - only if it's properly initialized
                if sensor.hass is not None and hasattr(sensor, "platform"):
                    try:
                        await sensor.async_remove()
                        LOGGER.debug("Removed sensor %s", entity_id)
                    except Exception as err:  # noqa: BLE001 - best-effort cleanup, don't abort the reconciliation loop
                        LOGGER.warning("Failed to remove sensor %s: %s", entity_id, err)
                else:
                    LOGGER.debug(
                        "Sensor %s not yet registered, skipping removal", entity_id
                    )

        for entity_id in sensors_to_remove:
            del self.sensors[entity_id]

        if sensors_to_remove:
            LOGGER.info("Removed %d chore sensor(s)", len(sensors_to_remove))

        # Update existing sensors and create new ones
        sensors_to_add = []
        for chore in config.chores:
            for assignee in chore.assignees:
                entity_id = (
                    f"{sanitize_entity_id(assignee)}_{sanitize_entity_id(chore.slug)}"
                )

                if entity_id in self.sensors:
                    # Update existing sensor
                    sensor = self.sensors[entity_id]
                    sensor.update_chore_config(chore)
                    LOGGER.debug("Updated sensor %s", entity_id)
                else:
                    # Create new sensor
                    sensor = ChoreSensor(self.hass, chore, assignee)
                    self.sensors[entity_id] = sensor
                    sensors_to_add.append(sensor)
                    LOGGER.debug("Created sensor %s", entity_id)

        if sensors_to_add:
            self.async_add_entities(sensors_to_add)
            LOGGER.info("Added %d chore sensor(s)", len(sensors_to_add))

    async def _create_summary_sensors(self, config: SimpleChoresConfig) -> None:
        """
        Create summary sensors for each assignee.

        Args:
            config: Configuration to create summary sensors from

        """
        # Get unique assignees
        assignees = set()
        for chore in config.chores:
            assignees.update(chore.assignees)

        summary_sensors_to_add = []
        for assignee in assignees:
            sanitized_assignee = sanitize_entity_id(assignee)
            if sanitized_assignee not in self.summary_sensors:
                summary_sensor = ChoreSummarySensor(self.hass, assignee, self)
                self.summary_sensors[sanitized_assignee] = summary_sensor
                summary_sensors_to_add.append(summary_sensor)
                LOGGER.debug("Created summary sensor for assignee %s", assignee)

        if summary_sensors_to_add:
            self.async_add_entities(summary_sensors_to_add)
            LOGGER.info("Added %d summary sensor(s)", len(summary_sensors_to_add))

    async def _update_summary_sensors(self, config: SimpleChoresConfig) -> None:
        """
        Update summary sensors based on new configuration.

        Args:
            config: New configuration

        """
        # Get unique assignees from new config
        assignees = set()
        for chore in config.chores:
            assignees.update(chore.assignees)
        sanitized_assignees = {sanitize_entity_id(assignee) for assignee in assignees}

        # Remove summary sensors for assignees no longer in config
        summary_sensors_to_remove = []
        for sanitized_assignee, sensor in list(self.summary_sensors.items()):
            if sanitized_assignee not in sanitized_assignees:
                summary_sensors_to_remove.append(sanitized_assignee)
                if sensor.hass is not None and hasattr(sensor, "platform"):
                    try:
                        await sensor.async_remove()
                        LOGGER.debug(
                            "Removed summary sensor for %s", sanitized_assignee
                        )
                    except Exception as err:  # noqa: BLE001 - best-effort cleanup, don't abort the reconciliation loop
                        LOGGER.warning(
                            "Failed to remove summary sensor %s: %s",
                            sanitized_assignee,
                            err,
                        )

        for sanitized_assignee in summary_sensors_to_remove:
            del self.summary_sensors[sanitized_assignee]

        if summary_sensors_to_remove:
            LOGGER.info("Removed %d summary sensor(s)", len(summary_sensors_to_remove))

        # Create new summary sensors for new assignees
        summary_sensors_to_add = []
        for assignee in assignees:
            sanitized_assignee = sanitize_entity_id(assignee)
            if sanitized_assignee not in self.summary_sensors:
                summary_sensor = ChoreSummarySensor(self.hass, assignee, self)
                self.summary_sensors[sanitized_assignee] = summary_sensor
                summary_sensors_to_add.append(summary_sensor)
                LOGGER.debug("Created summary sensor for assignee %s", assignee)

        if summary_sensors_to_add:
            self.async_add_entities(summary_sensors_to_add)
            LOGGER.info("Added %d summary sensor(s)", len(summary_sensors_to_add))

        # Update all existing summary sensors - batch updates for consistency
        if self.summary_sensors:
            update_tasks = [
                summary_sensor.async_update_ha_state(force_refresh=True)
                for summary_sensor in self.summary_sensors.values()
            ]
            if update_tasks:
                await asyncio.gather(*update_tasks)

    async def _create_privilege_sensors(self, config: SimpleChoresConfig) -> None:
        """
        Create privilege sensors from configuration.

        Args:
            config: Configuration to create sensors from

        """
        sensors_to_add = []

        for privilege in config.privileges:
            for assignee in privilege.assignees:
                sanitized_assignee = sanitize_entity_id(assignee)
                sanitized_slug = sanitize_entity_id(privilege.slug)
                entity_id = f"{sanitized_assignee}_{sanitized_slug}"

                if entity_id not in self.privilege_sensors:
                    sensor = PrivilegeSensor(self.hass, privilege, assignee, self)
                    self.privilege_sensors[entity_id] = sensor
                    sensors_to_add.append(sensor)
                    LOGGER.debug(
                        "Created privilege sensor for privilege %s, assignee %s",
                        privilege.slug,
                        assignee,
                    )

        if sensors_to_add:
            self.async_add_entities(sensors_to_add)
            LOGGER.info("Added %d privilege sensor(s)", len(sensors_to_add))

    async def _update_privilege_sensors(self, config: SimpleChoresConfig) -> None:
        """
        Update privilege sensors based on new configuration.

        Args:
            config: New configuration

        """
        # Build set of expected entity IDs from config
        expected_entities = set()
        for privilege in config.privileges:
            for assignee in privilege.assignees:
                expected_entities.add(
                    f"{sanitize_entity_id(assignee)}_{sanitize_entity_id(privilege.slug)}"
                )

        # Remove sensors that are no longer in config
        sensors_to_remove = []
        for entity_id, sensor in self.privilege_sensors.items():
            if entity_id not in expected_entities:
                sensors_to_remove.append(entity_id)
                if sensor.hass is not None and hasattr(sensor, "platform"):
                    try:
                        await sensor.async_remove()
                        LOGGER.debug("Removed privilege sensor %s", entity_id)
                    except Exception as err:  # noqa: BLE001 - best-effort cleanup, don't abort the reconciliation loop
                        LOGGER.warning(
                            "Failed to remove privilege sensor %s: %s", entity_id, err
                        )
                else:
                    LOGGER.debug(
                        "Privilege sensor %s not yet registered, skipping removal",
                        entity_id,
                    )

        for entity_id in sensors_to_remove:
            del self.privilege_sensors[entity_id]

        if sensors_to_remove:
            LOGGER.info("Removed %d privilege sensor(s)", len(sensors_to_remove))

        # Update existing sensors and create new ones
        sensors_to_add = []
        for privilege in config.privileges:
            for assignee in privilege.assignees:
                sanitized_assignee = sanitize_entity_id(assignee)
                sanitized_slug = sanitize_entity_id(privilege.slug)
                entity_id = f"{sanitized_assignee}_{sanitized_slug}"

                if entity_id in self.privilege_sensors:
                    # Update existing sensor
                    sensor = self.privilege_sensors[entity_id]
                    sensor.update_privilege_config(privilege)
                    LOGGER.debug("Updated privilege sensor %s", entity_id)
                else:
                    # Create new sensor
                    sensor = PrivilegeSensor(self.hass, privilege, assignee, self)
                    self.privilege_sensors[entity_id] = sensor
                    sensors_to_add.append(sensor)
                    LOGGER.debug("Created privilege sensor %s", entity_id)

        if sensors_to_add:
            self.async_add_entities(sensors_to_add)
            LOGGER.info("Added %d privilege sensor(s)", len(sensors_to_add))

    async def _create_category_sensors(self, config: SimpleChoresConfig) -> None:
        """
        Create category sensors from configuration.

        Args:
            config: Configuration to create sensors from

        """
        sensors_to_add = []

        for category in config.categories:
            sanitized_slug = sanitize_entity_id(category.slug)

            if sanitized_slug not in self.category_sensors:
                sensor = CategorySensor(self.hass, category, self)
                self.category_sensors[sanitized_slug] = sensor
                sensors_to_add.append(sensor)
                LOGGER.debug("Created category sensor for category %s", category.slug)

        if sensors_to_add:
            self.async_add_entities(sensors_to_add)
            LOGGER.info("Added %d category sensor(s)", len(sensors_to_add))

    async def _update_category_sensors(self, config: SimpleChoresConfig) -> None:
        """
        Update category sensors based on new configuration.

        A category sensor's count of chores is recomputed live from
        `self.sensors`, so every existing sensor is force-refreshed here too -
        not just ones whose own CategoryConfig changed - in case a chore's
        category assignment changed instead.

        Args:
            config: New configuration

        """
        # Build set of expected entity IDs from config
        expected_slugs = {
            sanitize_entity_id(category.slug) for category in config.categories
        }

        # Remove sensors that are no longer in config
        sensors_to_remove = []
        for sanitized_slug, sensor in self.category_sensors.items():
            if sanitized_slug not in expected_slugs:
                sensors_to_remove.append(sanitized_slug)
                if sensor.hass is not None and hasattr(sensor, "platform"):
                    try:
                        await sensor.async_remove()
                        LOGGER.debug("Removed category sensor %s", sanitized_slug)
                    except Exception as err:  # noqa: BLE001 - best-effort cleanup, don't abort the reconciliation loop
                        LOGGER.warning(
                            "Failed to remove category sensor %s: %s",
                            sanitized_slug,
                            err,
                        )
                else:
                    LOGGER.debug(
                        "Category sensor %s not yet registered, skipping removal",
                        sanitized_slug,
                    )

        for sanitized_slug in sensors_to_remove:
            del self.category_sensors[sanitized_slug]

        if sensors_to_remove:
            LOGGER.info("Removed %d category sensor(s)", len(sensors_to_remove))

        # Update existing sensors and create new ones
        sensors_to_add = []
        for category in config.categories:
            sanitized_slug = sanitize_entity_id(category.slug)

            if sanitized_slug in self.category_sensors:
                self.category_sensors[sanitized_slug].update_category_config(category)
                LOGGER.debug("Updated category sensor %s", sanitized_slug)
            else:
                sensor = CategorySensor(self.hass, category, self)
                self.category_sensors[sanitized_slug] = sensor
                sensors_to_add.append(sensor)
                LOGGER.debug("Created category sensor %s", sanitized_slug)

        if sensors_to_add:
            self.async_add_entities(sensors_to_add)
            LOGGER.info("Added %d category sensor(s)", len(sensors_to_add))

        # Refresh every category sensor's chore count, since a chore's own
        # category assignment (not just the category list itself) may have
        # changed.
        if self.category_sensors:
            update_tasks = [
                sensor.async_update_ha_state(force_refresh=True)
                for sensor in self.category_sensors.values()
            ]
            await asyncio.gather(*update_tasks)


class ChoreSensor(RestoreEntity, SensorEntity):
    """Sensor representing a chore for a specific assignee."""

    _attr_has_entity_name = False
    _attr_should_poll = False

    def __init__(
        self,
        hass: HomeAssistant,
        chore: ChoreConfig,
        assignee: str,
    ) -> None:
        """
        Initialize the chore sensor.

        Args:
            hass: Home Assistant instance
            chore: Chore configuration
            assignee: Username of the assignee

        """
        self.hass = hass
        self._chore = chore
        self._assignee = assignee
        sanitized_assignee = sanitize_entity_id(assignee)
        sanitized_slug = sanitize_entity_id(chore.slug)
        self._attr_unique_id = f"{DOMAIN}_{sanitized_assignee}_{sanitized_slug}"
        self._attr_name = f"{chore.name} - {assignee}"

        # Set entity ID to match requirements: sensor.simple_chore_{assignee}_{slug}
        self.entity_id = f"sensor.simple_chore_{sanitized_assignee}_{sanitized_slug}"

        # Use chore-specific icon
        self._attr_icon = chore.icon

        # Set device info to group all chores for this person
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, assignee)},
            name=f"{assignee.title()} - Chores",
            manufacturer="Simple Chores",
            model="Chore Tracker",
            entry_type=dr.DeviceEntryType.SERVICE,
            suggested_area="Household",
        )

        # Initialize state - will be restored in async_added_to_hass if available
        self._attr_native_value = ChoreState.NOT_REQUESTED.value

        # While Active: when the assignee started, and (optionally) when their
        # timer runs out - or, while that timer is paused, how much of it was
        # left. All are cleared whenever the chore leaves Active.
        self._active_since: datetime | None = None
        self._timer_ends_at: datetime | None = None
        self._timer_paused_remaining: timedelta | None = None
        # The HA timer helper (timer.*) running alongside this Active chore,
        # if the UI that started it linked one. Cancelling that helper moves
        # the chore back to Pending (see services.async_setup_timer_listener).
        self._timer_entity: str | None = None
        # When this chore last (re)started or (re)linked a timer - a built-in
        # one (timer_minutes) or a helper (timer_entity). Several Active
        # chores can be linked to the same helper; the one with the latest
        # timer_started_at is the chore currently driving it.
        self._timer_started_at: datetime | None = None

    async def async_added_to_hass(self) -> None:
        """Restore previous state when entity is added to hass."""
        await super().async_added_to_hass()

        # Restore state from previous session
        last_state = await self.async_get_last_state()
        if last_state is not None and last_state.state in [
            state.value for state in ChoreState
        ]:
            self._attr_native_value = last_state.state
            if last_state.state == ChoreState.ACTIVE.value:
                self._active_since = _parse_datetime(
                    last_state.attributes.get("active_since")
                ) or datetime.now(UTC)
                self._timer_ends_at = _parse_datetime(
                    last_state.attributes.get("timer_ends_at")
                )
                paused = last_state.attributes.get("timer_paused_remaining")
                if isinstance(paused, (int, float)) and paused >= 0:
                    self._timer_paused_remaining = timedelta(seconds=paused)
                timer_entity = last_state.attributes.get("timer_entity")
                if isinstance(timer_entity, str) and timer_entity:
                    self._timer_entity = timer_entity
                self._timer_started_at = _parse_datetime(
                    last_state.attributes.get("timer_started_at")
                )
            LOGGER.debug(
                "Restored state for %s: %s",
                self.entity_id,
                last_state.state,
            )

    @property
    def chore(self) -> ChoreConfig:
        """
        Return the chore configuration.

        Returns:
            ChoreConfig: The chore configuration

        """
        return self._chore

    @property
    def assignee(self) -> str:
        """
        Return the assignee username.

        Returns:
            str: The assignee username

        """
        return self._assignee

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """
        Return the state attributes.

        Returns:
            Dictionary of state attributes

        """
        return {
            "chore_name": self._chore.name,
            "chore_slug": self._chore.slug,
            "description": self._chore.description,
            "frequency": self._chore.frequency.value,
            "assignee": self._assignee,
            "all_assignees": self._chore.assignees,
            "icon": self._chore.icon,
            # This assignee's resolved points (honors points_by_assignee);
            # default_points is the chore's shared/default value, so the
            # admin panel can tell an override apart from the default.
            "points": self._chore.points_for(self._assignee),
            "default_points": self._chore.points,
            "category": self._chore.category,
            "suggested_duration": self._chore.suggested_duration,
            "active_since": (
                self._active_since.isoformat() if self._active_since else None
            ),
            "timer_ends_at": (
                self._timer_ends_at.isoformat() if self._timer_ends_at else None
            ),
            # Seconds left on a paused timer (timer_ends_at is null meanwhile).
            "timer_paused_remaining": (
                int(self._timer_paused_remaining.total_seconds())
                if self._timer_paused_remaining is not None
                else None
            ),
            "timer_entity": self._timer_entity,
            "timer_started_at": (
                self._timer_started_at.isoformat() if self._timer_started_at else None
            ),
        }

    @property
    def active_since(self) -> datetime | None:
        """When the chore most recently became Active, if it is Active."""
        return self._active_since

    @property
    def timer_ends_at(self) -> datetime | None:
        """When the Active chore's timer runs out, if one was set."""
        return self._timer_ends_at

    @property
    def timer_paused_remaining(self) -> timedelta | None:
        """Time left on the Active chore's timer while it's paused, else None."""
        return self._timer_paused_remaining

    @property
    def timer_entity(self) -> str | None:
        """The HA timer helper linked to this Active chore, if any."""
        return self._timer_entity

    @property
    def timer_started_at(self) -> datetime | None:
        """When this Active chore last (re)started or linked a timer, if ever."""
        return self._timer_started_at

    def pause_timer(self) -> bool:
        """
        Pause a running timer, remembering how much of it is left.

        Returns:
            True if a running timer was paused; False if there was none.

        """
        if (
            self._attr_native_value != ChoreState.ACTIVE.value
            or self._timer_ends_at is None
        ):
            return False
        remaining = self._timer_ends_at - datetime.now(UTC)
        self._timer_paused_remaining = max(remaining, timedelta(0))
        self._timer_ends_at = None
        return True

    def resume_timer(self) -> bool:
        """
        Resume a paused timer for the time it had left.

        Returns:
            True if a paused timer was resumed; False if there was none.

        """
        if (
            self._attr_native_value != ChoreState.ACTIVE.value
            or self._timer_paused_remaining is None
        ):
            return False
        self._timer_ends_at = datetime.now(UTC) + self._timer_paused_remaining
        self._timer_paused_remaining = None
        return True

    def start_activity(
        self, timer_minutes: int | None = None, timer_entity: str | None = None
    ) -> None:
        """
        Mark the chore Active, starting (or continuing) its activity clock.

        Re-activating a chore that is already Active keeps its original start
        time; passing `timer_minutes` (re)starts the timer from now, while
        omitting it leaves any existing timer alone. Likewise `timer_entity`
        links (or re-links) an HA timer helper, and omitting it keeps any
        existing link.

        Args:
            timer_minutes: Optional length of the timer, in minutes
            timer_entity: Optional HA timer helper (timer.*) whose
                cancellation should move the chore back to Pending

        """
        now = datetime.now(UTC)
        if self._attr_native_value != ChoreState.ACTIVE.value:
            self._attr_native_value = ChoreState.ACTIVE.value
            self._active_since = now
            self._timer_ends_at = None
            self._timer_paused_remaining = None
            self._timer_entity = None
            self._timer_started_at = None
        if timer_entity:
            self._timer_entity = timer_entity
        if timer_minutes:
            self._timer_ends_at = now + timedelta(minutes=timer_minutes)
            self._timer_paused_remaining = None
        if timer_entity or timer_minutes:
            self._timer_started_at = now

    def get_state(self) -> str:
        """
        Get the current state value.

        Returns:
            str: The current state value

        """
        return self._attr_native_value

    def set_state(self, state: str) -> None:
        """
        Set the state value.

        Args:
            state: The new state value

        """
        if state == ChoreState.ACTIVE.value:
            self.start_activity()
            return
        self._attr_native_value = state
        self._active_since = None
        self._timer_ends_at = None
        self._timer_paused_remaining = None
        self._timer_entity = None
        self._timer_started_at = None

    def update_chore_config(self, chore: ChoreConfig) -> None:
        """
        Update the chore configuration.

        Args:
            chore: New chore configuration

        """
        self._chore = chore
        self._attr_name = f"{chore.name} - {self._assignee}"
        self._attr_icon = chore.icon
        self.async_write_ha_state()


class ChoreSummarySensor(SensorEntity):
    """Summary sensor showing pending chore count for an assignee."""

    _attr_has_entity_name = False
    _attr_should_poll = False
    _attr_native_unit_of_measurement = "chores"
    _attr_icon = "mdi:format-list-checks"

    def __init__(
        self,
        hass: HomeAssistant,
        assignee: str,
        manager: ChoreSensorManager,
    ) -> None:
        """
        Initialize the summary sensor.

        Args:
            hass: Home Assistant instance
            assignee: Username of the assignee
            manager: Sensor manager to access chore sensors

        """
        self.hass = hass
        self._assignee = assignee
        self._manager = manager
        sanitized_assignee = sanitize_entity_id(assignee)
        self._attr_unique_id = f"{DOMAIN}_meta_{sanitized_assignee}_summary"
        self._attr_name = "Summary"

        # Set entity ID
        self.entity_id = f"sensor.simple_chore_meta_{sanitized_assignee}_summary"

        # Set device info to group with other chores for this person
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, assignee)},
            name=f"{assignee.title()} - Chores",
            manufacturer="Simple Chores",
            model="Chore Tracker",
            entry_type=dr.DeviceEntryType.SERVICE,
            suggested_area="Household",
        )

        # Initialize cached values with defaults
        # These will be updated by async_update()
        self._pending_count = 0
        self._cached_attributes = {
            "assignee": self._assignee,
            "pending_chores": [],
            "active_chores": [],
            "complete_chores": [],
            "not_requested_chores": [],
            "all_chores": [],
            "total_chores": 0,
            "total_pending": 0,
            "total_active": 0,
            "total_complete": 0,
            "total_chores_today": 0,
            "total_points": 0,
            "points_earned": 0,
            "points_missed": 0,
            "points_possible": 0,
            "total_suggested_duration": 0,
            "privileges": [],
        }

    async def async_added_to_hass(self) -> None:
        """Populate the cache with initial data when the entity is added to hass."""
        await super().async_added_to_hass()
        LOGGER.debug(
            "Summary sensor for %s added to Home Assistant, initializing cache",
            self._assignee,
        )
        await self.async_update()

    async def async_update(self) -> None:
        """
        Update the sensor by computing current values from chore sensors.

        This follows the standard Home Assistant pattern:
        - Compute/fetch data here
        - Cache it in instance variables
        - Properties return the cached values
        """
        pending_entities = []
        active_entities = []
        complete_entities = []
        not_requested_entities = []
        pending_count = 0
        pending_points = 0
        # Sum of suggested_duration (minutes) for pending + active chores;
        # chores without a suggested duration contribute nothing.
        pending_duration = 0

        for entity_id, sensor in self._manager.sensors.items():
            if sanitize_entity_id(sensor.assignee) == sanitize_entity_id(
                self._assignee
            ):
                full_entity_id = f"sensor.simple_chore_{entity_id}"
                # Read from _attr_native_value directly to get the most current state.
                # This ensures we see updates immediately, even before the state
                # machine updates.
                current_state = sensor._attr_native_value

                if current_state in OUTSTANDING_CHORE_STATES:
                    # Active chores are still outstanding, so they count
                    # towards the pending total/points, but are also listed
                    # separately so dashboards can highlight them.
                    if current_state == ChoreState.ACTIVE.value:
                        active_entities.append(full_entity_id)
                    pending_entities.append(full_entity_id)
                    pending_count += 1
                    pending_points += sensor.chore.points_for(sensor.assignee)
                    pending_duration += sensor.chore.suggested_duration or 0
                elif current_state == ChoreState.COMPLETE.value:
                    complete_entities.append(full_entity_id)
                elif current_state == ChoreState.NOT_REQUESTED.value:
                    not_requested_entities.append(full_entity_id)

        all_entities = pending_entities + complete_entities + not_requested_entities

        # Get points data
        total_points = self._manager.points_storage.get_points(self._assignee)
        points_earned = self._manager.points_storage.get_points_earned(self._assignee)
        points_missed = self._manager.points_storage.get_points_missed(self._assignee)
        points_possible = points_earned + points_missed + pending_points

        # Build privileges list (entity IDs only, matching chore list pattern)
        privileges_list = []
        for entity_id, priv_sensor in self._manager.privilege_sensors.items():
            if sanitize_entity_id(priv_sensor.assignee) == sanitize_entity_id(
                self._assignee
            ):
                full_entity_id = f"sensor.simple_chore_privilege_{entity_id}"
                privileges_list.append(full_entity_id)

        # Cache the computed values
        self._pending_count = pending_count
        self._cached_attributes = {
            "assignee": self._assignee,
            "pending_chores": pending_entities,
            "active_chores": active_entities,
            "complete_chores": complete_entities,
            "not_requested_chores": not_requested_entities,
            "all_chores": all_entities,
            "total_chores": len(all_entities),
            "total_pending": pending_count,
            "total_active": len(active_entities),
            "total_complete": len(complete_entities),
            "total_chores_today": pending_count + len(complete_entities),
            "total_points": total_points,
            "points_earned": points_earned,
            "points_missed": points_missed,
            "points_possible": points_possible,
            "total_suggested_duration": pending_duration,
            "privileges": privileges_list,
        }

        LOGGER.debug(
            "Summary sensor updated for %s: %d pending, %d complete, %d not_requested, "
            "points(total=%d, earned=%d, missed=%d, possible=%d)",
            self._assignee,
            pending_count,
            len(complete_entities),
            len(not_requested_entities),
            total_points,
            points_earned,
            points_missed,
            points_possible,
        )

    @property
    def native_value(self) -> int:
        """
        Return the number of pending chores.

        Returns:
            Count of pending chores for this assignee (from cached value)

        """
        return self._pending_count

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """
        Return the state attributes.

        Returns:
            Dictionary of state attributes (from cached values)

        """
        return self._cached_attributes


class PrivilegeSensor(RestoreEntity, SensorEntity):
    """Sensor representing a privilege for a specific assignee."""

    _attr_has_entity_name = False
    _attr_should_poll = False

    def __init__(
        self,
        hass: HomeAssistant,
        privilege: PrivilegeConfig,
        assignee: str,
        manager: ChoreSensorManager,
    ) -> None:
        """
        Initialize the privilege sensor.

        Args:
            hass: Home Assistant instance
            privilege: Privilege configuration
            assignee: Username of the assignee
            manager: Sensor manager to access chore sensors and storage

        """
        self.hass = hass
        self._privilege = privilege
        self._assignee = assignee
        self._manager = manager
        sanitized_assignee = sanitize_entity_id(assignee)
        sanitized_slug = sanitize_entity_id(privilege.slug)
        self._attr_unique_id = (
            f"{DOMAIN}_privilege_{sanitized_assignee}_{sanitized_slug}"
        )
        self._attr_name = f"{privilege.name} - {assignee}"

        # Set entity ID: sensor.simple_chore_privilege_{assignee}_{slug}
        self.entity_id = (
            f"sensor.simple_chore_privilege_{sanitized_assignee}_{sanitized_slug}"
        )

        # Use privilege-specific icon
        self._attr_icon = privilege.icon

        # Set device info to group all privileges/chores for this person
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, assignee)},
            name=f"{assignee.title()} - Chores",
            manufacturer="Simple Chores",
            model="Chore Tracker",
            entry_type=dr.DeviceEntryType.SERVICE,
            suggested_area="Household",
        )

        # Initialize state - will be restored/computed in async_added_to_hass
        self._attr_native_value = PrivilegeState.DISABLED.value
        self._disable_until: datetime | None = None
        self._pre_block_state: str | None = None
        self._disable_reason: str | None = None

    async def async_added_to_hass(self) -> None:
        """Restore previous state when entity is added to hass."""
        await super().async_added_to_hass()

        # Restore state from storage
        stored_state = self._manager.points_storage.get_privilege_state(
            self._assignee, self._privilege.slug
        )
        if stored_state in [
            PrivilegeState.ENABLED.value,
            PrivilegeState.DISABLED.value,
            PrivilegeState.TEMPORARILY_DISABLED.value,
        ]:
            self._attr_native_value = stored_state
            LOGGER.debug(
                "Restored privilege state for %s: %s",
                self.entity_id,
                stored_state,
            )

        # Restore temporary disable end time and the state to restore once it
        # ends (manual privileges only - see _check_and_update_state)
        self._disable_until = self._manager.points_storage.get_privilege_disable_until(
            self._assignee, self._privilege.slug
        )
        self._pre_block_state = (
            self._manager.points_storage.get_privilege_pre_block_state(
                self._assignee, self._privilege.slug
            )
        )
        self._disable_reason = (
            self._manager.points_storage.get_privilege_disable_reason(
                self._assignee, self._privilege.slug
            )
        )

        # Check if temporary disable has expired
        if (
            self._attr_native_value == PrivilegeState.TEMPORARILY_DISABLED.value
            and self._disable_until
            and datetime.now(UTC) >= self._disable_until
        ):
            # Expired, transition back based on behavior
            await self._check_and_update_state()

    @property
    def privilege(self) -> PrivilegeConfig:
        """Return the privilege configuration."""
        return self._privilege

    @property
    def assignee(self) -> str:
        """Return the assignee username."""
        return self._assignee

    @property
    def disable_until(self) -> datetime | None:
        """Return the temporary disable end time."""
        return self._disable_until

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the state attributes."""
        attrs = {
            "privilege_name": self._privilege.name,
            "privilege_slug": self._privilege.slug,
            "assignee": self._assignee,
            "behavior": self._privilege.behavior.value,
            "linked_chores": self._privilege.linked_chores,
            "icon": self._privilege.icon,
        }
        if self._disable_until:
            attrs["disable_until"] = self._disable_until.isoformat()
        if self._disable_reason:
            attrs["disable_reason"] = self._disable_reason
        return attrs

    def get_state(self) -> str:
        """Get the current state value."""
        return self._attr_native_value

    def set_state(self, state: str) -> None:
        """Set the state value."""
        self._attr_native_value = state

    async def _record_history(
        self,
        action: str,
        *,
        reason: str | None = None,
        duration_minutes: int | None = None,
    ) -> None:
        """Append a privilege state-change entry to the audit log."""
        points_storage = self._manager.points_storage
        await self._manager.history_storage.async_add_entry(
            action=action,
            chore_slug=self._privilege.slug,
            chore_name=self._privilege.name,
            category=None,
            assignee=self._assignee,
            points_delta=0,
            points_total=points_storage.get_points(self._assignee),
            points_missed=0,
            missed_total=points_storage.get_points_missed(self._assignee),
            reason=reason,
            duration_minutes=duration_minutes,
        )

    def update_privilege_config(self, privilege: PrivilegeConfig) -> None:
        """Update the privilege configuration."""
        self._privilege = privilege
        self._attr_name = f"{privilege.name} - {self._assignee}"
        self._attr_icon = privilege.icon
        self.async_write_ha_state()

    def _are_linked_chores_complete(self) -> bool:
        """
        Check if all linked chores are complete for this assignee.

        If linked_chores is empty, checks that this assignee has no chore
        currently Pending. That's true both when every chore they've been
        asked to do today is already Complete, and when nothing has been
        requested of them at all (or auto-finalize has since reset their
        completed chores back to Not Requested) - in either case there's
        nothing outstanding, so the privilege should be granted rather than
        waiting on a chore that was never asked for.
        """
        if not self._privilege.linked_chores:
            for sensor in self._manager.sensors.values():
                if sanitize_entity_id(sensor.assignee) != sanitize_entity_id(
                    self._assignee
                ):
                    continue
                if sensor.get_state() in OUTSTANDING_CHORE_STATES:
                    return False
            return True

        for chore_slug in self._privilege.linked_chores:
            sensor_id = (
                f"{sanitize_entity_id(self._assignee)}_{sanitize_entity_id(chore_slug)}"
            )
            sensor = self._manager.sensors.get(sensor_id)
            if not sensor:
                # Not every linked chore is assigned to every assignee of the
                # privilege (e.g. a shared privilege listing chores split
                # across siblings) - a chore that was never asked of this
                # person can't count against them, so skip it rather than
                # block the privilege on something they were never asked to
                # do.
                LOGGER.debug(
                    "Linked chore '%s' isn't assigned to %s - skipping for '%s'",
                    chore_slug,
                    self._assignee,
                    self._privilege.slug,
                )
                continue
            if sensor.get_state() != ChoreState.COMPLETE.value:
                return False
        return True

    async def _check_and_update_state(self) -> None:
        """
        Re-evaluate the privilege's state.

        For automatic privileges this recomputes the state from linked
        chores. Either behavior can also be temporarily disabled; once that
        expires, automatic privileges fall through to the chore-based
        evaluation below, while manual privileges - which have no such
        evaluation - are restored to whatever state they were in right
        before the temporary disable started (see async_temporarily_disable).
        """
        if self._attr_native_value == PrivilegeState.TEMPORARILY_DISABLED.value:
            if self._disable_until and datetime.now(UTC) < self._disable_until:
                # Still temporarily disabled
                return
            # Expired, clear the disable time and its justification
            self._disable_until = None
            await self._manager.points_storage.set_privilege_disable_until(
                self._assignee, self._privilege.slug, None
            )
            self._disable_reason = None
            await self._manager.points_storage.set_privilege_disable_reason(
                self._assignee, self._privilege.slug, None
            )

            if self._privilege.behavior != PrivilegeBehavior.AUTOMATIC:
                restored_state = self._pre_block_state or PrivilegeState.DISABLED.value
                self._pre_block_state = None
                await self._manager.points_storage.set_privilege_pre_block_state(
                    self._assignee, self._privilege.slug, None
                )
                if self._attr_native_value != restored_state:
                    self._attr_native_value = restored_state
                    await self._manager.points_storage.set_privilege_state(
                        self._assignee, self._privilege.slug, restored_state
                    )
                    await self._record_history(
                        "privilege_enabled"
                        if restored_state == PrivilegeState.ENABLED.value
                        else "privilege_disabled"
                    )
                    LOGGER.info(
                        "Privilege '%s' temporary disable for %s ended, restored to %s",
                        self._privilege.name,
                        self._assignee,
                        restored_state,
                    )
                return
        elif self._privilege.behavior != PrivilegeBehavior.AUTOMATIC:
            return

        # Determine new state based on linked chores
        if self._are_linked_chores_complete():
            new_state = PrivilegeState.ENABLED.value
        else:
            new_state = PrivilegeState.DISABLED.value

        if self._attr_native_value != new_state:
            self._attr_native_value = new_state
            await self._manager.points_storage.set_privilege_state(
                self._assignee, self._privilege.slug, new_state
            )
            await self._record_history(
                "privilege_enabled"
                if new_state == PrivilegeState.ENABLED.value
                else "privilege_disabled"
            )
            LOGGER.info(
                "Privilege '%s' for %s automatically changed to %s",
                self._privilege.name,
                self._assignee,
                new_state,
            )

    async def async_enable(self) -> None:
        """Enable the privilege (manual action)."""
        # Clear any temporary disable - a manual override supersedes it
        self._disable_until = None
        await self._manager.points_storage.set_privilege_disable_until(
            self._assignee, self._privilege.slug, None
        )
        self._pre_block_state = None
        await self._manager.points_storage.set_privilege_pre_block_state(
            self._assignee, self._privilege.slug, None
        )
        self._disable_reason = None
        await self._manager.points_storage.set_privilege_disable_reason(
            self._assignee, self._privilege.slug, None
        )

        self._attr_native_value = PrivilegeState.ENABLED.value
        await self._manager.points_storage.set_privilege_state(
            self._assignee, self._privilege.slug, PrivilegeState.ENABLED.value
        )
        await self._record_history("privilege_enabled")
        LOGGER.info(
            "Privilege '%s' manually enabled for %s",
            self._privilege.name,
            self._assignee,
        )

    async def async_disable(self) -> None:
        """Disable the privilege (manual action)."""
        # Clear any temporary disable - a manual override supersedes it
        self._disable_until = None
        await self._manager.points_storage.set_privilege_disable_until(
            self._assignee, self._privilege.slug, None
        )
        self._pre_block_state = None
        await self._manager.points_storage.set_privilege_pre_block_state(
            self._assignee, self._privilege.slug, None
        )
        self._disable_reason = None
        await self._manager.points_storage.set_privilege_disable_reason(
            self._assignee, self._privilege.slug, None
        )

        self._attr_native_value = PrivilegeState.DISABLED.value
        await self._manager.points_storage.set_privilege_state(
            self._assignee, self._privilege.slug, PrivilegeState.DISABLED.value
        )
        await self._record_history("privilege_disabled")
        LOGGER.info(
            "Privilege '%s' manually disabled for %s",
            self._privilege.name,
            self._assignee,
        )

    async def async_temporarily_disable(
        self, duration_minutes: int, reason: str | None = None
    ) -> None:
        """Temporarily disable the privilege for a duration, with an optional reason."""
        if self._attr_native_value != PrivilegeState.TEMPORARILY_DISABLED.value:
            # First time entering a block (as opposed to extending one
            # already in progress) - remember what to restore once it ends,
            # since manual privileges have no automatic re-evaluation to
            # fall back on (see _check_and_update_state).
            self._pre_block_state = self._attr_native_value
            await self._manager.points_storage.set_privilege_pre_block_state(
                self._assignee, self._privilege.slug, self._pre_block_state
            )

        if reason is not None:
            self._disable_reason = reason or None
            await self._manager.points_storage.set_privilege_disable_reason(
                self._assignee, self._privilege.slug, self._disable_reason
            )

        self._disable_until = datetime.now(UTC) + __import__("datetime").timedelta(
            minutes=duration_minutes
        )
        await self._manager.points_storage.set_privilege_disable_until(
            self._assignee, self._privilege.slug, self._disable_until
        )

        self._attr_native_value = PrivilegeState.TEMPORARILY_DISABLED.value
        await self._manager.points_storage.set_privilege_state(
            self._assignee,
            self._privilege.slug,
            PrivilegeState.TEMPORARILY_DISABLED.value,
        )
        await self._record_history(
            "privilege_temporarily_disabled",
            reason=self._disable_reason,
            duration_minutes=duration_minutes,
        )
        LOGGER.info(
            "Privilege '%s' temporarily disabled for %s until %s%s",
            self._privilege.name,
            self._assignee,
            self._disable_until.isoformat(),
            f" (reason: {self._disable_reason})" if self._disable_reason else "",
        )

    async def async_clear_temporary_disable(self) -> None:
        """Immediately end a temporary disable, restoring the privilege's real state."""
        if self._attr_native_value != PrivilegeState.TEMPORARILY_DISABLED.value:
            LOGGER.warning(
                "Cannot clear temporary disable for privilege '%s' - "
                "not temporarily disabled",
                self._privilege.slug,
            )
            return

        from datetime import timedelta

        self._disable_until = datetime.now(UTC) - timedelta(seconds=1)
        await self._check_and_update_state()

    async def async_adjust_temporary_disable(
        self, adjustment_minutes: int, reason: str | None = None
    ) -> None:
        """
        Adjust the temporary disable duration, and/or edit its justification.

        A zero adjustment with a reason is how the UI saves an edited reason
        without otherwise touching an in-progress block.
        """
        if self._attr_native_value != PrivilegeState.TEMPORARILY_DISABLED.value:
            LOGGER.warning(
                "Cannot adjust temporary disable for privilege '%s' - "
                "not temporarily disabled",
                self._privilege.slug,
            )
            return

        if self._disable_until is None:
            LOGGER.warning(
                "Cannot adjust temporary disable for privilege '%s' - no end time set",
                self._privilege.slug,
            )
            return

        if reason is not None:
            self._disable_reason = reason or None
            await self._manager.points_storage.set_privilege_disable_reason(
                self._assignee, self._privilege.slug, self._disable_reason
            )

        self._disable_until = self._disable_until + timedelta(
            minutes=adjustment_minutes
        )

        # If adjustment moves end time to past, re-evaluate state
        if self._disable_until <= datetime.now(UTC):
            await self._check_and_update_state()
        else:
            await self._manager.points_storage.set_privilege_disable_until(
                self._assignee, self._privilege.slug, self._disable_until
            )
            LOGGER.info(
                "Privilege '%s' temporary disable adjusted by %d minutes "
                "for %s, new end: %s",
                self._privilege.name,
                adjustment_minutes,
                self._assignee,
                self._disable_until.isoformat(),
            )

    async def async_update_from_chores(self) -> None:
        """Update privilege state from linked chore states (automatic behavior only)."""
        await self._check_and_update_state()


class CategorySensor(SensorEntity):
    """
    Sensor representing a chore category.

    Unlike ChoreSensor/PrivilegeSensor, this is one entity per category (not
    per-assignee) - it exists mainly so the admin panel can discover and
    manage categories the same way it discovers chores and privileges: by
    scanning `sensor.simple_chore_*` entities, with no dedicated backend API.
    """

    _attr_has_entity_name = False
    _attr_should_poll = False
    _attr_native_unit_of_measurement = "chores"

    def __init__(
        self,
        hass: HomeAssistant,
        category: CategoryConfig,
        manager: ChoreSensorManager,
    ) -> None:
        """
        Initialize the category sensor.

        Args:
            hass: Home Assistant instance
            category: Category configuration
            manager: Sensor manager to access chore sensors

        """
        self.hass = hass
        self._category = category
        self._manager = manager
        sanitized_slug = sanitize_entity_id(category.slug)
        self._attr_unique_id = f"{DOMAIN}_category_{sanitized_slug}"
        self._attr_name = f"{category.name} - Category"

        # Set entity ID to match requirements: sensor.simple_chore_category_{slug}
        self.entity_id = f"sensor.simple_chore_category_{sanitized_slug}"

        self._attr_icon = category.icon

        # Group all category sensors under one shared device, since a
        # category isn't tied to a single assignee the way chores/privileges
        # are.
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, "categories")},
            name="Chore Categories",
            manufacturer="Simple Chores",
            model="Chore Tracker",
            entry_type=dr.DeviceEntryType.SERVICE,
        )

    @property
    def category(self) -> CategoryConfig:
        """Return the category configuration."""
        return self._category

    def _chore_slugs_in_category(self) -> set[str]:
        """Return the distinct chore slugs currently assigned to this category."""
        return {
            sensor.chore.slug
            for sensor in self._manager.sensors.values()
            if sensor.chore.category == self._category.slug
        }

    @property
    def native_value(self) -> int:
        """Return the number of chores assigned to this category."""
        return len(self._chore_slugs_in_category())

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the state attributes."""
        return {
            "category_name": self._category.name,
            "category_slug": self._category.slug,
            "icon": self._category.icon,
            "chores": sorted(self._chore_slugs_in_category()),
        }

    def update_category_config(self, category: CategoryConfig) -> None:
        """
        Update the category configuration.

        Args:
            category: New category configuration

        """
        self._category = category
        self._attr_name = f"{category.name} - Category"
        self._attr_icon = category.icon
        self.async_write_ha_state()


class SettingsSensor(SensorEntity):
    """
    Singleton sensor publishing integration-wide settings (see SettingsConfig).

    There's exactly one of these, unlike chores/privileges/categories -
    it exists so the admin panel can discover and edit settings the same
    no-dedicated-backend-API way it discovers everything else: by reading
    `sensor.simple_chore_meta_settings`'s attributes.
    """

    _attr_has_entity_name = False
    _attr_should_poll = False
    _attr_icon = "mdi:cog-outline"

    def __init__(self, hass: HomeAssistant, settings: SettingsConfig) -> None:
        """
        Initialize the settings sensor.

        Args:
            hass: Home Assistant instance
            settings: Current integration-wide settings

        """
        self.hass = hass
        self._settings = settings
        self._attr_unique_id = f"{DOMAIN}_settings"
        self._attr_name = "Simple Chores Settings"
        self.entity_id = SETTINGS_ENTITY_ID

        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, "settings")},
            name="Simple Chores Settings",
            manufacturer="Simple Chores",
            model="Chore Tracker",
            entry_type=dr.DeviceEntryType.SERVICE,
        )

    @property
    def native_value(self) -> str:
        """Return whether auto-finalize is currently enabled, as the state."""
        return "Enabled" if self._settings.auto_finalize_enabled else "Disabled"

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the state attributes."""
        return {
            "auto_finalize_enabled": self._settings.auto_finalize_enabled,
            "auto_finalize_delay_minutes": self._settings.auto_finalize_delay_minutes,
            "new_day_time": self._settings.new_day_time.isoformat(),
            "new_week_day": self._settings.new_week_day.value,
            "new_week_time": self._settings.new_week_time.isoformat(),
        }

    def update_settings(self, settings: SettingsConfig) -> None:
        """
        Update the published settings.

        Args:
            settings: New integration-wide settings

        """
        self._settings = settings
        # Only write if this entity actually finished being added to hass -
        # guards against writing state for an entity that was never
        # registered with a real EntityPlatform (e.g. in unit tests that
        # stub out async_add_entities).
        if self.hass is not None and self.platform is not None:
            self.async_write_ha_state()
