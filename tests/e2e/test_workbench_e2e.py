"""Real-browser end-to-end tests covering Phase 1A, 1B and 2 workflows.

Every test runs against a fresh uvicorn server (MOCK_AI=true) and a fresh
browser context (empty IndexedDB). The `page` fixture fails the test if the
browser reports any console error, uncaught exception or HTTP >= 400.
"""
from __future__ import annotations

import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.e2e

CORE_DOM_IDS = [
    "notes-shell", "notes-list", "notes-search", "note-new", "note-new-modal",
    "note-create-hybrid", "note-create-whiteboard", "note-new-templates",
    "note-title", "note-content", "note-preview", "notes-whiteboard", "wb-canvas",
    "hybrid-float-toolbar", "hf-selection-bar", "text-ai-bar", "ai-micro-preview",
    "notes-context", "graph-radar-svg", "note-unlinked-mentions",
    "ai-mode-capsules", "ai-scope-bar", "ai-copilot-form", "ai-copilot-messages",
    "cmd-palette-dialog", "ai-undo-banner", "storage-sync-pill",
]
ICONS = ["mode-hybrid.png", "mode-whiteboard.png", "notebook.png", "bi-link.png", "empty-notes.png"]


# ---------------------------------------------------------------- helpers
def api_create(page: Page, title: str, content: str = "", mode: str = "hybrid", whiteboard: dict | None = None) -> dict:
    return page.evaluate(
        """async ([title, content, mode, wb]) => {
          const body = mode === 'whiteboard'
            ? { title, content: '', editorMode: 'whiteboard',
                whiteboardData: wb || { elements: [], appState: { panX: 0, panY: 0, zoom: 1 }, files: {}, frames: [], edges: [] } }
            : { title, content, editorMode: 'hybrid', hybridData: { markdown: content, floatingObjects: [] } };
          const res = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          if (!res.ok) throw new Error('create failed: ' + res.status);
          return await res.json();
        }""",
        [title, content, mode, whiteboard],
    )


def refresh(page: Page) -> None:
    page.evaluate("() => window.SmartNotesApp.loadNotes(true)")


def open_note(page: Page, title: str) -> None:
    page.locator("#notes-list .notes-item", has_text=title).first.click()
    expect(page.locator("#note-title")).to_have_value(title)


def editor_value(page: Page) -> str:
    return page.locator("#note-content").input_value()


def wb_card_center(page: Page, card_id) -> dict:
    return page.evaluate(
        """(cardId) => {
          const d = window.NotesWhiteboard.getData();
          const el = d.elements.find(e => String(e.cardId) === String(cardId));
          if (!el) return null;
          const rect = document.querySelector('#wb-canvas').getBoundingClientRect();
          const s = d.appState;
          return { x: rect.left + (el.x + el.width / 2) * s.zoom + s.panX,
                   y: rect.top + (el.y + el.height / 2) * s.zoom + s.panY };
        }""",
        str(card_id),
    )


# ---------------------------------------------------------------- Phase 1A
def test_shell_loads_clean_with_core_dom_and_icons(page: Page):
    missing = page.evaluate("(ids) => ids.filter(id => !document.getElementById(id))", CORE_DOM_IDS)
    assert missing == []
    sizes = page.evaluate(
        """async (names) => Promise.all(names.map(name => new Promise(resolve => {
          const img = new Image();
          img.onload = () => resolve([name, img.naturalWidth]);
          img.onerror = () => resolve([name, 0]);
          img.src = '/static/assets/icons/notes/' + name;
        })))""",
        ICONS,
    )
    assert all(width > 0 for _, width in sizes), sizes
    expect(page.locator("#ai-health-badge")).to_contain_text("MOCK")
    expect(page.locator("#storage-sync-pill")).to_contain_text("IndexedDB")


