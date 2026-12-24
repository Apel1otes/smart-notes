from __future__ import annotations

import asyncio
import base64
import binascii
import hashlib
import json
import re
import time
from pathlib import Path
from typing import Any, Callable
from uuid import uuid4

import httpx

from .agent_client import AIProvider, AIProviderError, parse_agent_json
from .database import Database
from .time_utils import now_iso


WIKI_LINK = re.compile(r"\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]")

SUMMARY_SYSTEM = """你是个人知识库助手。请用简体中文为给定笔记写一段简洁摘要。
只输出摘要正文，不要标题、不要列表、不要客套，控制在 120 字以内，抓住核心概念与结论。"""

EXPAND_SYSTEM = """你是个人知识库写作助手。请用简体中文，根据用户给出的笔记与指令扩写内容。
要求：保持原意、语言凝练、可直接粘贴进 Markdown 笔记；只输出正文，不要解释你在做什么。
若提供了"选中内容"，请围绕它扩写；否则基于整篇笔记续写下一段。"""

TAGS_SYSTEM = """你是个人知识库整理助手。请阅读笔记并用简体中文提炼 3-6 个标签。
只返回一个 JSON 对象，格式：{"tags":["标签1","标签2"]}，不要输出任何其它文字。"""

RELATED_SYSTEM = """你是个人知识库整理助手。给你一篇"当前笔记"和一份"候选笔记目录"。
请选出与当前笔记最相关的至多 5 篇候选笔记，并说明关联理由。
只返回一个 JSON 对象，格式：{"related":[{"id":候选编号整数,"reason":"一句话理由"}]}。
只能使用目录中出现过的 id，不要编造；没有合适的就返回 {"related":[]}。"""

CHAT_SYSTEM = """你是"智慧笔记"的阅读助手。请仅依据下面提供的笔记片段回答用户问题，用简体中文回答。
如果片段中没有足够信息，请如实说明。回答要条理清晰、引用相关笔记标题。"""

HANDWRITING_SYSTEM = """你是手写/拍摄材料的转写助手。请把图片中的内容转写为 Markdown，用简体中文。
要求：
1. 忠实转写，不要总结、不要评论、不要添加原文没有的内容；
2. 数学公式一律用 LaTeX 表示：行内用 $...$，独立公式用 $$...$$；
3. 保留原有层级与列表结构，可用 # 标题、- 列表；
4. 看不清的字用 [?] 标记，不要猜测；
5. 只输出 Markdown 正文，不要输出解释或代码块围栏。"""

ORGANIZE_SYSTEM = """你是笔记整理助手。请把用户给出的草稿重新组织成结构清晰、排版工整的 Markdown。
要求：
1. 归纳分节，为每节写简明的标题（## 或 ###），标题不要用一级 #；
2. 把散乱的要点整理为列表、编号或表格，保持原意，不新增原文没有的事实；
3. 数学公式保留并规范为 LaTeX：行内用 $...$，独立公式用 $$...$$；
4. 合并相同主题、去除口语化表达与重复，语言凝练；
5. 只输出整理后的 Markdown 正文，不要解释、不要代码块围栏。"""

ALLOWED_IMAGE_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif"}
PDF_MIME = "application/pdf"
MAX_IMAGE_BYTES = 8_000_000
MAX_PDF_BYTES = 20_000_000
MAX_PDF_PAGES = 20
_DATA_URL = re.compile(r"^data:([a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+);base64,(.+)$", re.DOTALL)
_ATTACHMENT_NAME = re.compile(r"^[0-9a-f]{32}\.(?:png|jpg|webp|gif|pdf)$")


