import io
import re
from pathlib import Path
from urllib.parse import quote

from PIL import Image
from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.responses import FileResponse, StreamingResponse

from .. import note_docs
from ..schemas import (
    NoteCategoryCreate,
    NoteCategoryUpdate,
    NoteChatRequest,
    NoteCreate,
    NoteExpandRequest,
    NoteExportRequest,
    NoteHandwritingRequest,
    NoteOrganizeRequest,
    NoteTranslateRequest,
    NoteUpdate,
)

router = APIRouter(prefix="/api/notes", tags=["notes"])

_IMAGE_URL = re.compile(r"/api/notes/\d+/images/([^/?#]+)")


def _safe_filename(title: str) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|\r\n\t]+', "_", (title or "note")).strip() or "note"
    return cleaned[:80]


@router.get("")
def list_notes(
    request: Request,
    query: str | None = Query(default=None),
    tag: str | None = Query(default=None),
    group: str | None = Query(default=None),
    category_id: int | None = Query(default=None),
):
    return request.app.state.notes.list_notes(
        query=query, tag=tag, group=group, category_id=category_id
    )


@router.get("/categories")
def list_categories(request: Request):
    return request.app.state.notes.list_categories()


@router.post("/categories", status_code=201)
def create_category(payload: NoteCategoryCreate, request: Request):
    try:
        return request.app.state.notes.create_category(
            name=payload.name, parent_id=payload.parentId, sort_order=payload.sortOrder
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.put("/categories/{category_id}")
def update_category(category_id: int, payload: NoteCategoryUpdate, request: Request):
    try:
        cat = request.app.state.notes.update_category(
            category_id,
            name=payload.name,
            parent_id=payload.parentId,
            sort_order=payload.sortOrder,
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if cat is None:
        raise HTTPException(404, "Category not found")
    return cat


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, request: Request):
    if not request.app.state.notes.delete_category(category_id):
        raise HTTPException(404, "Category not found")
    return {"ok": True}


@router.get("/groups")
def list_groups(request: Request):
    groups: dict[str, int] = {}
    ungrouped = 0
    for note in request.app.state.notes.list_notes():
        name = note.get("group")
        if name:
            groups[name] = groups.get(name, 0) + 1
        else:
            ungrouped += 1
    items = [
        {"group": name, "count": count}
        for name, count in sorted(groups.items(), key=lambda item: (-item[1], item[0]))
    ]
    return {"groups": items, "ungrouped": ungrouped}


@router.get("/tags")
def list_tags(request: Request):
    tags: dict[str, int] = {}
    for note in request.app.state.notes.list_notes():
        for tag in note["tags"]:
            tags[tag] = tags.get(tag, 0) + 1
    return [
        {"tag": tag, "count": count}
        for tag, count in sorted(tags.items(), key=lambda item: (-item[1], item[0]))
    ]


@router.post("", status_code=201)
def create_note(payload: NoteCreate, request: Request):
    try:
        return request.app.state.notes.create(**payload.model_dump())
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post("/import", status_code=201)
async def import_note(request: Request, filename: str = Query(default="")):
    data = await request.body()
    if not data:
        raise HTTPException(422, "文件为空")
    service = request.app.state.notes
    lower = filename.lower()
    ctype = request.headers.get("content-type", "").lower()
    is_pdf = lower.endswith(".pdf") or ctype.startswith("application/pdf")
    is_docx = lower.endswith(".docx") or "wordprocessingml" in ctype
    if is_pdf:
        if data[:5] != b"%PDF-":
            raise HTTPException(422, "不是有效的 PDF 文件")
        title = (Path(filename).stem or "导入的 PDF")[:120]
        note = service.create(title=title, content="")
        note_id = note["id"]
        original = service.save_document(note_id, data, "pdf", "application/pdf")
        original_url = f"/api/notes/{note_id}/images/{original}"
        try:
            pages, total = service.render_pdf_pages(data, max_pages=40)
        except Exception as exc:  # noqa: BLE001
            service.delete(note_id)
            raise HTTPException(422, f"PDF 渲染失败：{str(exc)[:120]}") from exc
        if not pages:
            service.delete(note_id)
            raise HTTPException(422, "PDF 没有可显示的页面")
        lines = []
        for index, png in enumerate(pages, start=1):
            stored = service.save_document(note_id, png, "png", "image/png")
            try:
                with Image.open(io.BytesIO(png)) as image:
                    width, height = image.size
            except Exception:  # noqa: BLE001
                width, height = 1400, 1980
            lines.append(f"![第 {index} 页](/api/notes/{note_id}/images/{stored}){{w={width};h={height}}}")
        if total > len(pages):
            lines.append(f"> 共 {total} 页，仅显示前 {len(pages)} 页；导出 PDF 时仍为完整原文件。")
        lines.append(f"<!--pdf:{original_url}-->")
        return service.update(note_id, content="\n\n".join(lines))
    if not is_docx:
        raise HTTPException(415, "仅支持 .docx 或 .pdf 文件")
    try:
        parsed = note_docs.import_docx(data, filename)
    except (ValueError, KeyError) as exc:
        raise HTTPException(422, f"无法解析文件：{exc}") from exc
    content = (parsed.get("content") or "").strip()
    if not content:
        raise HTTPException(422, "未能从文件中提取到文本内容")
    return service.create(title=parsed["title"], content=content[:190_000])


@router.post("/chat")
async def chat_notes(payload: NoteChatRequest, request: Request):
    result = await request.app.state.notes.chat(
        payload.question, payload.conversation_id or "notes-chat"
    )
    if result.get("error"):
        raise HTTPException(502, result.get("detail") or "AI 暂不可用")
    return result


@router.post("/translate")
async def translate_note_text(payload: NoteTranslateRequest, request: Request):
    result = await request.app.state.notes.translate(
        payload.text,
        payload.target,
        payload.model,
        payload.engine,
        payload.provider,
        payload.app_id,
        payload.app_key,
        payload.subject,
    )
    if result.get("error") == "ai_unavailable":
        raise HTTPException(503, result.get("detail") or "AI 暂不可用")
    return result


@router.post("/translate/stream")
async def translate_note_text_stream(payload: NoteTranslateRequest, request: Request):
    async def generate():
        try:
            async for piece in request.app.state.notes.translate_stream(
                payload.text,
                payload.target,
                payload.model,
                payload.engine,
                payload.provider,
                payload.app_id,
                payload.app_key,
                payload.subject,
            ):
                yield piece
        except Exception as exc:  # noqa: BLE001
            yield f"[翻译失败] {str(exc)[:120]}"

    return StreamingResponse(
        generate(),
        media_type="text/plain; charset=utf-8",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.get("/{note_id}")
def get_note(note_id: int, request: Request):
    note = request.app.state.notes.get(note_id)
    if note is None:
        raise HTTPException(404, "Note not found")
    return note


@router.get("/{note_id}/images/{filename}")
def note_image(note_id: int, filename: str, request: Request):
    path = request.app.state.notes.image_path(note_id, filename)
    if path is None or not path.is_file():
        raise HTTPException(404, "Image not found")
    return FileResponse(path)


@router.post("/{note_id}/images", status_code=201)
def upload_note_image(note_id: int, payload: NoteHandwritingRequest, request: Request):
    try:
        result = request.app.state.notes.save_image(note_id, payload.image)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if result.get("error") == "not_found":
        raise HTTPException(404, "Note not found")
    return result


@router.get("/{note_id}/export.docx")
def export_note_docx(note_id: int, request: Request):
    service = request.app.state.notes
    note = service.get(note_id)
    if note is None:
        raise HTTPException(404, "Note not found")

    def lookup(url: str):
        match = _IMAGE_URL.search(url or "")
        if not match:
            return None
        path = service.image_path(note_id, match.group(1))
        if path is None or not path.is_file():
            return None
        try:
            return path.read_bytes()
        except OSError:
            return None

    data = note_docs.build_docx(note.get("title") or "note", note.get("content") or "", lookup)
    filename = quote(f"{_safe_filename(note.get('title') or 'note')}.docx")
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"},
    )


@router.post("/{note_id}/export.pdf")
def export_note_pdf(note_id: int, payload: NoteExportRequest, request: Request):
    service = request.app.state.notes
    note = service.get(note_id)
    if note is None:
        raise HTTPException(404, "Note not found")
    title = _safe_filename(note.get("title") or "note")
    match = re.search(r"<!--pdf:/api/notes/\d+/images/([^/?#]+\.pdf)-->", note.get("content") or "")
    original_path = service.image_path(note_id, match.group(1)) if match else None
    if payload.pages and original_path is not None and original_path.is_file():
        original = original_path.read_bytes()
        width_pt, _height_pt = note_docs.pdf_first_page_size(original)
        first = payload.pages[0]
        dpi = (first.width * 72.0 / width_pt) if width_pt else 144.0
        try:
            data = note_docs.build_pdf_from_images([page.model_dump() for page in payload.pages], dpi)
        except (ValueError, OSError) as exc:
            raise HTTPException(422, f"批注合成失败：{str(exc)[:120]}") from exc
        filename = quote(f"{title}.pdf")
        return Response(
            content=data,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"},
        )
    if original_path is not None and original_path.is_file():
        return FileResponse(original_path, media_type="application/pdf", filename=f"{title}.pdf")
    try:
        data = note_docs.html_to_pdf(payload.html, str(request.base_url), note.get("title") or "note")
    except RuntimeError as exc:
        raise HTTPException(502, f"PDF 导出失败：{exc}") from exc
    filename = quote(f"{title}.pdf")
    return Response(
        content=data,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"},
    )


@router.get("/jobs/{job_id}")
def note_job(job_id: str, request: Request):
    job = request.app.state.notes.job_status(job_id)
    if job is None:
        raise HTTPException(404, "Job not found")
    return job


@router.post("/{note_id}/handwriting")
async def handwriting(note_id: int, payload: NoteHandwritingRequest, request: Request):
    result = request.app.state.notes.start_handwriting(note_id, payload.image)
    if result.get("error") == "not_found":
        raise HTTPException(404, "Note not found")
    if result.get("error") == "invalid_image":
        raise HTTPException(422, result.get("detail") or "图片无效")
    return result


@router.put("/{note_id}")
def update_note(note_id: int, payload: NoteUpdate, request: Request):
    try:
        note = request.app.state.notes.update(note_id, **payload.model_dump(exclude_unset=True))
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if note is None:
        raise HTTPException(404, "Note not found")
    return note


@router.delete("/{note_id}")
def delete_note(note_id: int, request: Request):
    if not request.app.state.notes.delete(note_id):
        raise HTTPException(404, "Note not found")
    return {"ok": True}


@router.post("/{note_id}/ai/summary")
async def ai_summary(note_id: int, request: Request, refresh: bool = Query(default=False)):
    result = await request.app.state.notes.ai_summary(note_id, refresh=refresh)
    if result.get("error") == "ai_unavailable":
        raise HTTPException(502, result.get("detail") or "AI 暂不可用")
    return result


@router.post("/{note_id}/ai/expand")
async def ai_expand(note_id: int, payload: NoteExpandRequest, request: Request):
    result = await request.app.state.notes.ai_expand(
        note_id, instruction=payload.instruction, selection=payload.selection
    )
    if result.get("error") == "ai_unavailable":
        raise HTTPException(502, result.get("detail") or "AI 暂不可用")
    return result


@router.post("/{note_id}/ai/tags")
async def ai_tags(note_id: int, request: Request):
    result = await request.app.state.notes.ai_tags(note_id)
    if result.get("error") == "ai_unavailable":
        raise HTTPException(502, result.get("detail") or "AI 暂不可用")
    return result


@router.post("/{note_id}/ai/organize")
async def ai_organize(note_id: int, payload: NoteOrganizeRequest, request: Request):
    result = await request.app.state.notes.ai_organize(note_id, instruction=payload.instruction)
    if result.get("error") == "not_found":
        raise HTTPException(404, "Note not found")
    if result.get("error") == "empty_note":
        raise HTTPException(422, result.get("detail") or "笔记内容为空")
    if result.get("error") == "ai_unavailable":
        raise HTTPException(502, result.get("detail") or "AI 暂不可用")
    return result


@router.post("/{note_id}/ai/related")
async def ai_related(note_id: int, request: Request):
    result = await request.app.state.notes.ai_related(note_id)
    if result.get("error") == "ai_unavailable":
        raise HTTPException(502, result.get("detail") or "AI 暂不可用")
    return result