def test_concept_template_creates_frontmatter_and_filters_by_mastery(page: Page):
    page.click("#note-new")
    expect(page.locator("#note-new-modal")).to_be_visible()
    page.click(".note-tpl-pill[data-tpl='paper']")
    expect(page.locator("#tpl-meta-authors")).to_be_visible()
    page.click(".note-tpl-pill[data-tpl='concept']")
    page.fill("#tpl-meta-domain", "量子力学")
    page.select_option("#tpl-meta-mastery", "unknown")
    page.fill("#note-new-title-input", "薛定谔方程")
    page.click("#note-create-hybrid")

    expect(page.locator("#note-title")).to_have_value("薛定谔方程")
    body = editor_value(page)
    assert "domain: 量子力学" in body and "mastery: unknown" in body
    assert "精确定义" in body or "Definition" in body

    page.reload(wait_until="networkidle")
    item = page.locator("#notes-list .notes-item", has_text="薛定谔方程")
    expect(item).to_have_count(1)
    expect(item.locator(".mastery-unknown")).to_have_count(1)
    page.click("#notes-meta-filter [data-mastery-filter='mastered']")
    expect(item).to_have_count(0)
    page.click("#notes-meta-filter [data-mastery-filter='unknown']")
    expect(item).to_have_count(1)


def test_stem_preview_renders_katex_macros_code_and_callouts(page: Page):
    content = "\n".join([
        "# 傅里叶级数",
        "",
        "行内公式 $f(x) \\in \\R$ 与 $\\norm{v}$。",
        "",
        "$$\\int_{-\\pi}^{\\pi} f(x)\\,\\dd x = 0$$",
        "",
        "```python",
        "def energy(m, c=3e8):",
        "    return m * c ** 2  # E = mc^2",
        "```",
        "",
        "> [!THEOREM] 帕塞瓦尔定理",
        "> 能量在时域与频域守恒。",
    ])
    api_create(page, "傅里叶级数", content)
    refresh(page)
    open_note(page, "傅里叶级数")
    page.click("#notes-tab-preview")
    preview = page.locator("#note-preview")
    expect(preview).to_be_visible()
    assert preview.locator(".katex").count() >= 3
    expect(preview.locator(".katex-error")).to_have_count(0)
    expect(preview.locator("pre.code-block[data-lang='python'] code span")).not_to_have_count(0)
    expect(preview.locator(".note-callout")).to_have_count(1)


def test_command_palette_searches_and_opens_note(page: Page):
    api_create(page, "拉格朗日乘子法", "约束优化")
    api_create(page, "哈密顿正则方程", "相空间")
    refresh(page)
    page.keyboard.press("Control+K")
    expect(page.locator("#cmd-palette-dialog")).to_be_visible()
    page.fill("#cmd-palette-input", "哈密顿")
    expect(page.locator("#cmd-palette-list .cmd-palette-item").first).to_contain_text("哈密顿")
    page.keyboard.press("Enter")
    expect(page.locator("#note-title")).to_have_value("哈密顿正则方程")
    expect(page.locator("#cmd-palette-dialog")).to_be_hidden()


def test_local_first_survives_backend_outage(page: Page):
    api_create(page, "离线笔记", "初始内容")
    refresh(page)
    open_note(page, "离线笔记")
    page.wait_for_timeout(300)  # let IndexedDB cache the opened card

    page.route("**/api/**", lambda route: route.abort())
    page.errors.clear()
    page.fill("#note-content", "初始内容\n\n离线追加的段落")
    page.click("#note-save")
    expect(page.locator("#storage-sync-pill")).to_contain_text("离线")

    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("() => window.SmartNotesApp && document.querySelectorAll('#notes-list .notes-item').length > 0")
    open_note(page, "离线笔记")
    assert "离线追加的段落" in editor_value(page)
    page.unroute("**/api/**")
    # Aborted requests intentionally produce network errors in this test.
    page.errors.clear()


