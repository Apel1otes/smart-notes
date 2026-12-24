"""End-to-end browser fixtures for Smart Notes.

Spins up a real FastAPI/uvicorn server (MOCK_AI=true, temp SQLite DB) per test
and drives it with Playwright using a locally installed Chrome / Edge (or the
bundled Chromium when available). All E2E tests are skipped automatically when
Playwright or a usable browser is missing, so the default `pytest tests` run
stays green on minimal environments.

Override the browser with SMART_NOTES_E2E_BROWSER=chrome|msedge|chromium and
show the window with SMART_NOTES_E2E_HEADED=1.
"""
from __future__ import annotations

import os
import socket
import threading
import time
from pathlib import Path

import pytest

playwright_api = pytest.importorskip("playwright.sync_api")

from smart_notes.backend.config import Settings  # noqa: E402
from smart_notes.backend.main import create_app  # noqa: E402

# Messages that are expected noise and must not fail a test.
IGNORED_CONSOLE = (
    "favicon.ico",
)


def _free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


@pytest.fixture(scope="session")
def browser():
    channels = [os.getenv("SMART_NOTES_E2E_BROWSER")] if os.getenv("SMART_NOTES_E2E_BROWSER") else [
        "chrome", "msedge", "chromium",
    ]
    headless = os.getenv("SMART_NOTES_E2E_HEADED", "") not in {"1", "true", "yes"}
    with playwright_api.sync_playwright() as pw:
        last_error = None
        for channel in channels:
            try:
                if channel == "chromium":
                    instance = pw.chromium.launch(headless=headless)
                else:
                    instance = pw.chromium.launch(channel=channel, headless=headless)
            except Exception as exc:  # pragma: no cover - depends on host
                last_error = exc
                continue
            yield instance
            instance.close()
            return
        pytest.skip(f"No usable Chromium-based browser for E2E tests: {last_error}")


@pytest.fixture
def live_server(tmp_path: Path):
    import uvicorn

    settings = Settings(
        database_path=tmp_path / "notes.db",
        timezone_name="Asia/Shanghai",
        ai_base_url="https://example.invalid/v1",
        ai_api_key=None,
        ai_model_id="mock-model",
        mock_ai=True,
    )
    app = create_app(settings)
    port = _free_port()
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning"))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    deadline = time.time() + 15
    while not server.started:
        if time.time() > deadline:
            raise RuntimeError("uvicorn did not start in time")
        time.sleep(0.05)
    yield f"http://127.0.0.1:{port}"
    server.should_exit = True
    thread.join(timeout=10)


class PageErrors(list):
    def assert_clean(self):
        real = [e for e in self if not any(token in e for token in IGNORED_CONSOLE)]
        assert not real, "Browser reported errors:\n" + "\n".join(real)


@pytest.fixture
def page(browser, live_server, request):
    context = browser.new_context(viewport={"width": 1440, "height": 900}, locale="zh-CN")
    pg = context.new_page()
    pg.set_default_timeout(10_000)
    errors = PageErrors()

    def on_console(msg):
        if msg.type == "error":
            location = msg.location.get("url", "") if isinstance(msg.location, dict) else ""
            errors.append(f"console.error: {msg.text} {location}".strip())

    pg.on("console", on_console)
    pg.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
    pg.on("response", lambda res: errors.append(f"HTTP {res.status}: {res.url}") if res.status >= 400 else None)
    pg.on("dialog", lambda dialog: dialog.accept())

    pg.base_url = live_server
    pg.errors = errors
    pg.goto(live_server + "/", wait_until="networkidle")
    pg.wait_for_function("() => window.SmartNotesApp && window.SmartNotesCopilot && window.NotesWhiteboard")
    yield pg

    failed = getattr(request.node, "rep_call", None)
    if failed is not None and failed.failed:
        out = Path(__file__).resolve().parents[2] / "work" / "e2e-artifacts"
        out.mkdir(parents=True, exist_ok=True)
        pg.screenshot(path=str(out / f"{request.node.name}.png"), full_page=True)
    context.close()
    if not getattr(request.node, "allow_page_errors", False):
        errors.assert_clean()


@pytest.hookimpl(tryfirst=True, hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    rep = outcome.get_result()
    setattr(item, f"rep_{rep.when}", rep)
