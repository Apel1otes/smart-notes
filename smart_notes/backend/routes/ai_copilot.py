from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse

from ..agent_client import AIProviderError
from ..rag_engine import assemble_citations
from ..schemas import AICopilotStreamRequest, AIMicroActionRequest, AIRagRetrieveRequest

router = APIRouter(prefix="/api/ai", tags=["ai-copilot"])


@router.get("/status")
def ai_copilot_status(request: Request):
    settings = request.app.state.settings
    pub = request.app.state.ai_settings.public()
    return {
        "mock_ai": bool(settings.mock_ai),
        "configured": bool(settings.mock_ai or pub.get("api_key_configured") or pub.get("auth_type") == "none"),
        "model_id": "mock-stem-copilot" if settings.mock_ai else pub.get("model_id", ""),
        "streaming": True,
        "modes": ["verifier", "tutor", "synthesizer", "rag"],
        "micro_actions": ["latex_normalize", "counterexample", "feynman_quiz", "suggest_links"],
    }


@router.post("/rag/retrieve")
def rag_retrieve(payload: AIRagRetrieveRequest):
    cards = [c.model_dump() for c in payload.context_cards]
    citations, context_text = assemble_citations(payload.query, cards, max_chunks=payload.max_chunks)
    return {"citations": citations, "context_text": context_text}


@router.post("/copilot/stream")
async def copilot_stream(payload: AICopilotStreamRequest, request: Request):
    copilot = request.app.state.copilot
    cards = [c.model_dump() for c in payload.context_cards]
    # If client did not send context_cards, auto-load matching notes from backend DB as fallback
    if not cards and payload.scope and payload.scope.active_card_id:
        try:
            note = request.app.state.notes.get(int(payload.scope.active_card_id))
            if note:
                cards = [
                    {
                        "card_id": str(note["id"]),
                        "title": note["title"],
                        "content": note.get("content") or "",
                    }
                ]
        except (TypeError, ValueError):
            pass

    generator = copilot.stream_copilot(
        mode=payload.mode,
        prompt=payload.prompt,
        context_cards=cards,
        topology=payload.topology,
        history=[m.model_dump() for m in payload.history],
        conversation_id=payload.conversation_id,
    )
    return StreamingResponse(
        generator,
        media_type="text/event-stream; charset=utf-8",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.post("/micro-action")
async def micro_action(payload: AIMicroActionRequest, request: Request):
    copilot = request.app.state.copilot
    try:
        return await copilot.run_micro_action(
            action=payload.action,
            text=payload.text,
            title=payload.title,
            candidate_titles=payload.candidate_titles,
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except AIProviderError as exc:
        raise HTTPException(502, str(exc)) from exc
