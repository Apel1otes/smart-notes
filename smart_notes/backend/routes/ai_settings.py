from fastapi import APIRouter, Request

from ..agent_client import OpenAICompatibleProvider
from ..schemas import AISettingsUpdate

router = APIRouter(prefix="/api/ai-settings", tags=["ai-settings"])


@router.get("")
def get_ai_settings(request: Request):
    return request.app.state.ai_settings.public()


@router.post("/test")
async def test_ai_settings(payload: AISettingsUpdate, request: Request):
    provider = request.app.state.provider
    if not isinstance(provider, OpenAICompatibleProvider):
        return await provider.health()
    connection = request.app.state.ai_settings.connection()
    values = payload.model_dump()
    api_key = values.pop("api_key")
    clear_api_key = values.pop("clear_api_key")
    connection.update(values)
    if clear_api_key:
        connection["api_key"] = ""
    elif api_key and api_key.strip():
        connection["api_key"] = api_key.strip()
    return await provider.test_completion(connection)


@router.put("")
async def update_ai_settings(payload: AISettingsUpdate, request: Request):
    settings = request.app.state.ai_settings.save(**payload.model_dump())
    if hasattr(request.app.state.provider, "_histories"):
        request.app.state.provider._histories.clear()
    health = await request.app.state.provider.health()
    return {"settings": settings, "health": health}
