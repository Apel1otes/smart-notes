from __future__ import annotations

import hashlib
from pathlib import Path

APP_ID = "smart-notes"
APP_BUILD = "1.0.0"
API_SCHEMA_VERSION = 1

_PACKAGE_ROOT = Path(__file__).resolve().parents[1]
_HASHED_SUFFIXES = {".py", ".js", ".css", ".html"}


def _source_revision() -> str:
    digest = hashlib.sha256()
    for folder in ("backend", "frontend"):
        base = _PACKAGE_ROOT / folder
        if not base.exists():
            continue
        for path in sorted(base.rglob("*")):
            if not path.is_file() or "__pycache__" in path.parts:
                continue
            if path.suffix not in _HASHED_SUFFIXES:
                continue
            stat = path.stat()
            digest.update(path.relative_to(_PACKAGE_ROOT).as_posix().encode())
            digest.update(str(stat.st_mtime_ns).encode())
            digest.update(str(stat.st_size).encode())
    return digest.hexdigest()[:12]


SOURCE_REVISION = _source_revision()
