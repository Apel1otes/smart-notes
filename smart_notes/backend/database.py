from __future__ import annotations

import json
import re
import shutil
import sqlite3
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import Iterator


DATABASE_SCHEMA_VERSION = 20


class Database:
    def __init__(self, path: Path | str):
        self.path = Path(path)

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self.path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        try:
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def initialize(self) -> None:
        self._backup_before_upgrade()
        with self.connect() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS app_metadata (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS note_categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    parent_id INTEGER,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY(parent_id) REFERENCES note_categories(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_note_categories_parent
                    ON note_categories(parent_id, sort_order, id);
                CREATE TABLE IF NOT EXISTS notes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    content TEXT NOT NULL DEFAULT '',
                    summary TEXT,
                    tags TEXT,
                    pinned INTEGER NOT NULL DEFAULT 0,
                    note_group TEXT,
                    category_id INTEGER,
                    editor_mode TEXT NOT NULL DEFAULT 'hybrid',
                    bi_links TEXT NOT NULL DEFAULT '[]',
                    plain_text_index TEXT NOT NULL DEFAULT '',
                    hybrid_data TEXT,
                    whiteboard_data TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY(category_id) REFERENCES note_categories(id) ON DELETE SET NULL
                );
                CREATE INDEX IF NOT EXISTS idx_notes_updated
                    ON notes(updated_at DESC);
                CREATE TABLE IF NOT EXISTS note_links (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    source_note_id INTEGER NOT NULL,
                    target_note_id INTEGER NOT NULL,
                    kind TEXT NOT NULL DEFAULT 'wiki' CHECK (kind IN ('wiki', 'ai')),
                    reason TEXT,
                    created_at TEXT NOT NULL,
                    UNIQUE(source_note_id, target_note_id, kind),
                    FOREIGN KEY(source_note_id) REFERENCES notes(id) ON DELETE CASCADE,
                    FOREIGN KEY(target_note_id) REFERENCES notes(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_note_links_source
                    ON note_links(source_note_id, kind);
                CREATE INDEX IF NOT EXISTS idx_note_links_target
                    ON note_links(target_note_id, kind);
                CREATE TABLE IF NOT EXISTS note_attachments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    note_id INTEGER NOT NULL,
                    filename TEXT NOT NULL UNIQUE,
                    mime TEXT NOT NULL,
                    size INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY(note_id) REFERENCES notes(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_note_attachments_note
                    ON note_attachments(note_id, created_at DESC);
                """
            )
            note_columns = {row["name"] for row in connection.execute("PRAGMA table_info(notes)")}
            if "note_group" not in note_columns:
                connection.execute("ALTER TABLE notes ADD COLUMN note_group TEXT")
            for col_name, col_def in {
                "category_id": "INTEGER",
                "editor_mode": "TEXT NOT NULL DEFAULT 'hybrid'",
                "bi_links": "TEXT NOT NULL DEFAULT '[]'",
                "plain_text_index": "TEXT NOT NULL DEFAULT ''",
                "hybrid_data": "TEXT",
                "whiteboard_data": "TEXT",
            }.items():
                if col_name not in note_columns:
                    connection.execute(f"ALTER TABLE notes ADD COLUMN {col_name} {col_def}")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_notes_category ON notes(category_id)")
            self._migrate_legacy_notes(connection)
            connection.execute(
                "INSERT INTO app_metadata(key, value) VALUES ('schema_version', ?) "
                "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                (str(DATABASE_SCHEMA_VERSION),),
            )

    def _migrate_legacy_notes(self, connection: sqlite3.Connection) -> None:
        wiki_pattern = re.compile(r"\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]")
        rows = connection.execute(
            "SELECT id, title, content, note_group, category_id, editor_mode, hybrid_data, whiteboard_data "
            "FROM notes WHERE (hybrid_data IS NULL AND whiteboard_data IS NULL) "
            "OR (note_group IS NOT NULL AND TRIM(note_group) != '' AND category_id IS NULL)"
        ).fetchall()
        if not rows:
            return
        now = datetime.now().isoformat(timespec="seconds")
        default_nb_id: int | None = None
        section_cache: dict[str, int] = {}

        def ensure_default_notebook() -> int:
            nonlocal default_nb_id
            if default_nb_id is not None:
                return default_nb_id
            existing = connection.execute(
                "SELECT id FROM note_categories WHERE parent_id IS NULL ORDER BY sort_order, id LIMIT 1"
            ).fetchone()
            if existing:
                default_nb_id = int(existing["id"])
                return default_nb_id
            cur = connection.execute(
                "INSERT INTO note_categories(name, parent_id, sort_order, created_at, updated_at) "
                "VALUES (?, NULL, 0, ?, ?)",
                ("默认笔记本", now, now),
            )
            default_nb_id = int(cur.lastrowid)
            return default_nb_id

        def ensure_section(group_name: str) -> int:
            if group_name in section_cache:
                return section_cache[group_name]
            nb_id = ensure_default_notebook()
            existing = connection.execute(
                "SELECT id FROM note_categories WHERE parent_id=? AND name=?",
                (nb_id, group_name),
            ).fetchone()
            if existing:
                section_cache[group_name] = int(existing["id"])
                return section_cache[group_name]
            cur = connection.execute(
                "INSERT INTO note_categories(name, parent_id, sort_order, created_at, updated_at) "
                "VALUES (?, ?, 0, ?, ?)",
                (group_name, nb_id, now, now),
            )
            section_cache[group_name] = int(cur.lastrowid)
            return section_cache[group_name]

        for row in rows:
            updates: dict[str, object] = {}
            content = row["content"] or ""
            if row["hybrid_data"] is None and row["whiteboard_data"] is None:
                links: list[str] = []
                for match in wiki_pattern.finditer(content):
                    target = match.group(1).strip()
                    if target and target not in links:
                        links.append(target)
                plain = re.sub(r"<!--[\s\S]*?-->", " ", content)
                plain = wiki_pattern.sub(lambda m: m.group(2) or m.group(1), plain)
                plain = re.sub(r"[#>*`_\-\[\]()!]+", " ", plain)
                plain = re.sub(r"\s+", " ", f"{row['title'] or ''} {plain}").strip()
                updates["editor_mode"] = row["editor_mode"] or "hybrid"
                updates["hybrid_data"] = json.dumps(
                    {"markdown": content, "floatingObjects": []}, ensure_ascii=False
                )
                updates["bi_links"] = json.dumps(links, ensure_ascii=False)
                updates["plain_text_index"] = plain[:50000]
            group_name = (row["note_group"] or "").strip()
            if group_name and row["category_id"] is None:
                updates["category_id"] = ensure_section(group_name)
            if updates:
                sets = ", ".join(f"{k}=?" for k in updates)
                connection.execute(
                    f"UPDATE notes SET {sets} WHERE id=?",
                    (*updates.values(), row["id"]),
                )

    def _backup_before_upgrade(self) -> None:
        if not self.path.exists() or self.path.stat().st_size == 0:
            return
        current_version = 0
        try:
            connection = sqlite3.connect(self.path, timeout=5)
            has_metadata = connection.execute(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name='app_metadata'"
            ).fetchone()
            if has_metadata:
                row = connection.execute(
                    "SELECT value FROM app_metadata WHERE key='schema_version'"
                ).fetchone()
                current_version = int(row[0]) if row else 0
            connection.close()
        except (sqlite3.Error, TypeError, ValueError):
            current_version = 0
        if current_version >= DATABASE_SCHEMA_VERSION:
            return
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
        backup = self.path.with_name(
            f"{self.path.stem}-before-schema-v{DATABASE_SCHEMA_VERSION}-{stamp}{self.path.suffix}"
        )
        shutil.copy2(self.path, backup)

    def ping(self) -> bool:
        with self.connect() as connection:
            return connection.execute("SELECT 1").fetchone()[0] == 1
