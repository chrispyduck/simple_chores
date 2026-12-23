"""Tests for the websocket commands."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

from custom_components.simple_chores.const import DOMAIN
from custom_components.simple_chores.websocket import websocket_assignee_names


def _user(name: str, username: str, provider: str = "homeassistant") -> SimpleNamespace:
    credential = SimpleNamespace(
        auth_provider_type=provider, data={"username": username}
    )
    return SimpleNamespace(name=name, credentials=[credential])


async def test_assignee_names_covers_only_assignees() -> None:
    """Names come back for assignees only, keyed by lowercased username."""
    config = SimpleNamespace(
        chores=[SimpleNamespace(assignees=["Alice"])],
        privileges=[SimpleNamespace(assignees=["bob"])],
    )
    hass = MagicMock()
    hass.data = {DOMAIN: {"config_loader": SimpleNamespace(config=config)}}
    hass.auth.async_get_users = AsyncMock(
        return_value=[
            _user("Alice Smith", "alice"),
            _user("Bob Jones", "Bob"),
            _user("Carol", "carol"),
            _user("Other", "bob", provider="trusted_networks"),
        ]
    )
    connection = MagicMock()

    await websocket_assignee_names.__wrapped__(hass, connection, {"id": 1})

    connection.send_result.assert_called_once_with(
        1, {"alice": "Alice Smith", "bob": "Bob Jones"}
    )
