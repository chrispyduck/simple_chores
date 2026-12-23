"""Websocket commands the dashboard cards use."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

import voluptuous as vol
from homeassistant.components import websocket_api

from .const import DOMAIN

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/assignee_names"})
@websocket_api.async_response
async def websocket_assignee_names(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """
    Return the display name of every assignee, keyed by lowercased username.

    Home Assistant only lets administrators list users, but the cards show
    names to everyone, so this is open to any signed-in user. It only covers
    people who are assigned a chore or privilege.
    """
    config = hass.data[DOMAIN]["config_loader"].config
    assignees = {
        assignee.lower()
        for item in [*config.chores, *config.privileges]
        for assignee in item.assignees
    }

    names: dict[str, str] = {}
    for user in await hass.auth.async_get_users():
        for credential in user.credentials:
            if credential.auth_provider_type != "homeassistant":
                continue
            username = str(credential.data.get("username", "")).lower()
            if username in assignees and user.name:
                names[username] = user.name

    connection.send_result(msg["id"], names)


def async_register_websocket_commands(hass: HomeAssistant) -> None:
    """Register the websocket commands (safe to call again on reload)."""
    websocket_api.async_register_command(hass, websocket_assignee_names)
