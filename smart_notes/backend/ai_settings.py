from __future__ import annotations

import json
from pathlib import Path
from threading import RLock
from typing import Any

from .config import Settings
from .secrets_store import protect_secret, unprotect_secret


class AISettingsStore:
    """Persist one local installation's OpenAI-compatible API settings."""

    def __init__(self, path: Path, defaults: Settings):
        self.path = path
        self._lock = RLock()
        self._values: dict[str, Any] = {
            "base_url": defaults.ai_base_url,
            "api_key": defaults.ai_api_key or "",
            "model_id": defaults.ai_model_id,
            "vision_model_id": defaults.ai_vision_model_id,
            "auth_type": "bearer",
            "chat_path": "/chat/completions",
            "models_path": "/models",
            "timeout_seconds": defaults.ai_timeout_seconds,
        }
        self._load()

    def _load(self) -> None:
        if not self.path.exists():
            return
        try:
            saved = json.loads(self.path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        if not isinstance(saved, dict):
            return
        for key in ("base_url", "model_id", "auth_type", "chat_path", "models_path"):
            value = saved.get(key)
            if isinstance(value, str) and value.strip():
                self._values[key] = value.strip()
        vision_model = saved.get("vision_model_id")
        if isinstance(vision_model, str):
            self._values["vision_model_id"] = vision_model.strip()
        timeout = saved.get("timeout_seconds")
        if isinstance(timeout, (int, float)) and 1 <= timeout <= 300:
            self._values["timeout_seconds"] = float(timeout)
        protected_key = saved.get("protected_api_key")
        legacy_key_loaded = False
        if isinstance(protected_key, str) and protected_key:
            try:
                self._values["api_key"] = unprotect_secret(protected_key)
            except (OSError, ValueError, RuntimeError):
                self._values["api_key"] = ""
        elif isinstance(saved.get("api_key"), str):
            self._values["api_key"] = saved["api_key"].strip()
            legacy_key_loaded = True
        if legacy_key_loaded:
            try:
                self.save(
                    base_url=self._values["base_url"],
                    model_id=self._values["model_id"],
                    vision_model_id=self._values["vision_model_id"],
                    api_key=self._values["api_key"],
                    auth_type=self._values["auth_type"],
                    chat_path=self._values["chat_path"],
                    models_path=self._values["models_path"],
                    timeout_seconds=self._values["timeout_seconds"],
                )
            except (OSError, RuntimeError):
                pass

    def connection(self) -> dict[str, Any]:
        with self._lock:
            return dict(self._values)

    def public(self) -> dict[str, Any]:
        with self._lock:
            key = self._values["api_key"]
            hint = f"••••{key[-4:]}" if key else ""
            return {
                "base_url": self._values["base_url"],
                "model_id": self._values["model_id"],
                "vision_model_id": self._values["vision_model_id"],
                "auth_type": self._values["auth_type"],
                "chat_path": self._values["chat_path"],
                "models_path": self._values["models_path"],
                "timeout_seconds": self._values["timeout_seconds"],
                "api_key_configured": bool(key),
                "api_key_hint": hint,
            }

    def save(
        self,
        *,
        base_url: str,
        model_id: str,
        api_key: str | None = None,
        auth_type: str = "bearer",
        chat_path: str = "/chat/completions",
        models_path: str = "/models",
        timeout_seconds: float = 90,
        vision_model_id: str | None = None,
        clear_api_key: bool = False,
    ) -> dict[str, Any]:
        with self._lock:
            self._values["base_url"] = base_url.rstrip("/")
            self._values["model_id"] = model_id.strip()
            self._values["vision_model_id"] = (vision_model_id or "").strip()
            self._values["auth_type"] = auth_type
            self._values["chat_path"] = chat_path
            self._values["models_path"] = models_path
            self._values["timeout_seconds"] = float(timeout_seconds)
            if clear_api_key:
                self._values["api_key"] = ""
            if api_key and api_key.strip():
                self._values["api_key"] = api_key.strip()
            self.path.parent.mkdir(parents=True, exist_ok=True)
            temporary = self.path.with_suffix(self.path.suffix + ".tmp")
            saved = {key: value for key, value in self._values.items() if key != "api_key"}
            saved["protected_api_key"] = (
                protect_secret(self._values["api_key"]) if self._values["api_key"] else ""
            )
            temporary.write_text(
                json.dumps(saved, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            temporary.replace(self.path)
            return self.public()