# ---------------------------------------------------------------- Phase 1B
def test_copilot_rag_stream_renders_clickable_citations(page: Page):
    api_create(page, "热力学第二定律", "孤立系统的熵永不减少。\n\n克劳修斯不等式给出 $\\oint \\frac{\\delta Q}{T} \\le 0$。\n\n卡诺循环效率上限 $1 - T_c/T_h$。")
    refresh(page)
    open_note(page, "热力学第二定律")
    page.click(".notes-ctx-tab[data-ctx-tab='ai']")
    page.click("#ai-mode-capsules [data-copilot-mode='rag']")
    expect(page.locator("#ai-mode-capsules [data-copilot-mode='rag']")).to_have_attribute("aria-pressed", "true")
    page.fill("#ai-copilot-input", "熵增原理和卡诺效率有什么关系？")
    page.click("#ai-copilot-send")

    reply = page.locator(".ai-copilot-msg.assistant").last
    expect(reply.locator(".ai-msg-actions button")).to_have_count(4, timeout=15_000)
    expect(reply).not_to_have_class(re.compile("error"))
    badge = reply.locator(".ai-msg-body .ai-cite-badge, .ai-msg-citations .ai-cite-badge").first
    expect(badge).to_be_visible()
    badge.click()
    expect(page.locator("#note-preview")).to_be_visible()
    expect(page.locator("#note-preview .note-cite-highlight")).to_have_count(1)


def test_copilot_uses_unsaved_editor_content(page: Page):
    api_create(page, "麦克斯韦方程组", "旧内容")
    refresh(page)
    open_note(page, "麦克斯韦方程组")
    page.fill("#note-content", "高斯定律 $\\nabla \\cdot E = \\rho/\\varepsilon_0$（尚未保存）")
    page.click(".notes-ctx-tab[data-ctx-tab='ai']")
    with page.expect_request("**/api/ai/copilot/stream") as req_info:
        page.click("#ai-copilot-send")
    payload = req_info.value.post_data_json
    assert payload["mode"] == "verifier"
    assert "尚未保存" in payload["context_cards"][0]["content"]
    expect(page.locator(".ai-copilot-msg.assistant").last.locator(".ai-msg-actions button")).to_have_count(4, timeout=15_000)


def test_micro_action_preview_apply_and_one_click_undo(page: Page):
    original = "动能定理草稿：W = 1/2 m v^2 - 1/2 m v0^2"
    api_create(page, "动能定理", original)
    refresh(page)
    open_note(page, "动能定理")
    page.evaluate(
        """() => { const a = document.querySelector('#note-content'); a.focus();
                   a.setSelectionRange(7, a.value.length); a.dispatchEvent(new Event('select')); }"""
    )
    bar = page.locator("#text-ai-bar")
    expect(bar).to_be_visible()
    bar.locator("[data-ai-micro='latex_normalize']").click()
    preview = page.locator("#ai-micro-preview")
    expect(preview).to_be_visible()
    expect(page.locator("#ai-micro-preview-actions [data-micro-apply='replace']")).to_be_visible(timeout=10_000)
    expect(preview.locator("table")).to_have_count(1)
    assert preview.locator("table .katex").count() >= 1
    page.click("#ai-micro-preview-actions [data-micro-apply='replace']")
    expect(preview).to_be_hidden()
    changed = editor_value(page)
    assert changed != original and changed.startswith("动能定理草稿：")

    banner = page.locator("#ai-undo-banner")
    expect(banner).to_be_visible()
    banner.locator("[data-undo-trigger]").click()
    expect(page.locator("#note-content")).to_have_value(original)


