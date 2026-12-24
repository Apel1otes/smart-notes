from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from zoneinfo import ZoneInfo


PACKAGE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = PACKAGE_ROOT.parent


def _load_dotenv(path: Path) -> None:
    if not path.exists():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


@dataclass(frozen=True)
class Settings:
    database_path: Path
    timezone_name: str = "Asia/Shanghai"
    ai_base_url: str = "https://api.openai.com/v1"
    ai_api_key: str | None = None
    ai_model_id: str = "gpt-4o-mini"
    ai_vision_model_id: str = ""
    ai_timeout_seconds: float = 90.0
    mock_ai: bool = False
    allowed_origins: tuple[str, ...] = ()

    @property
    def timezone(self) -> ZoneInfo:
        return ZoneInfo(self.timezone_name)


def get_settings() -> Settings:
    _load_dotenv(REPO_ROOT / ".env")
    db_value = (
        os.getenv("SMART_NOTES_DATABASE_PATH")
        or os.getenv("DATABASE_PATH")
        or str(REPO_ROOT / "data" / "notes.db")
    )
    db_path = Path(db_value)
    if not db_path.is_absolute():
        db_path = REPO_ROOT / db_path

    base_url = (
        os.getenv("SMART_NOTES_AI_BASE_URL")
        or os.getenv("OPENAI_BASE_URL")
        or os.getenv("WESTLAKE_BASE_URL")
        or "https://api.openai.com/v1"
    ).strip().rstrip("/")

    api_key = (
        os.getenv("SMART_NOTES_AI_API_KEY")
        or os.getenv("OPENAI_API_KEY")
        or os.getenv("WESTLAKE_API_KEY")
    )
    model_id = (
        os.getenv("SMART_NOTES_AI_MODEL_ID")
        or os.getenv("OPENAI_MODEL_ID")
        or os.getenv("WESTLAKE_MODEL_ID")
        or "gpt-4o-mini"
    ).strip()
    vision_model_id = (os.getenv("SMART_NOTES_VISION_MODEL_ID") or "").strip()
    timeout_raw = (
        os.getenv("SMART_NOTES_AI_TIMEOUT_SECONDS")
        or os.getenv("AI_TIMEOUT_SECONDS")
        or "90"
    )
    origins_raw = (
        os.getenv("SMART_NOTES_ALLOWED_ORIGINS")
        or os.getenv("APP_ALLOWED_ORIGINS")
        or ""
    )

    mock_ai_raw = (os.getenv("MOCK_AI") or os.getenv("SMART_NOTES_MOCK_AI") or "false").strip().lower()
    mock_ai = mock_ai_raw in {"1", "true", "yes", "on"}

    return Settings(
        database_path=db_path,
        timezone_name=(
            os.getenv("SMART_NOTES_TIMEZONE")
            or os.getenv("APP_TIMEZONE")
            or "Asia/Shanghai"
        ),
        ai_base_url=base_url,
        ai_api_key=api_key,
        ai_model_id=model_id,
        ai_vision_model_id=vision_model_id,
        ai_timeout_seconds=float(timeout_raw),
        mock_ai=mock_ai,
        allowed_origins=tuple(
            value.strip().rstrip("/")
            for value in origins_raw.split(",")
            if value.strip()
        ),
    )
