from __future__ import annotations

import hashlib
import uuid

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from .agent_client import AIProvider, OpenAICompatibleProvider
from .ai_copilot import AICopilotService
from .ai_settings import AISettingsStore
from .build_info import API_SCHEMA_VERSION, APP_BUILD, APP_ID, SOURCE_REVISION
from .config import PACKAGE_ROOT, Settings, get_settings
from .database import Database
from .note_tools import NoteService
from .routes import ai_copilot, ai_settings, notes
from .web_security import trusted_write


def build_plugin_manifest(base_url: str) -> dict:
    origin = base_url.rstrip("/")
    return {
        "schema_version": 1,
        "id": "smart-notes",
        "name": "智慧笔记",
        "version": APP_BUILD,
        "description": "将独立的智慧笔记服务接入 AI Life OS 插件中心：支持搜索笔记、查看标签以及手动新建笔记。",
        "base_url": origin,
        "homepage": f"{origin}/",
        "health_path": "/api/health",
        "auth_type": "none",
        "actions": [
            {
                "id": "search_notes",
                "name": "搜索笔记",
                "description": "按关键词 query（可选）和标签 tag（可选）搜索并列出本机智慧笔记，返回标题、正文与标签。",
                "method": "GET",
                "path": "/api/notes",
                "risk": "read",
            },
            {
                "id": "list_tags",
                "name": "列出笔记标签",
                "description": "列出本机智慧笔记使用过的所有标签及数量。",
                "method": "GET",
                "path": "/api/notes/tags",
                "risk": "read",
            },
            {
                "id": "create_note",
                "name": "新建笔记",
                "description": "创建一篇新笔记。参数：title（必填）、content、tags（字符串数组）、pinned（布尔）。",
                "method": "POST",
                "path": "/api/notes",
                "risk": "write",
            },
        ],
    }


def create_app(
    settings: Settings | None = None,
    provider: AIProvider | None = None,
) -> FastAPI:
    settings = settings or get_settings()
    database = Database(settings.database_path)
    database.initialize()

    ai_settings_store = AISettingsStore(settings.database_path.parent / "ai-settings.json", settings)
    ai_provider = provider or OpenAICompatibleProvider(settings, ai_settings_store)
    note_service = NoteService(
        database, settings.timezone, ai_provider, ai_settings_store, mock_ai=settings.mock_ai
    )
    copilot_service = AICopilotService(ai_provider, mock_ai=settings.mock_ai)

    app = FastAPI(title="智慧笔记 · Smart Notes", version=APP_BUILD)

    @app.middleware("http")
    async def reject_cross_origin_writes(request: Request, call_next):
        if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
            if not trusted_write(request, settings.allowed_origins):
                return JSONResponse({"detail": "Cross-origin write rejected"}, status_code=403)
        return await call_next(request)

    app.state.settings = settings
    app.state.database = database
    app.state.ai_settings = ai_settings_store
    app.state.provider = ai_provider
    app.state.notes = note_service
    app.state.copilot = copilot_service

    app.include_router(notes.router)
    app.include_router(ai_settings.router)
    app.include_router(ai_copilot.router)

    frontend = PACKAGE_ROOT / "frontend"
    frontend.mkdir(parents=True, exist_ok=True)
    app.mount("/static", StaticFiles(directory=frontend), name="static")

    def asset_version() -> str:
        digest = hashlib.sha256()
        for path in sorted(frontend.rglob("*")):
            if path.is_file():
                stat = path.stat()
                digest.update(path.relative_to(frontend).as_posix().encode())
                digest.update(str(stat.st_mtime_ns).encode())
                digest.update(str(stat.st_size).encode())
        return digest.hexdigest()[:12]

    def render_page(filename: str) -> HTMLResponse:
        html = (frontend / filename).read_text(encoding="utf-8")
        html = html.replace("__ASSET_VERSION__", asset_version())
        return HTMLResponse(html, headers={"Cache-Control": "no-cache"})

    def render_version_guard() -> Response:
        script = (frontend / "version-guard.js").read_text(encoding="utf-8")
        script = script.replace("__APP_BUILD__", APP_BUILD).replace(
            "__API_SCHEMA_VERSION__", str(API_SCHEMA_VERSION)
        )
        return Response(
            script,
            media_type="application/javascript",
            headers={"Cache-Control": "no-cache"},
        )

    @app.get("/", include_in_schema=False)
    def index():
        return render_page("index.html")

    @app.get("/notes", include_in_schema=False)
    def notes_page():
        return render_page("index.html")

    @app.get("/app-version-guard.js", include_in_schema=False)
    def version_guard():
        return render_version_guard()

    @app.get("/api/health")
    async def health(request: Request):
        provider_health = await request.app.state.provider.health()
        return {
            "backend": "healthy",
            "database": "healthy" if request.app.state.database.ping() else "unhealthy",
            "ai": provider_health,
            "timezone": request.app.state.settings.timezone_name,
        }

    @app.get("/api/plugin/manifest")
    def plugin_manifest(request: Request):
        return build_plugin_manifest(str(request.base_url))

    instance_id = uuid.uuid4().hex

    @app.get("/api/app/version")
    def app_version():
        return {
            "app_id": APP_ID,
            "build": APP_BUILD,
            "api_schema": API_SCHEMA_VERSION,
            "revision": SOURCE_REVISION,
            "instance_id": instance_id,
        }

    return app


app = create_app()