# ---------------------------------------------------------------- Phase 2
def test_whiteboard_cards_frames_edges_sync_export_and_radar(page: Page):
    taylor = api_create(page, "泰勒展开", "---\nmastery: unknown\n---\n函数在一点附近的多项式逼近。")
    euler = api_create(page, "欧拉公式", "---\nmastery: learning\n---\n$e^{i\\theta} = \\cos\\theta + i\\sin\\theta$")
    refresh(page)

    page.click("#note-new")
    page.fill("#note-new-title-input", "复分析推演白板")
    page.click("#note-create-whiteboard")
    expect(page.locator("#notes-whiteboard")).to_be_visible()

    # Drag both atomic cards from the sidebar onto the board (HTML5 DnD).
    stage = page.locator("#wb-stage")
    box = stage.bounding_box()
    page.locator("#notes-list .notes-item", has_text="泰勒展开").drag_to(stage, target_position={"x": box["width"] * 0.3, "y": box["height"] * 0.45})
    page.locator("#notes-list .notes-item", has_text="欧拉公式").drag_to(stage, target_position={"x": box["width"] * 0.7, "y": box["height"] * 0.45})
    cards = page.evaluate("() => window.NotesWhiteboard.getData().elements.filter(e => e.kind === 'card').map(e => e.cardId)")
    assert sorted(cards) == sorted([str(taylor["id"]), str(euler["id"])])

    # Draw a Frame enclosing both cards.
    page.click("[data-wb-tool='frame']")
    page.mouse.move(box["x"] + 20, box["y"] + 20)
    page.mouse.down()
    page.mouse.move(box["x"] + box["width"] - 20, box["y"] + box["height"] - 20, steps=6)
    page.mouse.up()
    assert page.evaluate("() => window.NotesWhiteboard.getData().frames.length") == 1

    # Euler --depends_on--> Taylor  (Taylor is the upstream prerequisite of Euler)
    page.click("[data-wb-tool='connect']")
    page.select_option("#wb-edge-type", "depends_on")
    a = wb_card_center(page, euler["id"])
    b = wb_card_center(page, taylor["id"])
    page.mouse.click(a["x"], a["y"])
    page.mouse.click(b["x"], b["y"])
    edges = page.evaluate("() => window.NotesWhiteboard.getData().edges")
    assert len(edges) == 1 and edges[0]["type"] == "depends_on"
    assert edges[0]["sourceCardId"] == str(euler["id"]) and edges[0]["targetCardId"] == str(taylor["id"])
    page.click("[data-wb-tool='select']")
    page.click("#note-save")
    expect(page.locator("#notes-status")).not_to_contain_text("未保存")

    # Persisted after reload.
    page.reload(wait_until="networkidle")
    open_note(page, "复分析推演白板")
    data = page.evaluate("() => window.NotesWhiteboard.getData()")
    assert len([e for e in data["elements"] if e.get("kind") == "card"]) == 2
    assert len(data["frames"]) == 1 and data["edges"][0]["type"] == "depends_on"

    # Single Source of Truth: edit the Taylor card in document mode ...
    open_note(page, "泰勒展开")
    page.fill("#note-content", "---\nmastery: unknown\n---\n函数在一点附近的多项式逼近，余项为拉格朗日型。")
    page.click("#note-save")
    expect(page.locator("#notes-status")).not_to_contain_text("未保存")

    # ... and the radar on the Euler card shows Taylor as a weak upstream prerequisite.
    open_note(page, "欧拉公式")
    page.click(".notes-ctx-tab[data-ctx-tab='graph']")
    expect(page.locator(f"#graph-radar-svg .radar-node[data-radar-card='{taylor['id']}']")).to_have_count(1)
    expect(page.locator(f"#graph-radar-weak [data-tutor-card='{taylor['id']}']")).to_be_visible()

    # Frame export picks up the edited card text (spatial + topological order).
    open_note(page, "复分析推演白板")
    page.click("#wb-export-frame")
    page.wait_for_function("() => /白板导出|白板推演汇总/.test(document.querySelector('#note-title').value)")
    exported = editor_value(page)
    assert "泰勒展开" in exported and "欧拉公式" in exported
    assert "拉格朗日型" in exported


def test_radar_weak_prerequisite_launches_socratic_tutor(page: Page):
    base = api_create(page, "链式法则", "---\nmastery: unknown\n---\n复合函数求导。")
    target = api_create(page, "反向传播", "---\nmastery: learning\n---\n依赖 [[链式法则]] 逐层求梯度。")
    refresh(page)
    open_note(page, "反向传播")
    page.click(".notes-ctx-tab[data-ctx-tab='graph']")
    tutor = page.locator(f"#graph-radar-weak [data-tutor-card='{base['id']}']")
    expect(tutor).to_be_visible()
    tutor.click()
    expect(page.locator("#note-title")).to_have_value("链式法则")
    expect(page.locator("#ai-mode-capsules [data-copilot-mode='tutor']")).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".ai-copilot-msg.assistant").last.locator(".ai-msg-actions button")).to_have_count(4, timeout=15_000)
    assert target["id"] != base["id"]


