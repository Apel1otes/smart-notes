from __future__ import annotations

from typing import Any, Literal
from urllib.parse import urlparse

from pydantic import BaseModel, Field, field_validator


class AISettingsUpdate(BaseModel):
    base_url: str = Field(min_length=8, max_length=500)
    model_id: str = Field(min_length=1, max_length=200)
    vision_model_id: str | None = Field(default=None, max_length=200)
    api_key: str | None = Field(default=None, max_length=1000)
    auth_type: Literal["bearer", "x-api-key", "none"] = "bearer"
    chat_path: str = Field(default="/chat/completions", min_length=1, max_length=300)
    models_path: str = Field(default="/models", min_length=1, max_length=300)
    timeout_seconds: float = Field(default=90, ge=1, le=300)
    clear_api_key: bool = False

    @field_validator("base_url")
    @classmethod
    def validate_base_url(cls, value: str) -> str:
        value = value.strip().rstrip("/")
        parsed = urlparse(value)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("API address must be a valid http:// or https:// URL")
        return value

    @field_validator("model_id")
    @classmethod
    def clean_model_id(cls, value: str) -> str:
        return value.strip()

    @field_validator("chat_path", "models_path")
    @classmethod
    def clean_api_path(cls, value: str) -> str:
        value = value.strip()
        if not value.startswith("/") or "://" in value:
            raise ValueError("API path must start with /")
        return value


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(default="", max_length=20_000_000)
    tags: list[str] = Field(default_factory=list, max_length=20)
    pinned: bool = False
    group: str | None = Field(default=None, max_length=60)
    categoryId: int | None = None
    editorMode: Literal["hybrid", "whiteboard"] = "hybrid"
    hybridData: dict[str, Any] | None = None
    whiteboardData: dict[str, Any] | None = None


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    content: str | None = Field(default=None, max_length=20_000_000)
    tags: list[str] | None = Field(default=None, max_length=20)
    pinned: bool | None = None
    group: str | None = Field(default=None, max_length=60)
    categoryId: int | None = None
    editorMode: Literal["hybrid", "whiteboard"] | None = None
    hybridData: dict[str, Any] | None = None
    whiteboardData: dict[str, Any] | None = None


class NoteCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    parentId: int | None = None
    sortOrder: int = 0


class NoteCategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=60)
    parentId: int | None = None
    sortOrder: int | None = None


class NoteExpandRequest(BaseModel):
    instruction: str = Field(default="", max_length=2000)
    selection: str = Field(default="", max_length=20000)


class NoteChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    conversation_id: str | None = None


class NoteTranslateRequest(BaseModel):
    text: str = Field(default="", max_length=8000)
    target: str = Field(default="zh", max_length=8)
    model: str = Field(default="", max_length=80)
    engine: str = Field(default="", max_length=16)  # '' auto | 'fast' | 'llm' | 'custom'
    provider: str = Field(default="", max_length=16)  # 'youdao' | 'baidu'
    app_id: str = Field(default="", max_length=200)
    app_key: str = Field(default="", max_length=200)
    subject: str = Field(default="", max_length=16)  # '' general | math | physics | chemistry | biology


class NoteHandwritingRequest(BaseModel):
    image: str = Field(min_length=16, max_length=30_000_000)


class NoteExportPage(BaseModel):
    image: str = Field(min_length=16)
    width: int = Field(ge=1)
    height: int = Field(ge=1)


class NoteExportRequest(BaseModel):
    html: str = Field(default="", max_length=4_000_000)
    pages: list[NoteExportPage] = Field(default_factory=list)


class NoteOrganizeRequest(BaseModel):
    instruction: str = Field(default="", max_length=2000)


class AICopilotScope(BaseModel):
    kind: Literal["current_note", "board_selection", "notebook", "one_hop"] = "current_note"
    active_card_id: str | None = None
    selected_card_ids: list[str] = Field(default_factory=list, max_length=50)
    notebook_id: str | None = None


class AICopilotCardContext(BaseModel):
    card_id: str = ""
    node_id: str | None = None
    title: str = Field(default="", max_length=200)
    content: str = Field(default="", max_length=200_000)
    metadata: dict[str, Any] = Field(default_factory=dict)


class AICopilotHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(default="", max_length=12_000)


class AICopilotStreamRequest(BaseModel):
    mode: Literal["verifier", "tutor", "synthesizer", "rag"] = "rag"
    prompt: str = Field(min_length=1, max_length=8000)
    conversation_id: str | None = None
    scope: AICopilotScope | None = None
    context_cards: list[AICopilotCardContext] = Field(default_factory=list, max_length=40)
    topology: dict[str, Any] | None = None
    history: list[AICopilotHistoryItem] = Field(default_factory=list, max_length=20)


class AIRagRetrieveRequest(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    context_cards: list[AICopilotCardContext] = Field(default_factory=list, max_length=40)
    max_chunks: int = Field(default=8, ge=1, le=20)


class AIMicroActionRequest(BaseModel):
    action: Literal["latex_normalize", "counterexample", "feynman_quiz", "suggest_links"]
    text: str = Field(min_length=1, max_length=20_000)
    card_id: str | None = None
    title: str = Field(default="", max_length=200)
    candidate_titles: list[str] = Field(default_factory=list, max_length=100)