class NoteService:
    def __init__(
        self,
        database: Database,
        timezone,
        provider: AIProvider,
        ai_settings=None,
        *,
        mock_ai: bool = False,
    ):
        self.database = database
        self.timezone = timezone
        self.provider = provider
        self.ai_settings = ai_settings
        self.mock_ai = mock_ai
        self.image_dir = Path(database.path).parent / "note-images"
        self._jobs: dict[str, dict] = {}
        self._job_tasks: dict[str, asyncio.Task] = {}

    # ---- helpers ---------------------------------------------------------

    @staticmethod
    def extract_links(content: str) -> list[str]:
        seen: list[str] = []
        for match in WIKI_LINK.finditer(content or ""):
            title = match.group(1).strip()
            if title and title not in seen:
                seen.append(title)
        return seen

    @staticmethod
    def _extract_hybrid_text(hybrid_data: dict | None, fallback_content: str = "") -> str:
        if not isinstance(hybrid_data, dict):
            return fallback_content or ""
        parts: list[str] = []
        md = hybrid_data.get("markdown")
        parts.append(str(md if md is not None else (fallback_content or "")))
        for obj in hybrid_data.get("floatingObjects") or []:
            if isinstance(obj, dict) and obj.get("text"):
                parts.append(str(obj["text"]))
        return "\n".join(p for p in parts if p)

    @staticmethod
    def _extract_whiteboard_text(whiteboard_data: dict | None) -> str:
        if not isinstance(whiteboard_data, dict):
            return ""
        parts: list[str] = []
        for el in (whiteboard_data.get("elements") or []) + (whiteboard_data.get("nodes") or []):
            if not isinstance(el, dict) or el.get("isDeleted"):
                continue
            for key in ("text", "label", "title"):
                val = el.get(key)
                if isinstance(val, str) and val.strip():
                    parts.append(val.strip())
                elif isinstance(val, dict) and isinstance(val.get("text"), str) and val["text"].strip():
                    parts.append(val["text"].strip())
        for frame in whiteboard_data.get("frames") or []:
            if isinstance(frame, dict) and isinstance(frame.get("title"), str) and frame["title"].strip():
                parts.append(frame["title"].strip())
        for edge in whiteboard_data.get("edges") or []:
            if isinstance(edge, dict) and isinstance(edge.get("label"), str) and edge["label"].strip():
                parts.append(edge["label"].strip())
        return "\n".join(parts)

    @classmethod
    def extract_note_links(cls, editor_mode: str, content: str, hybrid_data: dict | None, whiteboard_data: dict | None) -> list[str]:
        if editor_mode == "whiteboard":
            text = cls._extract_whiteboard_text(whiteboard_data)
            if content:
                text = f"{text}\n{content}".strip()
            return cls.extract_links(text)
        text = cls._extract_hybrid_text(hybrid_data, content)
        return cls.extract_links(text)

    @classmethod
    def build_plain_text_index(cls, title: str, editor_mode: str, content: str, hybrid_data: dict | None, whiteboard_data: dict | None) -> str:
        raw = cls._extract_whiteboard_text(whiteboard_data) if editor_mode == "whiteboard" else cls._extract_hybrid_text(hybrid_data, content)
        text = re.sub(r"<!--[\s\S]*?-->", " ", raw or "")
        text = WIKI_LINK.sub(lambda m: m.group(2) or m.group(1), text)
        text = re.sub(r"[#>*`_\-\[\]()!]+", " ", text)
        text = re.sub(r"\s+", " ", f"{title or ''} {text}").strip()
        return text[:50000]

    @staticmethod
    def _parse_json_obj(raw: Any) -> dict | None:
        if isinstance(raw, dict):
            return raw
        if isinstance(raw, str) and raw.strip():
            try:
                parsed = json.loads(raw)
                return parsed if isinstance(parsed, dict) else None
            except (TypeError, ValueError):
                return None
        return None

    @staticmethod
    def _parse_json_list(raw: Any) -> list[str]:
        if isinstance(raw, list):
            return [str(x).strip() for x in raw if str(x).strip()]
        if isinstance(raw, str) and raw.strip():
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(x).strip() for x in parsed if str(x).strip()]
            except (TypeError, ValueError):
                pass
        return []

    @staticmethod
    def _clean_tags(tags: Any) -> list[str]:
        if tags is None:
            return []
        if isinstance(tags, str):
            try:
                tags = json.loads(tags)
            except (TypeError, ValueError):
                tags = [part for part in re.split(r"[,，\s]+", tags) if part]
        if not isinstance(tags, list):
            return []
        cleaned: list[str] = []
        for item in tags:
            value = str(item).strip()
            if value and value not in cleaned:
                cleaned.append(value[:40])
        return cleaned[:20]

    @staticmethod
    def _clean_group(value) -> str | None:
        if value is None:
            return None
        text = str(value).strip()[:60]
        return text or None

    def _category_lookup(self) -> dict[int, dict]:
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT id, name, parent_id, sort_order FROM note_categories"
            ).fetchall()
        return {int(row["id"]): dict(row) for row in rows}

    def _decode(self, row, *, with_content: bool = True, categories: dict[int, dict] | None = None) -> dict:
        item = dict(row)
        item["tags"] = self._clean_tags(item.get("tags"))
        item["pinned"] = bool(item.get("pinned"))
        item["group"] = item.pop("note_group", None) or None

        cat_id = item.pop("category_id", None)
        editor_mode = item.pop("editor_mode", None) or "hybrid"
        bi_links_raw = item.pop("bi_links", None)
        plain_text_index = item.pop("plain_text_index", None) or ""
        hybrid_raw = item.pop("hybrid_data", None)
        whiteboard_raw = item.pop("whiteboard_data", None)

        hybrid_data = self._parse_json_obj(hybrid_raw)
        whiteboard_data = self._parse_json_obj(whiteboard_raw)
        content = item.get("content") or ""
        if editor_mode == "hybrid" and hybrid_data is None:
            hybrid_data = {"markdown": content, "floatingObjects": []}
        if editor_mode == "whiteboard" and whiteboard_data is None:
            whiteboard_data = {"elements": [], "appState": {}, "files": {}}

        bi_links = self._parse_json_list(bi_links_raw)
        if not bi_links and (content or hybrid_data or whiteboard_data):
            bi_links = self.extract_note_links(editor_mode, content, hybrid_data, whiteboard_data)

        item["categoryId"] = cat_id
        item["editorMode"] = editor_mode
        item["biLinks"] = bi_links
        item["plainTextIndex"] = plain_text_index or self.build_plain_text_index(
            item.get("title") or "", editor_mode, content, hybrid_data, whiteboard_data
        )
        if with_content:
            item["hybridData"] = hybrid_data
            item["whiteboardData"] = whiteboard_data
        else:
            item.pop("content", None)

        if cat_id is not None and categories is not None and cat_id in categories:
            cat = categories[cat_id]
            parent_id = cat.get("parent_id")
            if parent_id is not None and parent_id in categories:
                item["notebookId"] = parent_id
                item["notebookName"] = categories[parent_id]["name"]
                item["sectionName"] = cat["name"]
                if not item["group"]:
                    item["group"] = cat["name"]
            else:
                item["notebookId"] = cat["id"]
                item["notebookName"] = cat["name"]
                item["sectionName"] = None
                if not item["group"]:
                    item["group"] = cat["name"]
        return item

    def _snippet(self, content: str, limit: int = 120) -> str:
        text = re.sub(r"\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]", r"\1", content or "")
        text = re.sub(r"[#>*`_\-]+", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text[:limit]

    def _resolve_title(self, title: str, exclude_id: int | None = None) -> int | None:
        key = title.strip().casefold()
        if not key:
            return None
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT id, title FROM notes ORDER BY pinned DESC, updated_at DESC"
            ).fetchall()
        for row in rows:
            if row["title"].strip().casefold() == key and row["id"] != exclude_id:
                return row["id"]
        return None

    def _note_stub(self, note_id: int) -> dict | None:
        with self.database.connect() as connection:
            row = connection.execute(
                "SELECT id, title, summary, tags, pinned, note_group FROM notes WHERE id=?", (note_id,)
            ).fetchone()
        if not row:
            return None
        item = self._decode(row, with_content=False)
        return item

    # ---- CRUD ------------------------------------------------------------

    def list_notes(self, query: str | None = None, tag: str | None = None,
                   group: str | None = None, category_id: int | None = None) -> list[dict]:
        categories = self._category_lookup()
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC"
            ).fetchall()
        notes = [self._decode(row, categories=categories) for row in rows]
        if tag:
            notes = [note for note in notes if tag in note["tags"]]
        if group:
            if group == "__none__":
                notes = [note for note in notes if not note.get("group")]
            else:
                notes = [note for note in notes if note.get("group") == group]
        if category_id is not None:
            if category_id == 0:
                notes = [note for note in notes if note.get("categoryId") is None]
            else:
                allowed_ids = {category_id}
                for cid, cat in categories.items():
                    if cat.get("parent_id") == category_id:
                        allowed_ids.add(cid)
                notes = [note for note in notes if note.get("categoryId") in allowed_ids]
        if query:
            needle = query.strip().casefold()
            notes = [
                note for note in notes
                if needle in note["title"].casefold()
                or needle in (note.get("plainTextIndex") or "").casefold()
                or needle in (note.get("content") or "").casefold()
                or any(needle in t.casefold() for t in note["tags"])
            ]
        return notes

    def get(self, note_id: int) -> dict | None:
        categories = self._category_lookup()
        with self.database.connect() as connection:
            row = connection.execute("SELECT * FROM notes WHERE id=?", (note_id,)).fetchone()
        if not row:
            return None
        note = self._decode(row, categories=categories)
        note["links"] = self.outgoing(note_id)
        note["backlinks"] = self.backlinks(note_id)
        return note

    def create(self, title: str, content: str = "", tags=None, pinned: bool = False,
               group: str | None = None, categoryId: int | None = None,
               editorMode: str = "hybrid", hybridData: dict | None = None,
               whiteboardData: dict | None = None) -> dict:
        title = title.strip()[:200]
        if not title:
            raise ValueError("标题不能为空")
        mode = editorMode if editorMode in ("hybrid", "whiteboard") else "hybrid"
        if mode == "hybrid":
            if hybridData is None:
                hybrid_obj = {"markdown": content or "", "floatingObjects": []}
            else:
                hybrid_obj = dict(hybridData)
                if "markdown" not in hybrid_obj:
                    hybrid_obj["markdown"] = content or ""
                if "floatingObjects" not in hybrid_obj:
                    hybrid_obj["floatingObjects"] = []
            effective_content = content if content else str(hybrid_obj.get("markdown") or "")
            wb_obj = whiteboardData
        else:
            wb_obj = dict(whiteboardData) if isinstance(whiteboardData, dict) else {"elements": [], "appState": {}, "files": {}}
            if "elements" not in wb_obj:
                wb_obj["elements"] = []
            hybrid_obj = hybridData
            effective_content = content or ""

        cat_id = None if (categoryId is None or categoryId == 0) else int(categoryId)
        resolved_group = self._clean_group(group)
        if cat_id is not None and not resolved_group:
            cat = self._category_lookup().get(cat_id)
            if cat:
                resolved_group = cat["name"]

        bi_links = self.extract_note_links(mode, effective_content, hybrid_obj, wb_obj)
        plain_index = self.build_plain_text_index(title, mode, effective_content, hybrid_obj, wb_obj)
        timestamp = now_iso(self.timezone)
        with self.database.connect() as connection:
            cursor = connection.execute(
                "INSERT INTO notes(title, content, summary, tags, pinned, note_group, "
                "category_id, editor_mode, bi_links, plain_text_index, hybrid_data, whiteboard_data, "
                "created_at, updated_at) "
                "VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    title,
                    effective_content,
                    json.dumps(self._clean_tags(tags), ensure_ascii=False),
                    1 if pinned else 0,
                    resolved_group,
                    cat_id,
                    mode,
                    json.dumps(bi_links, ensure_ascii=False),
                    plain_index,
                    json.dumps(hybrid_obj, ensure_ascii=False) if hybrid_obj is not None else None,
                    json.dumps(wb_obj, ensure_ascii=False) if wb_obj is not None else None,
                    timestamp,
                    timestamp,
                ),
            )
            note_id = cursor.lastrowid
        return self.get(note_id)

    def update(self, note_id: int, *, title: str | None = None, content: str | None = None,
               tags=None, pinned: bool | None = None, summary: str | None = None,
               group: str | None = None, categoryId: int | None = None,
               editorMode: str | None = None, hybridData: dict | None = None,
               whiteboardData: dict | None = None) -> dict | None:
        with self.database.connect() as connection:
            existing_row = connection.execute("SELECT * FROM notes WHERE id=?", (note_id,)).fetchone()
        if not existing_row:
            return None
        existing = self._decode(existing_row)

        fields: dict[str, Any] = {}
        new_title = existing["title"]
        if title is not None:
            title = title.strip()[:200]
            if not title:
                raise ValueError("标题不能为空")
            fields["title"] = title
            new_title = title

        new_mode = existing["editorMode"]
        if editorMode in ("hybrid", "whiteboard"):
            fields["editor_mode"] = editorMode
            new_mode = editorMode

        new_hybrid = existing.get("hybridData")
        new_wb = existing.get("whiteboardData")
        new_content = existing.get("content") or ""

        if hybridData is not None:
            new_hybrid = dict(hybridData)
            if "markdown" not in new_hybrid:
                new_hybrid["markdown"] = content if content is not None else new_content
            if "floatingObjects" not in new_hybrid:
                new_hybrid["floatingObjects"] = []
            fields["hybrid_data"] = json.dumps(new_hybrid, ensure_ascii=False)
            if content is None:
                new_content = str(new_hybrid.get("markdown") or "")
                fields["content"] = new_content

        if content is not None:
            new_content = content
            fields["content"] = content
            if new_mode == "hybrid" and hybridData is None:
                base_hybrid = dict(new_hybrid) if isinstance(new_hybrid, dict) else {"floatingObjects": []}
                base_hybrid["markdown"] = content
                new_hybrid = base_hybrid
                fields["hybrid_data"] = json.dumps(new_hybrid, ensure_ascii=False)

        if whiteboardData is not None:
            new_wb = dict(whiteboardData)
            if "elements" not in new_wb:
                new_wb["elements"] = []
            fields["whiteboard_data"] = json.dumps(new_wb, ensure_ascii=False)

        if tags is not None:
            fields["tags"] = json.dumps(self._clean_tags(tags), ensure_ascii=False)
        if pinned is not None:
            fields["pinned"] = 1 if pinned else 0
        if summary is not None:
            fields["summary"] = summary
        if group is not None:
            fields["note_group"] = self._clean_group(group)
        if categoryId is not None:
            cat_id = None if categoryId == 0 else int(categoryId)
            fields["category_id"] = cat_id
            if group is None:
                if cat_id is None:
                    fields["note_group"] = None
                else:
                    cat = self._category_lookup().get(cat_id)
                    if cat:
                        fields["note_group"] = cat["name"]

        if not fields:
            return self.get(note_id)

        if any(k in fields for k in ("title", "content", "editor_mode", "hybrid_data", "whiteboard_data")):
            bi_links = self.extract_note_links(new_mode, new_content, new_hybrid, new_wb)
            plain_index = self.build_plain_text_index(new_title, new_mode, new_content, new_hybrid, new_wb)
            fields["bi_links"] = json.dumps(bi_links, ensure_ascii=False)
            fields["plain_text_index"] = plain_index

        fields["updated_at"] = now_iso(self.timezone)
        assignments = ", ".join(f"{key}=?" for key in fields)
        with self.database.connect() as connection:
            cursor = connection.execute(
                f"UPDATE notes SET {assignments} WHERE id=?",
                (*fields.values(), note_id),
            )
        if cursor.rowcount == 0:
            return None
        return self.get(note_id)

    def delete(self, note_id: int) -> bool:
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT filename FROM note_attachments WHERE note_id=?", (note_id,)
            ).fetchall()
            cursor = connection.execute("DELETE FROM notes WHERE id=?", (note_id,))
        for row in rows:
            try:
                (self.image_dir / row["filename"]).unlink(missing_ok=True)
            except OSError:
                pass
        return cursor.rowcount > 0

    # ---- categories (OneNote 2-level tree) -------------------------------

    def list_categories(self) -> dict:
        with self.database.connect() as connection:
            cat_rows = connection.execute(
                "SELECT id, name, parent_id, sort_order, created_at, updated_at "
                "FROM note_categories ORDER BY sort_order ASC, id ASC"
            ).fetchall()
            count_rows = connection.execute(
                "SELECT category_id, COUNT(*) AS cnt FROM notes GROUP BY category_id"
            ).fetchall()
        counts: dict[int | None, int] = {
            (int(r["category_id"]) if r["category_id"] is not None else None): int(r["cnt"])
            for r in count_rows
        }
        notebooks: dict[int, dict] = {}
        sections: list[dict] = []
        for row in cat_rows:
            item = {
                "id": int(row["id"]),
                "name": row["name"],
                "parentId": int(row["parent_id"]) if row["parent_id"] is not None else None,
                "sortOrder": int(row["sort_order"] or 0),
                "noteCount": counts.get(int(row["id"]), 0),
                "created_at": row["created_at"],
                "updated_at": row["updated_at"],
            }
            if item["parentId"] is None:
                item["sections"] = []
                notebooks[item["id"]] = item
            else:
                sections.append(item)
        for sec in sections:
            parent = notebooks.get(sec["parentId"])
            if parent is not None:
                parent["sections"].append(sec)
                parent["noteCount"] += sec["noteCount"]
        return {
            "notebooks": list(notebooks.values()),
            "uncategorizedCount": counts.get(None, 0),
        }

    def create_category(self, name: str, parent_id: int | None = None, sort_order: int = 0) -> dict:
        clean_name = str(name or "").strip()[:60]
        if not clean_name:
            raise ValueError("分类名称不能为空")
        if parent_id is not None:
            with self.database.connect() as connection:
                parent = connection.execute(
                    "SELECT id, parent_id FROM note_categories WHERE id=?", (int(parent_id),)
                ).fetchone()
            if not parent:
                raise ValueError("所属笔记本不存在")
            if parent["parent_id"] is not None:
                raise ValueError("仅支持两级分类（笔记本 → 分区）")
            parent_id = int(parent_id)
        timestamp = now_iso(self.timezone)
        with self.database.connect() as connection:
            cursor = connection.execute(
                "INSERT INTO note_categories(name, parent_id, sort_order, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (clean_name, parent_id, int(sort_order), timestamp, timestamp),
            )
            cat_id = int(cursor.lastrowid)
        return {
            "id": cat_id,
            "name": clean_name,
            "parentId": parent_id,
            "sortOrder": int(sort_order),
            "noteCount": 0,
            "created_at": timestamp,
            "updated_at": timestamp,
        }

    def update_category(self, category_id: int, *, name: str | None = None,
                        parent_id: int | None = None, sort_order: int | None = None) -> dict | None:
        with self.database.connect() as connection:
            existing = connection.execute(
                "SELECT * FROM note_categories WHERE id=?", (category_id,)
            ).fetchone()
        if not existing:
            return None
        fields: dict[str, Any] = {}
        if name is not None:
            clean_name = name.strip()[:60]
            if not clean_name:
                raise ValueError("分类名称不能为空")
            fields["name"] = clean_name
        if parent_id is not None:
            if int(parent_id) == category_id:
                raise ValueError("不能将分类移动到自身下")
            fields["parent_id"] = int(parent_id)
        if sort_order is not None:
            fields["sort_order"] = int(sort_order)
        if not fields:
            return {
                "id": int(existing["id"]),
                "name": existing["name"],
                "parentId": existing["parent_id"],
                "sortOrder": int(existing["sort_order"] or 0),
            }
        fields["updated_at"] = now_iso(self.timezone)
        assignments = ", ".join(f"{k}=?" for k in fields)
        with self.database.connect() as connection:
            connection.execute(
                f"UPDATE note_categories SET {assignments} WHERE id=?",
                (*fields.values(), category_id),
            )
            if "name" in fields:
                connection.execute(
                    "UPDATE notes SET note_group=? WHERE category_id=?",
                    (fields["name"], category_id),
                )
            row = connection.execute(
                "SELECT * FROM note_categories WHERE id=?", (category_id,)
            ).fetchone()
        return {
            "id": int(row["id"]),
            "name": row["name"],
            "parentId": row["parent_id"],
            "sortOrder": int(row["sort_order"] or 0),
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }

    def delete_category(self, category_id: int) -> bool:
        with self.database.connect() as connection:
            child_ids = [
                int(r["id"])
                for r in connection.execute(
                    "SELECT id FROM note_categories WHERE parent_id=?", (category_id,)
                ).fetchall()
            ]
            affected_ids = [category_id, *child_ids]
            placeholders = ",".join("?" for _ in affected_ids)
            connection.execute(
                f"UPDATE notes SET category_id=NULL, note_group=NULL WHERE category_id IN ({placeholders})",
                affected_ids,
            )
            cursor = connection.execute(
                "DELETE FROM note_categories WHERE id=?", (category_id,)
            )
        return cursor.rowcount > 0

    # ---- links -----------------------------------------------------------

    def outgoing(self, note_id: int) -> list[dict]:
        note = self._stub_row(note_id)
        if not note:
            return []
        bi_links = self._parse_json_list(note["bi_links"])
        if not bi_links:
            editor_mode = note["editor_mode"] or "hybrid"
            hybrid_data = self._parse_json_obj(note["hybrid_data"])
            wb_data = self._parse_json_obj(note["whiteboard_data"])
            bi_links = self.extract_note_links(editor_mode, note["content"] or "", hybrid_data, wb_data)
        results: list[dict] = []
        for title in bi_links:
            target = self._resolve_title(title, exclude_id=note_id)
            results.append({
                "title": title,
                "note_id": target,
                "kind": "wiki",
                "exists": target is not None,
            })
        with self.database.connect() as connection:
            ai_rows = connection.execute(
                "SELECT target_note_id, reason FROM note_links "
                "WHERE source_note_id=? AND kind='ai'",
                (note_id,),
            ).fetchall()
        linked_ids = {item["note_id"] for item in results}
        for row in ai_rows:
            if row["target_note_id"] in linked_ids:
                continue
            stub = self._note_stub(row["target_note_id"])
            if stub:
                results.append({
                    "title": stub["title"], "note_id": stub["id"],
                    "kind": "ai", "exists": True, "reason": row["reason"],
                })
        return results

    def _stub_row(self, note_id: int):
        with self.database.connect() as connection:
            return connection.execute(
                "SELECT id, title, content, editor_mode, bi_links, hybrid_data, whiteboard_data FROM notes WHERE id=?",
                (note_id,),
            ).fetchone()

    def backlinks(self, note_id: int) -> list[dict]:
        current = self._stub_row(note_id)
        if not current:
            return []
        target = current["title"].strip().casefold()
        results: list[dict] = []
        seen: set[int] = set()
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT id, title, content, editor_mode, bi_links, hybrid_data, whiteboard_data "
                "FROM notes WHERE id<>?",
                (note_id,),
            ).fetchall()
        for row in rows:
            bi_links = self._parse_json_list(row["bi_links"])
            if not bi_links:
                bi_links = self.extract_note_links(
                    row["editor_mode"] or "hybrid",
                    row["content"] or "",
                    self._parse_json_obj(row["hybrid_data"]),
                    self._parse_json_obj(row["whiteboard_data"]),
                )
            titles = [t.strip().casefold() for t in bi_links]
            if target in titles:
                results.append({
                    "note_id": row["id"],
                    "title": row["title"],
                    "kind": "wiki",
                    "editorMode": row["editor_mode"] or "hybrid",
                })
                seen.add(row["id"])
        with self.database.connect() as connection:
            ai_rows = connection.execute(
                "SELECT source_note_id, reason FROM note_links "
                "WHERE target_note_id=? AND kind='ai'",
                (note_id,),
            ).fetchall()
        for row in ai_rows:
            if row["source_note_id"] in seen:
                continue
            stub = self._note_stub(row["source_note_id"])
            if stub:
                results.append({
                    "note_id": stub["id"], "title": stub["title"],
                    "kind": "ai", "reason": row["reason"],
                })
        return results

    def _store_ai_links(self, source_id: int, related: list[dict]) -> None:
        timestamp = now_iso(self.timezone)
        with self.database.connect() as connection:
            connection.execute("DELETE FROM note_links WHERE source_note_id=? AND kind='ai'", (source_id,))
            for item in related:
                connection.execute(
                    "INSERT OR IGNORE INTO note_links(source_note_id, target_note_id, kind, reason, created_at) "
                    "VALUES (?, ?, 'ai', ?, ?)",
                    (source_id, item["id"], item.get("reason"), timestamp),
                )

    # ---- AI --------------------------------------------------------------

    def _require(self, note_id: int) -> dict:
        note = self.get(note_id)
        if note is None:
            raise LookupError("笔记不存在")
        return note

    async def ai_summary(self, note_id: int, refresh: bool = False) -> dict:
        note = self._require(note_id)
        if note.get("summary") and not refresh:
            return {"summary": note["summary"], "cached": True}
        prompt = f"标题：{note['title']}\n\n正文：\n{note['content'] or '（空）'}"
        try:
            text = await self.provider.send_message(f"notes-summary-{note_id}", prompt, system=SUMMARY_SYSTEM)
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        self.update(note_id, summary=text.strip()[:1000])
        return {"summary": text.strip()[:1000]}

    async def ai_expand(self, note_id: int, instruction: str = "", selection: str = "") -> dict:
        note = self._require(note_id)
        parts = [f"标题：{note['title']}", f"笔记正文：\n{note['content'] or '（空）'}"]
        if selection.strip():
            parts.append(f"选中内容：\n{selection.strip()}")
        if instruction.strip():
            parts.append(f"用户指令：{instruction.strip()}")
        prompt = "\n\n".join(parts)
        try:
            text = await self.provider.send_message(f"notes-expand-{note_id}", prompt, system=EXPAND_SYSTEM)
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        return {"text": text.strip()}

    async def ai_tags(self, note_id: int) -> dict:
        note = self._require(note_id)
        if self.mock_ai:
            extracted: list[str] = list(note.get("tags") or [])
            content = note.get("content") or ""
            domain_match = re.search(r"(?m)^domain\s*:\s*(.+)$", content)
            if domain_match:
                extracted.append(domain_match.group(1).strip().strip("\"'"))
            for link in self.extract_links(content)[:2]:
                extracted.append(link)
            title_words = [
                tok for tok in re.split(r"[\s·：:（）()\-—/]+", note.get("title") or "")
                if len(tok.strip()) >= 2
            ]
            extracted.extend(title_words[:2])
            if not extracted:
                extracted.append("理工科笔记")
            tags = self._clean_tags(extracted)[:6]
            self.update(note_id, tags=tags)
            return {"tags": tags}
        prompt = f"标题：{note['title']}\n\n正文：\n{note['content'] or '（空）'}"
        try:
            raw = await self.provider.send_message(f"notes-tags-{note_id}", prompt, system=TAGS_SYSTEM)
            data = parse_agent_json(raw)
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        tags = self._clean_tags(data.get("tags"))
        self.update(note_id, tags=tags)
        return {"tags": tags}

    async def ai_organize(self, note_id: int, instruction: str = "") -> dict:
        try:
            note = self._require(note_id)
        except LookupError:
            return {"error": "not_found"}
        if not (note.get("content") or "").strip():
            return {"error": "empty_note", "detail": "笔记内容为空，无法整理"}
        prompt = f"标题：{note['title']}\n\n草稿：\n{note['content']}"
        if instruction.strip():
            prompt += f"\n\n用户要求：{instruction.strip()}"
        try:
            text = await self.provider.send_message(
                f"notes-organize-{note_id}", prompt, system=ORGANIZE_SYSTEM
            )
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        return {"text": text.strip()}

    # Subject-specific interpretation hints. "" / "general" keeps the default engine behaviour.
    SUBJECT_PROMPTS = {
        "general": "",
        "math": "数学语境：术语按数学规范翻译（函数、导数、极限、矩阵、积分、向量、概率等）；公式、符号、变量名、上下标原样保留，不翻译、不改写。",
        "physics": "物理语境：术语按物理学规范翻译（力学、动量、能量、电磁、热、量子、相对论等）；物理量符号与单位（如 m/s、kg、N、J、V）原样保留。",
        "chemistry": "化学语境：术语按化学规范翻译（元素、离子、化合物、有机/无机、反应、摩尔等）；化学式、元素符号、方程式、计量系数原样保留，不得改写。",
        "biology": "生物学语境：术语按生物学规范翻译（细胞、基因、蛋白、酶、生态、解剖等）；物种学名（拉丁双名）与基因/蛋白符号原样保留、斜体或大小写不变。",
    }

    def _translate_prompt(self, text: str, target: str, subject: str = "") -> tuple[str, str]:
        target_name = {"zh": "简体中文", "en": "English"}.get((target or "zh").lower(), "简体中文")
        system = (
            "你是实时同声传译引擎。只输出译文，不要解释、不要加引号、不要复述原文。"
            "保留数字、人名与专有名词；口语化、简洁、只翻一遍。"
        )
        hint = self.SUBJECT_PROMPTS.get((subject or "").strip().lower(), "")
        if hint:
            system += hint
        return system, f"把下面的内容翻译成{target_name}，只输出译文：\n{text}"

    async def _fast_translate(self, text: str, target: str) -> str | None:
        """免 key 的快速翻译（有道网页接口），约 0.2s；失败返回 None 由调用方回退。"""
        target_code = {"zh": "zh-CHS", "en": "en"}.get((target or "zh").lower(), "zh-CHS")
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.get(
                    "https://aidemo.youdao.com/trans",
                    params={"q": text, "from": "auto", "to": target_code},
                    headers={"User-Agent": "Mozilla/5.0"},
                )
                resp.raise_for_status()
                data = resp.json()
        except Exception:
            return None
        translation = data.get("translation")
        if isinstance(translation, list) and translation:
            return str(translation[0]).strip()
        if isinstance(translation, str) and translation.strip():
            return translation.strip()
        return None

    async def _official_translate(self, text: str, target: str, provider: str,
                                  app_id: str, app_key: str) -> str | None:
        provider = (provider or "").lower()
        if not app_id or not app_key:
            return None
        to_zh = (target or "zh").lower() != "en"
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                if provider == "youdao":
                    salt = uuid4().hex
                    curtime = str(int(time.time()))
                    trunc = text if len(text) <= 20 else text[:10] + str(len(text)) + text[-10:]
                    sign = hashlib.sha256((app_id + trunc + salt + curtime + app_key).encode()).hexdigest()
                    data = {"q": text, "from": "auto", "to": "zh-CHS" if to_zh else "en",
                            "appKey": app_id, "salt": salt, "sign": sign,
                            "signType": "v3", "curtime": curtime}
                    resp = await client.post("https://openapi.youdao.com/api", data=data)
                    resp.raise_for_status()
                    payload = resp.json()
                    if str(payload.get("errorCode")) != "0":
                        return None
                    tr = payload.get("translation")
                    return str(tr[0]).strip() if isinstance(tr, list) and tr else None
                if provider == "baidu":
                    salt = uuid4().hex
                    sign = hashlib.md5((app_id + text + salt + app_key).encode()).hexdigest()
                    params = {"q": text, "from": "auto", "to": "zh" if to_zh else "en",
                              "appid": app_id, "salt": salt, "sign": sign}
                    resp = await client.get("https://fanyi-api.baidu.com/api/trans/vip/translate", params=params)
                    resp.raise_for_status()
                    payload = resp.json()
                    res = payload.get("trans_result")
                    return str(res[0].get("dst", "")).strip() if isinstance(res, list) and res else None
        except Exception:
            return None
        return None

    async def _translate_once(self, text: str, target: str, model: str, engine: str,
                              provider: str, app_id: str, app_key: str) -> str | None:
        if engine == "custom":
            official = await self._official_translate(text, target, provider, app_id, app_key)
            if official:
                return official
            # 自定义失败：继续按自动（快速→大模型）兜底
        elif engine != "llm":
            fast = await self._fast_translate(text, target)
            if fast:
                return fast
            if engine == "fast":
                return None
        return None

    async def translate(self, text: str, target: str = "zh", model: str = "", engine: str = "",
                        provider: str = "", app_id: str = "", app_key: str = "",
                        subject: str = "") -> dict:
        text = (text or "").strip()
        if not text:
            return {"text": ""}
        # A specialised subject needs a prompt, so skip the fast/official engines
        # (which have no prompt) and go straight to the AI model.
        specialized = bool(subject) and subject.strip().lower() != "general"
        once = None if (specialized and engine in ("", "llm")) else await self._translate_once(
            text, target, model, engine, provider, app_id, app_key)
        if once:
            return {"text": once}
        system, prompt = self._translate_prompt(text, target, subject)
        try:
            out = await self.provider.send_message(
                f"notes-translate-{uuid4().hex[:8]}", prompt, system=system, model=(model or None)
            )
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        return {"text": out.strip()}

    async def translate_stream(self, text: str, target: str = "zh", model: str = "", engine: str = "",
                               provider: str = "", app_id: str = "", app_key: str = "",
                               subject: str = ""):
        text = (text or "").strip()
        if not text:
            return
        specialized = bool(subject) and subject.strip().lower() != "general"
        once = None if (specialized and engine in ("", "llm")) else await self._translate_once(
            text, target, model, engine, provider, app_id, app_key)
        if once:
            yield once
            return
        system, prompt = self._translate_prompt(text, target, subject)
        streamer = getattr(self.provider, "send_message_stream", None)
        if streamer is None:
            result = await self.translate(text, target, model, engine, provider, app_id, app_key, subject)
            if result.get("text"):
                yield result["text"]
            return
        async for piece in streamer(f"notes-translate-{uuid4().hex[:8]}", prompt, system=system, model=(model or None)):
            yield piece

    async def ai_related(self, note_id: int, limit: int = 5) -> dict:
        note = self._require(note_id)
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT id, title, summary, content FROM notes WHERE id<>? ORDER BY updated_at DESC LIMIT 200",
                (note_id,),
            ).fetchall()
        catalog = [
            {"id": row["id"], "title": row["title"],
             "summary": (row["summary"] or self._snippet(row["content"], 160))}
            for row in rows
        ]
        if not catalog:
            self._store_ai_links(note_id, [])
            return {"related": []}
        prompt = json.dumps({
            "current": {"title": note["title"], "content": (note["content"] or "")[:4000]},
            "candidates": catalog,
        }, ensure_ascii=False)
        try:
            raw = await self.provider.send_message(f"notes-related-{note_id}", prompt, system=RELATED_SYSTEM)
            data = parse_agent_json(raw)
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        valid_ids = {item["id"] for item in catalog}
        related: list[dict] = []
        for item in data.get("related", []):
            try:
                rid = int(item.get("id"))
            except (TypeError, ValueError):
                continue
            if rid not in valid_ids or any(existing["id"] == rid for existing in related):
                continue
            related.append({"id": rid, "reason": str(item.get("reason") or "")[:300]})
            if len(related) >= limit:
                break
        self._store_ai_links(note_id, related)
        enriched = []
        for item in related:
            stub = self._note_stub(item["id"])
            if stub:
                enriched.append({"note_id": stub["id"], "title": stub["title"], "reason": item["reason"]})
        return {"related": enriched}

    # ---- handwriting / PDF attachments ----------------------------------

    def _save_attachment(self, note_id: int, data: bytes, ext: str, mime: str) -> str:
        filename = f"{uuid4().hex}.{ext}"
        self.image_dir.mkdir(parents=True, exist_ok=True)
        (self.image_dir / filename).write_bytes(data)
        with self.database.connect() as connection:
            connection.execute(
                "INSERT INTO note_attachments(note_id, filename, mime, size, created_at) VALUES (?,?,?,?,?)",
                (note_id, filename, mime, len(data), now_iso(self.timezone)),
            )
        return filename

    def save_handwriting_image(self, note_id: int, data_url: str, max_bytes: int = MAX_IMAGE_BYTES) -> tuple[str, str]:
        match = _DATA_URL.match((data_url or "").strip())
        if not match:
            raise ValueError("文件格式不正确，请上传图片或 PDF")
        mime = match.group(1).lower()
        if mime not in ALLOWED_IMAGE_TYPES:
            raise ValueError("仅支持 PNG / JPEG / WEBP / GIF 图片或 PDF")
        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError("文件数据损坏") from exc
        if not raw:
            raise ValueError("文件内容为空")
        if len(raw) > max_bytes:
            raise ValueError("图片过大，请压缩到 8MB 以内")
        filename = self._save_attachment(note_id, raw, ALLOWED_IMAGE_TYPES[mime], mime)
        return filename, mime

    def save_document(self, note_id: int, data: bytes, ext: str, mime: str) -> str:
        return self._save_attachment(note_id, data, ext, mime)

    def render_pdf_pages(self, data: bytes, max_pages: int = 40) -> tuple[list[bytes], int]:
        return self._render_pdf_pages(data, max_pages=max_pages)

    def save_image(self, note_id: int, data_url: str) -> dict:
        if self.get(note_id) is None:
            return {"error": "not_found"}
        filename, _mime = self.save_handwriting_image(note_id, data_url)
        url = f"/api/notes/{note_id}/images/{filename}"
        return {"url": url, "image_url": url, "image_markdown": f"![绘图]({url})"}

    def image_path(self, note_id: int, filename: str) -> Path | None:
        if not _ATTACHMENT_NAME.fullmatch(filename or ""):
            return None
        with self.database.connect() as connection:
            row = connection.execute(
                "SELECT filename FROM note_attachments WHERE note_id=? AND filename=?",
                (note_id, filename),
            ).fetchone()
        if not row:
            return None
        return self.image_dir / filename

    def _vision_model(self) -> str | None:
        if not self.ai_settings:
            return None
        connection = self.ai_settings.connection()
        return (connection.get("vision_model_id") or "").strip() or connection.get("model_id")

    async def _transcribe_image(self, note_id: int, page, data_url: str) -> str:
        prompt = "请把这张手写/拍摄材料转写为 Markdown（数学公式用 LaTeX）。"
        suffix = f"-p{page}" if page else ""
        return await self.provider.send_message(
            f"notes-ocr-{note_id}{suffix}-{uuid4().hex[:6]}", prompt,
            system=HANDWRITING_SYSTEM, images=[data_url], model=self._vision_model(),
        )

    @staticmethod
    def _render_pdf_pages(raw: bytes, max_pages: int = MAX_PDF_PAGES,
                          target_width: int = 1400, max_height: int = 2200) -> tuple[list[bytes], int]:
        import io

        import pypdfium2 as pdfium

        document = pdfium.PdfDocument(raw)
        try:
            total = len(document)
            rendered: list[bytes] = []
            for index in range(min(total, max_pages)):
                page = document[index]
                width, height = page.get_size()
                scale = min(target_width / max(width, 1), max_height / max(height, 1))
                scale = max(1.0, min(scale, 4.0))
                image = page.render(scale=scale).to_pil().convert("RGB")
                buffer = io.BytesIO()
                image.save(buffer, format="PNG")
                rendered.append(buffer.getvalue())
            return rendered, total
        finally:
            document.close()

    async def _handwriting_pdf(self, note_id: int, raw: bytes,
                               progress: Callable[[int, int, str], None]) -> dict:
        if not raw:
            return {"error": "invalid_image", "detail": "文件内容为空"}
        if len(raw) > MAX_PDF_BYTES:
            return {"error": "invalid_image", "detail": "PDF 过大，请控制在 20MB 以内"}
        try:
            pages, total = self._render_pdf_pages(raw)
        except Exception as exc:  # 解析/渲染失败（含依赖缺失）
            return {"error": "invalid_image", "detail": f"PDF 解析失败：{str(exc)[:120]}"}
        if not pages:
            return {"error": "invalid_image", "detail": "PDF 没有可识别的页面"}
        pdf_name = self._save_attachment(note_id, raw, "pdf", PDF_MIME)
        texts: list[str] = []
        image_lines: list[str] = []
        images_meta: list[dict] = []
        for index, png in enumerate(pages, start=1):
            progress(index - 1, len(pages), f"正在识别第 {index}/{len(pages)} 页…")
            page_name = self._save_attachment(note_id, png, "png", "image/png")
            url = f"/api/notes/{note_id}/images/{page_name}"
            page_url = "data:image/png;base64," + base64.b64encode(png).decode()
            try:
                text = await self._transcribe_image(note_id, index, page_url)
            except AIProviderError as exc:
                return {"error": "ai_unavailable", "detail": str(exc)}
            texts.append(f"## 第 {index} 页\n\n{text.strip()}")
            image_lines.append(f"![手写材料 第{index}页]({url})")
            images_meta.append({"page": index, "url": url})
            progress(index, len(pages), f"已识别 {index}/{len(pages)} 页")
        tail = ""
        if total > len(pages):
            tail = f"\n\n> 共 {total} 页，仅识别了前 {len(pages)} 页。"
        return {
            "text": "\n\n".join(texts) + tail,
            "image_markdown": "\n\n".join(image_lines),
            "images": images_meta,
            "page_count": total,
            "rendered_pages": len(pages),
            "image_url": images_meta[0]["url"],
            "filename": pdf_name,
            "kind": "pdf",
        }

    async def _process_handwriting(self, note_id: int, data_url: str,
                                   progress: Callable[[int, int, str], None]) -> dict:
        match = _DATA_URL.match((data_url or "").strip())
        if not match:
            return {"error": "invalid_image", "detail": "文件格式不正确，请上传图片或 PDF"}
        mime = match.group(1).lower()
        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except (binascii.Error, ValueError):
            return {"error": "invalid_image", "detail": "文件数据损坏"}
        if mime == PDF_MIME:
            return await self._handwriting_pdf(note_id, raw, progress)
        if mime not in ALLOWED_IMAGE_TYPES:
            return {"error": "invalid_image", "detail": "仅支持 PNG / JPEG / WEBP / GIF 图片或 PDF"}
        progress(0, 1, "正在识别手写材料…")
        filename, _ = self.save_handwriting_image(note_id, data_url)
        try:
            text = await self._transcribe_image(note_id, None, data_url)
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        url = f"/api/notes/{note_id}/images/{filename}"
        progress(1, 1, "识别完成")
        return {
            "text": text.strip(),
            "image_markdown": f"![手写材料]({url})",
            "image_url": url,
            "images": [{"page": 1, "url": url}],
            "filename": filename,
            "kind": "image",
        }

    # ---- background jobs (避免长请求超时) --------------------------------

    def _new_job(self, note_id: int, kind: str) -> str:
        job_id = uuid4().hex
        self._jobs[job_id] = {
            "id": job_id, "note_id": note_id, "kind": kind, "status": "running",
            "progress": 0.0, "done": 0, "total": 0, "message": "准备中…",
            "result": None, "error": None,
        }
        if len(self._jobs) > 100:
            for stale in list(self._jobs)[:-100]:
                self._jobs.pop(stale, None)
                self._job_tasks.pop(stale, None)
        return job_id

    def job_status(self, job_id: str) -> dict | None:
        job = self._jobs.get(job_id)
        if job is None:
            return None
        return {
            "id": job["id"], "status": job["status"], "progress": job["progress"],
            "done": job["done"], "total": job["total"], "message": job["message"],
            "error": job["error"], "result": job["result"],
        }

    async def _run_handwriting(self, job_id: str, note_id: int, data_url: str) -> None:
        job = self._jobs[job_id]

        def progress(done: int, total: int, message: str) -> None:
            job["done"] = done
            job["total"] = total
            job["progress"] = (done / total) if total else 0.0
            job["message"] = message

        try:
            result = await self._process_handwriting(note_id, data_url, progress)
            if result.get("error"):
                job.update(status="error", error=result.get("detail") or result.get("error"),
                           message=result.get("detail") or "识别失败")
            else:
                job.update(status="done", result=result, progress=1.0, done=1,
                           total=max(job["total"], 1), message="识别完成")
        except Exception as exc:  # noqa: BLE001 - 后台任务需兜底，避免静默失败
            job.update(status="error", error=f"{type(exc).__name__}: {str(exc)[:160]}", message="识别失败")

    def start_handwriting(self, note_id: int, data_url: str) -> dict:
        try:
            self._require(note_id)
        except LookupError:
            return {"error": "not_found"}
        match = _DATA_URL.match((data_url or "").strip())
        if not match:
            return {"error": "invalid_image", "detail": "文件格式不正确，请上传图片或 PDF"}
        mime = match.group(1).lower()
        if mime != PDF_MIME and mime not in ALLOWED_IMAGE_TYPES:
            return {"error": "invalid_image", "detail": "仅支持 PNG / JPEG / WEBP / GIF 图片或 PDF"}
        job_id = self._new_job(note_id, "handwriting")
        self._job_tasks[job_id] = asyncio.create_task(self._run_handwriting(job_id, note_id, data_url))
        return {"job_id": job_id, "status": "running"}

    async def chat(self, question: str, conversation_id: str = "notes-chat") -> dict:
        notes = self.list_notes()
        scored = sorted(
            ((self._score(question, note), note) for note in notes),
            key=lambda pair: pair[0], reverse=True,
        )
        picked = [note for score, note in scored if score > 0][:6] or [n for _, n in scored[:4]]
        if not picked:
            context = "（知识库还没有笔记）"
        else:
            blocks = []
            for note in picked:
                blocks.append(f"### {note['title']}\n{(note['content'] or '')[:1500]}")
            context = "\n\n".join(blocks)
        system = f"{CHAT_SYSTEM}\n\n可引用的笔记片段：\n{context}"
        try:
            reply = await self.provider.send_message(conversation_id, question, system=system)
        except AIProviderError as exc:
            return {"error": "ai_unavailable", "detail": str(exc)}
        return {
            "reply": reply.strip(),
            "sources": [{"note_id": note["id"], "title": note["title"]} for note in picked],
        }

    @staticmethod
    def _score(query: str, note: dict) -> int:
        tokens = NoteService._tokens(query)
        if not tokens:
            return 0
        haystack = f"{note['title']}\n{note.get('content') or ''}".casefold()
        return sum(1 for token in tokens if token in haystack)

    @staticmethod
    def _tokens(text: str) -> list[str]:
        lowered = (text or "").casefold()
        tokens = re.findall(r"[a-z0-9]{2,}", lowered)
        cjk = re.findall(r"[\u4e00-\u9fff]", lowered)
        tokens.extend("".join(cjk[i:i + 2]) for i in range(len(cjk) - 1))
        return list(dict.fromkeys(tokens))