def test_unlinked_mentions_refresh_on_programmatic_open_and_link(page: Page):
    api_create(page, "傅里叶变换", "时域到频域。")
    api_create(page, "卷积定理", "卷积定理说明时域卷积等价于傅里叶变换后的乘积。")
    refresh(page)
    # Open through the command palette (programmatic openNote, not a list click);
    # the default Graph tab must refresh automatically without re-clicking the tab.
    page.keyboard.press("Control+K")
    page.fill("#cmd-palette-input", "卷积定理")
    page.keyboard.press("Enter")
    expect(page.locator("#note-title")).to_have_value("卷积定理")
    link_btn = page.locator("#note-unlinked-mentions [data-link-mention='傅里叶变换']")
    expect(link_btn).to_be_visible()
    link_btn.click()
    expect(page.locator("#note-content")).to_have_value(re.compile(r"\[\[傅里叶变换\]\]"))
    expect(page.locator("#ai-undo-banner")).to_be_visible()


def test_ai_writeback_to_whiteboard_creates_card_and_is_undoable(page: Page):
    api_create(page, "AI 推演白板", mode="whiteboard")
    refresh(page)
    open_note(page, "AI 推演白板")
    page.click(".notes-ctx-tab[data-ctx-tab='ai']")
    page.fill("#ai-copilot-input", "给出三步推导")
    page.click("#ai-copilot-send")
    reply = page.locator(".ai-copilot-msg.assistant").last
    expect(reply.locator(".ai-msg-actions button")).to_have_count(4, timeout=15_000)
    reply.locator("[data-ai-write='board_frame']").click()
    page.wait_for_function("() => window.NotesWhiteboard.getData().frames.length === 1")
    data = page.evaluate("() => window.NotesWhiteboard.getData()")
    assert len([e for e in data["elements"] if e.get("kind") == "card"]) >= 2
    expect(page.locator("#note-title")).to_have_value("AI 推演白板")

    page.locator("#ai-undo-banner [data-undo-trigger]").click()
    page.wait_for_function("() => window.NotesWhiteboard.getData().frames.length === 0")


def test_synthesizer_renders_comparison_table_and_board_edges_sync_on_undo(page: Page):
    a = api_create(page, "牛顿力学", "---\nmastery: mastered\n---\n矢量力学框架。")
    b = api_create(page, "拉格朗日力学", "---\nmastery: learning\n---\n最小作用量原理。")
    # Pre-seed a whiteboard on backend with a semantic edge so fresh IndexedDB must sync it.
    wb_data = {
        "elements": [
            {"id": "n1", "kind": "card", "type": "card", "cardId": str(a["id"]), "x": 80, "y": 100, "width": 250, "height": 140},
            {"id": "n2", "kind": "card", "type": "card", "cardId": str(b["id"]), "x": 420, "y": 100, "width": 250, "height": 140},
        ],
        "frames": [],
        "edges": [
            {"id": "e1", "sourceNodeId": "n1", "targetNodeId": "n2", "sourceCardId": str(a["id"]), "targetCardId": str(b["id"]), "type": "derives", "label": "达朗贝尔原理"},
        ],
        "appState": {"panX": 0, "panY": 0, "zoom": 1},
        "files": {},
    }
    api_create(page, "经典力学推演板", mode="whiteboard", whiteboard=wb_data)
    refresh(page)

    # Freshly synced backend whiteboard edge appears immediately in the radar.
    open_note(page, "拉格朗日力学")
    expect(page.locator(f"#graph-radar-svg .radar-node[data-radar-card='{a['id']}']")).to_have_count(1)

    # Synthesizer mode on the whiteboard renders a real HTML comparison <table>.
    open_note(page, "经典力学推演板")
    page.click(".notes-ctx-tab[data-ctx-tab='ai']")
    page.click("#ai-mode-capsules [data-copilot-mode='synthesizer']")
    page.click("#ai-scope-bar [data-copilot-scope='board_selection']")
    page.click("#ai-copilot-send")
    reply = page.locator(".ai-copilot-msg.assistant").last
    expect(reply.locator(".ai-msg-actions button")).to_have_count(4, timeout=15_000)
    expect(reply.locator(".ai-msg-body table")).to_have_count(1)
    assert reply.locator(".ai-msg-body table tbody tr").count() >= 2

    # Clearing the board removes its edges from IndexedDB so radar no longer shows stale links.
    page.click("#wb-clear")
    page.click("#note-save")
    expect(page.locator("#notes-status")).not_to_contain_text("未保存")
    open_note(page, "拉格朗日力学")
    page.click(".notes-ctx-tab[data-ctx-tab='graph']")
    expect(page.locator(f"#graph-radar-svg .radar-node[data-radar-card='{a['id']}']")).to_have_count(0)


