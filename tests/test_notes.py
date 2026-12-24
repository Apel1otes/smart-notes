import json
import sqlite3
import time
from pathlib import Path

from fastapi.testclient import TestClient

from smart_notes.backend import note_docs
from smart_notes.backend.database import Database
from smart_notes.backend.main import create_app


ONE_PIXEL_PNG = (
    "data:image/png;base64,"
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


def _poll_job(client: TestClient, started, timeout: float = 10.0):
    assert started.status_code == 200, started.text
    job_id = started.json()["job_id"]
    deadline = time.time() + timeout
    while time.time() < deadline:
        job = client.get(f"/api/notes/jobs/{job_id}").json()
        if job["status"] != "running":
            return job
        time.sleep(0.02)
    raise AssertionError("job did not finish")


def test_standalone_pages_health_and_version(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        for route in ("/", "/notes"):
            resp = client.get(route)
            assert resp.status_code == 200
            html = resp.text
            assert 'id="api-settings-dialog"' in html
            assert 'id="theme-select"' in html
            assert 'id="lang-toggle"' in html
            assert "Westlake_Logo" not in html
            assert 'href="/assignments"' not in html

        health = client.get("/api/health").json()
        assert health["backend"] == "healthy"
        assert health["database"] == "healthy"
        assert health["ai"]["healthy"] is True

        version = client.get("/api/app/version").json()
        assert version["app_id"] == "smart-notes"
        assert version["api_schema"] == 1

        guard = client.get("/app-version-guard.js")
        assert guard.status_code == 200
        assert "smart-notes-lang" in guard.text

        # Phase 1A: independent theme.css, 5 valid non-empty icons, Cmd+K palette & 4 STEM templates
        theme = client.get("/static/theme.css")
        assert theme.status_code == 200
        assert "--wb-dot-color" in theme.text

        for icon_name in (
            "mode-hybrid.png",
            "mode-whiteboard.png",
            "notebook.png",
            "bi-link.png",
            "empty-notes.png",
        ):
            icon_resp = client.get(f"/static/assets/icons/notes/{icon_name}")
            assert icon_resp.status_code == 200, icon_name
            assert len(icon_resp.content) > 100, f"{icon_name} should not be empty"
            assert icon_resp.content[:8] == b"\x89PNG\r\n\x1a\n", f"{icon_name} must be a valid PNG"

        root_html = client.get("/").text
        assert 'id="cmd-palette-dialog"' in root_html
        for tpl in ("concept", "paper", "experiment", "error_review"):
            assert f'data-tpl="{tpl}"' in root_html


def test_image_upload_returns_both_url_and_image_url(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post("/api/notes", json={"title": "图片测试", "content": ""}).json()
        res = client.post(f"/api/notes/{note['id']}/images", json={"image": ONE_PIXEL_PNG})
        assert res.status_code == 201
        data = res.json()
        assert data["url"] == data["image_url"]
        assert data["url"].startswith(f"/api/notes/{note['id']}/images/")


def test_plugin_manifest_endpoint_and_file(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        manifest = client.get("/api/plugin/manifest").json()

    assert manifest["id"] == "smart-notes"
    assert manifest["health_path"] == "/api/health"
    assert manifest["auth_type"] == "none"
    actions = {action["id"]: action for action in manifest["actions"]}
    assert set(actions) == {"search_notes", "list_tags", "create_note"}
    assert actions["search_notes"]["method"] == "GET" and actions["search_notes"]["risk"] == "read"
    assert actions["list_tags"]["method"] == "GET" and actions["list_tags"]["risk"] == "read"
    assert actions["create_note"]["method"] == "POST" and actions["create_note"]["risk"] == "write"

    file_manifest = json.loads(
        (Path(__file__).resolve().parents[1] / "plugin.json").read_text(encoding="utf-8")
    )
    assert file_manifest["id"] == "smart-notes"
    assert file_manifest["base_url"] == "http://127.0.0.1:8010"


def test_ai_settings_persistence_and_redaction(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        initial = client.get("/api/ai-settings").json()
        assert initial["api_key_configured"] is True
        assert initial["api_key_hint"].endswith("only")

        updated = client.put(
            "/api/ai-settings",
            json={
                "base_url": "https://api.deepseek.com/v1",
                "model_id": "deepseek-chat",
                "vision_model_id": "qwen-vl-max",
                "api_key": "sk-secret-9876",
                "auth_type": "bearer",
                "chat_path": "/chat/completions",
                "models_path": "/models",
                "timeout_seconds": 60,
                "clear_api_key": False,
            },
        )
        assert updated.status_code == 200
        body = updated.json()
        assert body["settings"]["base_url"] == "https://api.deepseek.com/v1"
        assert body["settings"]["vision_model_id"] == "qwen-vl-max"
        assert body["settings"]["api_key_hint"].endswith("9876")

        saved_json = (settings.database_path.parent / "ai-settings.json").read_text(encoding="utf-8")
        assert "sk-secret-9876" not in saved_json

        cleared = client.put(
            "/api/ai-settings",
            json={
                "base_url": "https://api.deepseek.com/v1",
                "model_id": "deepseek-chat",
                "clear_api_key": True,
            },
        )
        assert cleared.status_code == 200
        assert cleared.json()["settings"]["api_key_configured"] is False


def test_cross_origin_write_is_rejected(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        resp = client.post(
            "/api/notes",
            json={"title": "Blocked", "content": "nope"},
            headers={"Origin": "https://evil.example"},
        )
        assert resp.status_code == 403


def test_note_crud_and_wiki_backlinks(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        target = client.post("/api/notes", json={"title": "数据结构", "content": "数组与链表"}).json()
        source = client.post(
            "/api/notes",
            json={"title": "算法入门", "content": "先复习 [[数据结构]]，再练习排序。"},
        ).json()

        detail = client.get(f"/api/notes/{source['id']}").json()
        links = detail["links"]
        assert len(links) == 1
        assert links[0]["title"] == "数据结构"
        assert links[0]["note_id"] == target["id"]
        assert links[0]["exists"] is True

        backlinks = client.get(f"/api/notes/{target['id']}").json()["backlinks"]
        assert [item["note_id"] for item in backlinks] == [source["id"]]

        updated = client.put(
            f"/api/notes/{source['id']}",
            json={"content": "先复习 [[数据结构]]，再练习排序与查找。"},
        )
        assert updated.status_code == 200
        assert "查找" in updated.json()["content"]

        assert client.get("/api/notes", params={"query": "排序"}).json()[0]["id"] == source["id"]

        assert client.delete(f"/api/notes/{source['id']}").status_code == 200
        assert client.get(f"/api/notes/{target['id']}").json()["backlinks"] == []


def test_missing_wiki_target_reports_not_created(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post(
            "/api/notes", json={"title": "草稿", "content": "待写 [[尚未建立的笔记]]"}
        ).json()
        links = client.get(f"/api/notes/{note['id']}").json()["links"]
        assert links[0]["exists"] is False
        assert links[0]["note_id"] is None


def test_note_ai_summary_tags_and_expand(settings, provider):
    provider.add("这是摘要。", '{"tags":["图论","算法"]}', "扩写后的段落。")
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post(
            "/api/notes", json={"title": "最短路", "content": "Dijkstra 与 Bellman-Ford"}
        ).json()
        note_id = note["id"]

        summary = client.post(f"/api/notes/{note_id}/ai/summary").json()
        assert summary["summary"] == "这是摘要。"
        assert client.get(f"/api/notes/{note_id}").json()["summary"] == "这是摘要。"

        tags = client.post(f"/api/notes/{note_id}/ai/tags").json()
        assert tags["tags"] == ["图论", "算法"]

        expanded = client.post(
            f"/api/notes/{note_id}/ai/expand",
            json={"instruction": "补充复杂度", "selection": "Dijkstra"},
        ).json()
        assert expanded["text"] == "扩写后的段落。"


def test_note_ai_related_and_chat(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        other = client.post("/api/notes", json={"title": "动态规划", "content": "状态转移"}).json()
        note = client.post("/api/notes", json={"title": "背包问题", "content": "01 背包"}).json()

        provider.add('{"related":[{"id":%d,"reason":"都涉及最优子结构"}]}' % other["id"])
        related = client.post(f"/api/notes/{note['id']}/ai/related").json()
        assert related["related"][0]["note_id"] == other["id"]
        assert related["related"][0]["title"] == "动态规划"

        provider.add("你记录过 01 背包。")
        chat = client.post("/api/notes/chat", json={"question": "我记过哪些背包问题？"}).json()
        assert chat["reply"] == "你记录过 01 背包。"
        assert any(source["note_id"] == note["id"] for source in chat["sources"])


def test_ai_organize_sections_draft(settings, provider):
    provider.add("## 关键要点\n\n- 第一条\n\n## 待办\n\n1. 第二条")
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post(
            "/api/notes", json={"title": "会议草稿", "content": "第一 第二 乱糟糟"}
        ).json()
        result = client.post(
            f"/api/notes/{note['id']}/ai/organize", json={"instruction": "按主题分节"}
        )
        assert result.status_code == 200
        assert "## 关键要点" in result.json()["text"]
        assert "按主题分节" in provider.prompts[-1]

        empty = client.post("/api/notes", json={"title": "空草稿", "content": ""}).json()
        assert client.post(f"/api/notes/{empty['id']}/ai/organize", json={}).status_code == 422
        assert client.post("/api/notes/999999/ai/organize", json={}).status_code == 404


def test_handwriting_pdf_renders_each_page_to_image(settings, provider):
    import base64
    import io

    import pypdfium2 as pdfium

    document = pdfium.PdfDocument.new()
    document.new_page(300, 200)
    document.new_page(300, 200)
    buffer = io.BytesIO()
    document.save(buffer)
    document.close()
    pdf_url = "data:application/pdf;base64," + base64.b64encode(buffer.getvalue()).decode()

    provider.add("第一页内容", "第二页内容")
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post("/api/notes", json={"title": "扫描件", "content": ""}).json()
        started = client.post(f"/api/notes/{note['id']}/handwriting", json={"image": pdf_url})
        job = _poll_job(client, started)
        assert job["status"] == "done", job
        data = job["result"]
        assert data["kind"] == "pdf"
        assert data["page_count"] == 2
        assert "第一页内容" in data["text"] and "第二页内容" in data["text"]
        assert data["image_markdown"].count("![手写材料 第") == 2
        for item in data["images"]:
            image = client.get(item["url"])
            assert image.status_code == 200
            assert image.headers["content-type"].startswith("image/png")
        pdf_response = client.get(f"/api/notes/{note['id']}/images/{data['filename']}")
        assert pdf_response.status_code == 200
        assert pdf_response.headers["content-type"].startswith("application/pdf")
        assert provider.images[-1][0].startswith("data:image/png;base64,")


def test_handwriting_ocr_saves_image_and_returns_markdown(settings, provider):
    provider.add("识别结果：\n\n$$E = mc^2$$")
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post("/api/notes", json={"title": "手写材料", "content": ""}).json()
        started = client.post(f"/api/notes/{note['id']}/handwriting", json={"image": ONE_PIXEL_PNG})
        job = _poll_job(client, started)
        assert job["status"] == "done", job
        data = job["result"]
        assert "$$E = mc^2$$" in data["text"]
        assert data["image_url"].startswith(f"/api/notes/{note['id']}/images/")
        assert data["image_markdown"] == f"![手写材料]({data['image_url']})"
        image = client.get(data["image_url"])
        assert image.status_code == 200
        assert image.headers["content-type"].startswith("image/png")
        assert provider.images[-1] == [ONE_PIXEL_PNG]
        bad = client.post(
            f"/api/notes/{note['id']}/handwriting",
            json={"image": "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="},
        )
        assert bad.status_code == 422


def test_docx_export_and_import_roundtrip(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        note = client.post(
            "/api/notes",
            json={"title": "物理笔记", "content": "# 力学\n\n牛顿第二定律 **F = ma**\n\n- 惯性参考系"},
        ).json()
        exported = client.get(f"/api/notes/{note['id']}/export.docx")
        assert exported.status_code == 200
        assert exported.content[:2] == b"PK"

        imported = client.post(
            "/api/notes/import?filename=physics.docx",
            content=exported.content,
            headers={
                "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            },
        )
        assert imported.status_code == 201
        parsed = imported.json()
        assert parsed["title"] == "物理笔记"
        assert "F = ma" in parsed["content"]


def test_note_grouping(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        a = client.post("/api/notes", json={"title": "高数", "content": "极限", "group": "数学"}).json()
        b = client.post("/api/notes", json={"title": "线代", "content": "矩阵", "group": "数学"}).json()
        c = client.post("/api/notes", json={"title": "随笔", "content": "杂记"}).json()
        assert a["group"] == "数学" and b["group"] == "数学" and c["group"] is None

        math = client.get("/api/notes", params={"group": "数学"}).json()
        assert {n["id"] for n in math} == {a["id"], b["id"]}

        ungrouped = client.get("/api/notes", params={"group": "__none__"}).json()
        assert {n["id"] for n in ungrouped} == {c["id"]}

        summary = client.get("/api/notes/groups").json()
        assert summary["ungrouped"] == 1
        assert {"group": "数学", "count": 2} in summary["groups"]

        moved = client.put(f"/api/notes/{c['id']}", json={"group": "语文"}).json()
        assert moved["group"] == "语文"

        cleared = client.put(f"/api/notes/{b['id']}", json={"group": ""}).json()
        assert cleared["group"] is None


def test_translate_subject_injects_specialised_prompt(settings, provider):
    provider.add("theorem", "force", "cell")
    app = create_app(settings, provider)
    with TestClient(app) as client:
        math = client.post(
            "/api/notes/translate",
            json={"text": "定理", "target": "en", "engine": "llm", "subject": "math"},
        ).json()
        assert math["text"] == "theorem"
        assert "数学语境" in (provider.systems[-1] or "")

        client.post(
            "/api/notes/translate",
            json={"text": "力", "target": "en", "engine": "llm", "subject": "physics"},
        )
        assert "物理语境" in (provider.systems[-1] or "")

        client.post(
            "/api/notes/translate",
            json={"text": "细胞", "target": "en", "engine": "llm"},
        )
        assert "语境" not in (provider.systems[-1] or "")


def test_handwriting_requires_existing_note_and_image_is_removed_with_note(settings, provider):
    provider.add("手写内容")
    app = create_app(settings, provider)
    with TestClient(app) as client:
        assert client.post("/api/notes/9999/handwriting", json={"image": ONE_PIXEL_PNG}).status_code == 404
        note = client.post("/api/notes", json={"title": "图", "content": ""}).json()
        started = client.post(f"/api/notes/{note['id']}/handwriting", json={"image": ONE_PIXEL_PNG})
        job = _poll_job(client, started)
        assert job["status"] == "done", job
        image_url = job["result"]["image_url"]
        assert client.delete(f"/api/notes/{note['id']}").status_code == 200
        assert client.get(image_url).status_code == 404


def test_unified_model_hybrid_and_whiteboard_bilinks(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        target = client.post(
            "/api/notes", json={"title": "线性代数", "content": "矩阵与特征值"}
        ).json()
        assert target["editorMode"] == "hybrid"
        assert target["hybridData"]["markdown"] == "矩阵与特征值"
        assert target["hybridData"]["floatingObjects"] == []
        assert "矩阵与特征值" in target["plainTextIndex"]

        wb = client.post(
            "/api/notes",
            json={
                "title": "思维导图白板",
                "editorMode": "whiteboard",
                "whiteboardData": {
                    "elements": [
                        {
                            "id": "t1",
                            "type": "text",
                            "x": 100,
                            "y": 100,
                            "text": "核心概念：[[线性代数]] 与 [[尚未创建白板目标]]",
                        },
                        {"id": "r1", "type": "rect", "x": 50, "y": 50, "width": 120, "height": 80},
                    ],
                    "appState": {"panX": 0, "panY": 0, "zoom": 1},
                    "files": {},
                },
            },
        ).json()
        assert wb["editorMode"] == "whiteboard"
        assert wb["biLinks"] == ["线性代数", "尚未创建白板目标"]
        assert "核心概念" in wb["plainTextIndex"]
        assert any(link["note_id"] == target["id"] and link["exists"] for link in wb["links"])
        assert any(link["title"] == "尚未创建白板目标" and not link["exists"] for link in wb["links"])

        target_detail = client.get(f"/api/notes/{target['id']}").json()
        assert [b["note_id"] for b in target_detail["backlinks"]] == [wb["id"]]
        assert target_detail["backlinks"][0]["editorMode"] == "whiteboard"

        found = client.get("/api/notes", params={"query": "核心概念"}).json()
        assert [n["id"] for n in found] == [wb["id"]]


def test_onenote_two_level_categories_and_note_move(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        nb = client.post("/api/notes/categories", json={"name": "大一课程"}).json()
        sec = client.post("/api/notes/categories", json={"name": "微积分", "parentId": nb["id"]}).json()

        assert (
            client.post("/api/notes/categories", json={"name": "子子分区", "parentId": sec["id"]}).status_code
            == 422
        )

        note = client.post(
            "/api/notes",
            json={"title": "泰勒展开", "content": "麦克劳林公式", "categoryId": sec["id"]},
        ).json()
        assert note["categoryId"] == sec["id"]
        assert note["notebookName"] == "大一课程"
        assert note["sectionName"] == "微积分"

        assert [n["id"] for n in client.get("/api/notes", params={"category_id": nb["id"]}).json()] == [note["id"]]
        assert [n["id"] for n in client.get("/api/notes", params={"category_id": sec["id"]}).json()] == [note["id"]]

        client.put(f"/api/notes/categories/{sec['id']}", json={"name": "高等数学"})
        tree = client.get("/api/notes/categories").json()
        assert tree["notebooks"][0]["noteCount"] == 1
        assert tree["notebooks"][0]["sections"][0]["name"] == "高等数学"

        assert client.delete(f"/api/notes/categories/{nb['id']}").status_code == 200
        after = client.get(f"/api/notes/{note['id']}").json()
        assert after["categoryId"] is None
        assert [n["id"] for n in client.get("/api/notes", params={"category_id": 0}).json()] == [note["id"]]


def test_legacy_notes_migration_to_v20(tmp_path):
    db_path = tmp_path / "legacy_notes.db"
    conn = sqlite3.connect(db_path)
    conn.execute(
        "CREATE TABLE notes (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, "
        "content TEXT NOT NULL DEFAULT '', summary TEXT, tags TEXT, pinned INTEGER NOT NULL DEFAULT 0, "
        "note_group TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)"
    )
    conn.execute(
        "INSERT INTO notes(title, content, note_group, created_at, updated_at) "
        "VALUES ('历史笔记', '关联 [[目标笔记]] 正文', '化学复习', '2026-10-01T10:00:00', '2026-10-01T10:00:00')"
    )
    conn.commit()
    conn.close()

    Database(db_path).initialize()

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrated = conn.execute("SELECT * FROM notes WHERE title='历史笔记'").fetchone()
    assert migrated["editor_mode"] == "hybrid"
    assert '"markdown": "关联 [[目标笔记]] 正文"' in migrated["hybrid_data"]
    assert '"目标笔记"' in migrated["bi_links"]
    assert "历史笔记" in migrated["plain_text_index"]
    assert migrated["category_id"] is not None
    sec = conn.execute("SELECT * FROM note_categories WHERE id=?", (migrated["category_id"],)).fetchone()
    assert sec["name"] == "化学复习"
    assert sec["parent_id"] is not None
    conn.close()


def test_phase2_whiteboard_frames_and_edges_indexed(settings, provider):
    app = create_app(settings, provider)
    with TestClient(app) as client:
        target = client.post("/api/notes", json={"title": "线性代数", "content": "特征值分解"}).json()
        wb = client.post(
            "/api/notes",
            json={
                "title": "拓扑白板",
                "editorMode": "whiteboard",
                "whiteboardData": {
                    "nodes": [
                        {
                            "id": "c1",
                            "kind": "card",
                            "cardId": str(target["id"]),
                            "x": 10,
                            "y": 10,
                            "width": 240,
                            "height": 120,
                        }
                    ],
                    "frames": [
                        {"id": "f1", "title": "特征值推导分组", "x": 0, "y": 0, "width": 500, "height": 300}
                    ],
                    "edges": [
                        {
                            "id": "e1",
                            "sourceNodeId": "c1",
                            "targetNodeId": "c2",
                            "type": "derives",
                            "label": "谱分解定理",
                        }
                    ],
                },
            },
        ).json()
        assert "特征值推导分组" in wb["plainTextIndex"]
        assert "谱分解定理" in wb["plainTextIndex"]
