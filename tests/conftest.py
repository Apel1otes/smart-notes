from __future__ import annotations

from collections import deque
from pathlib import Path

import pytest

from smart_notes.backend.agent_client import AIProvider
from smart_notes.backend.config import Settings


class ScriptedProvider(AIProvider):
    def __init__(self, responses=None):
        self.responses = deque(responses or [])
        self.prompts: list[str] = []
        self.systems: list[str | None] = []
        self.images: list = []
        self.models: list = []

    def add(self, *responses: str) -> None:
        self.responses.extend(responses)

    async def send_message(
        self,
        conversation_id: str,
        prompt: str,
        *,
        system: str | None = None,
        images: list[str] | None = None,
        model: str | None = None,
    ) -> str:
        self.prompts.append(prompt)
        self.systems.append(system)
        self.images.append(images)
        self.models.append(model)
        if not self.responses:
            raise AssertionError("ScriptedProvider has no response left")
        return self.responses.popleft()

    async def health(self):
        return {"healthy": True, "provider": "scripted", "model": "scripted-model"}


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        database_path=tmp_path / "notes.db",
        timezone_name="Asia/Shanghai",
        ai_base_url="https://example.invalid/v1",
        ai_api_key="test-only",
        ai_model_id="gpt-4o-mini",
        ai_vision_model_id="",
        ai_timeout_seconds=1.0,
    )


@pytest.fixture
def provider() -> ScriptedProvider:
    return ScriptedProvider()