def test_tags_preserved_and_drive_knowledge_dependency_radar(page: Page):
    # Create first note with initial tag via New Note modal
    page.click("#note-new")
    page.click(".note-tpl-pill[data-tpl='concept']")
    page.fill("#tpl-meta-domain", "量子力学")
    page.select_option("#tpl-meta-mastery", "unknown")
    page.fill("#note-new-title-input", "波函数统计诠释")
    page.fill("#note-new-tags-input", "量子力学, 波动方程")
    page.click("#note-create-hybrid")
    expect(page.locator("#note-title")).to_have_value("波函数统计诠释")
    expect(page.locator("#note-tag-pills [data-filter-tag='量子力学']")).to_be_visible()
    first_id = page.evaluate("() => window.SmartNotesApp.getCurrentId()")

    # Create second note and add shared tag inline via #note-tag-input
    api_create(page, "定态薛定谔方程", "---\nmastery: learning\n---\n本征能量方程。")
    refresh(page)
    open_note(page, "定态薛定谔方程")
    page.fill("#note-tag-input", "量子力学")
    page.press("#note-tag-input", "Enter")
    expect(page.locator("#note-tag-pills [data-filter-tag='量子力学']")).to_be_visible()
    expect(page.locator("#notes-tags .notes-tag[data-tag='量子力学']")).to_be_visible()

    # Even without [[WikiLink]] or whiteboard edges, shared tag drives the Knowledge Dependency Radar
    expect(page.locator(f"#graph-radar-svg .radar-node[data-radar-card='{first_id}']")).to_have_count(1)
    expect(page.locator("#graph-radar-tags [data-radar-tag='量子力学']")).to_be_visible()
    expect(page.locator("#graph-radar-tag-stats")).to_be_visible()

    # Click #量子力学 in the radar tag bar -> focuses cluster & exposes weak peer for Socratic Tutor
    page.click("#graph-radar-tags [data-radar-tag='量子力学']")
    tutor_btn = page.locator(f"#graph-radar-weak [data-tutor-card='{first_id}']")
    expect(tutor_btn).to_be_visible()

    # Inline AI Tags button works cleanly in MOCK_AI mode
    page.click("#note-tag-ai-btn")
    expect(page.locator("#note-tag-pills .note-tag-pill")).not_to_have_count(0)

    # Sidebar tag filter filters note list and persists after reload
    page.reload(wait_until="networkidle")
    expect(page.locator("#notes-tags .notes-tag[data-tag='量子力学']")).to_be_visible()
    page.click("#notes-tags .notes-tag[data-tag='量子力学']")
    expect(page.locator("#notes-list .notes-item")).to_have_count(2)

    # Removing tag updates pills and radar immediately
    open_note(page, "定态薛定谔方程")
    page.click("#note-tag-pills [data-remove-tag='量子力学']")
    expect(page.locator("#note-tag-pills [data-filter-tag='量子力学']")).to_have_count(0)


def test_theme_and_language_switch(page: Page):
    page.select_option("#theme-select", "night")
    assert page.evaluate("() => document.documentElement.dataset.theme") == "night"
    page.click("#lang-toggle")
    expect(page.locator("#notes-heading")).not_to_have_text("智慧笔记")
    page.click("#lang-toggle")
    expect(page.locator("#notes-heading")).to_have_text("智慧笔记")
