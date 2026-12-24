"""Word / PDF import and export for notes.

Import uses only the standard library plus pypdfium2 for PDF text.
Word export builds a minimal valid .docx package with the standard library.
PDF export renders already-rendered preview HTML through Playwright (system Edge).
"""

from __future__ import annotations

import io
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
W = f"{{{W_NS}}}"
_HEADING = re.compile(r"heading\s*([1-6])", re.I)
_IMAGE = re.compile(r"!\[[^\]]*\]\(([^)]+)\)(?:\{[^}]*\})?")
_HEADING_LINE = re.compile(r"^(#{1,6})\s+(.*)$")
_LIST_ITEM = re.compile(r"^([-*]|\d+\.)\s+(.*)$")
_INLINE = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)")


# --------------------------------------------------------------------------- #
# import
# --------------------------------------------------------------------------- #
def import_docx(data: bytes, filename: str = "") -> dict:
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        names = set(archive.namelist())
        document = archive.read("word/document.xml")
        core = archive.read("docProps/core.xml") if "docProps/core.xml" in names else None
    root = ET.fromstring(document)
    lines: list[str] = []
    for paragraph in root.iter(W + "p"):
        text = "".join(node.text or "" for node in paragraph.iter(W + "t"))
        style = ""
        props = paragraph.find(W + "pPr")
        if props is not None:
            style_node = props.find(W + "pStyle")
            if style_node is not None:
                style = style_node.get(W + "val") or ""
        match = _HEADING.search(style)
        if text.strip():
            lines.append(("#" * int(match.group(1)) + " " + text.strip()) if match else text)
        else:
            lines.append("")
    title = ""
    if core is not None:
        try:
            dc = ET.fromstring(core).find("{http://purl.org/dc/elements/1.1/}title")
            if dc is not None and (dc.text or "").strip():
                title = dc.text.strip()
        except ET.ParseError:
            title = ""
    if not title:
        title = Path(filename).stem or "导入的 Word"
    content = re.sub(r"\n{3,}", "\n\n", "\n\n".join(lines)).strip()
    return {"title": title[:120], "content": content}


def import_pdf(data: bytes, filename: str = "") -> dict:
    try:
        import pypdfium2 as pdfium
    except Exception as exc:  # noqa: BLE001
        raise RuntimeError("missing_pypdfium2") from exc
    document = pdfium.PdfDocument(data)
    pages: list[str] = []
    try:
        for index in range(len(document)):
            page = document[index]
            textpage = page.get_textpage()
            try:
                text = textpage.get_text_range()
            finally:
                textpage.close()
                page.close()
            pages.append((text or "").rstrip())
    finally:
        document.close()
    content = "\n\n".join(page for page in pages if page).strip()
    title = Path(filename).stem or "导入的 PDF"
    return {"title": title[:120], "content": content}


# --------------------------------------------------------------------------- #
# word export
# --------------------------------------------------------------------------- #
def _xml_escape(value: str) -> str:
    return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _run(text: str, *, bold: bool = False, italic: bool = False, mono: bool = False, size: int | None = None) -> str:
    props = []
    if bold:
        props.append("<w:b/>")
    if italic:
        props.append("<w:i/>")
    if mono:
        props.append('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:eastAsia="SimSun"/>')
    if size:
        props.append(f'<w:sz w:val="{size}"/><w:szCs w:val="{size}"/>')
    prefix = f'<w:rPr>{"".join(props)}</w:rPr>' if props else ""
    return f'<w:r>{prefix}<w:t xml:space="preserve">{_xml_escape(text)}</w:t></w:r>'


def _inline_runs(text: str, size: int | None = None) -> str:
    runs = []
    for part in _INLINE.split(text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            runs.append(_run(part[2:-2], bold=True, size=size))
        elif part.startswith("`") and part.endswith("`") and len(part) > 2:
            runs.append(_run(part[1:-1], mono=True, size=size))
        elif part.startswith("*") and part.endswith("*") and len(part) > 2:
            runs.append(_run(part[1:-1], italic=True, size=size))
        else:
            runs.append(_run(part, size=size))
    return "".join(runs) or _run("")


def _paragraph(runs: str, align: str | None = None) -> str:
    props = f'<w:pPr><w:jc w:val="{align}"/></w:pPr>' if align else ""
    return f"<w:p>{props}{runs}</w:p>"


def _image_run(rel_id: str, cx: int, cy: int, name: str) -> str:
    ident = rel_id.replace("rId", "") or "1"
    return (
        '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" '
        'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">'
        f'<wp:extent cx="{cx}" cy="{cy}"/><wp:docPr id="{ident}" name="{_xml_escape(name)}"/>'
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
        '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:nvPicPr><pic:cNvPr id="{ident}" name="{_xml_escape(name)}"/><pic:cNvPicPr/></pic:nvPicPr>'
        '<pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        f'r:embed="{rel_id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/>'
        f'<a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        "</pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>"
    )


def _image_bytes_and_size(raw: bytes) -> tuple[int, int]:
    try:
        from PIL import Image

        with Image.open(io.BytesIO(raw)) as image:
            return image.width, image.height
    except Exception:  # noqa: BLE001
        return 480, 320


def build_docx(title: str, content: str, image_lookup=None) -> bytes:
    """image_lookup(url) -> bytes | None ; url is the markdown image target."""
    body: list[str] = []
    media: list[tuple[str, str, bytes]] = []  # (rel_id, filename, bytes)

    def add_image(url: str) -> None:
        nonlocal body
        raw = image_lookup(url) if image_lookup else None
        if not raw:
            body.append(_paragraph(_run("[图片] " + url, italic=True)))
            return
        width, height = _image_bytes_and_size(raw)
        max_width_emu = 6 * 914400  # 6 inches
        width_emu = min(int(width * 9525), max_width_emu)
        height_emu = int(width_emu * (height / width)) if width else int(height * 9525)
        rel_id = f"rId{len(media) + 1}"
        name = f"image{len(media) + 1}.png"
        media.append((rel_id, name, raw))
        body.append(_paragraph(_image_run(rel_id, width_emu, height_emu, name)))

    for raw_line in content.replace("\r\n", "\n").split("\n"):
        line = raw_line.rstrip()
        if re.search(r"<!--pdf:[^>]+-->", line):
            body.append(_paragraph(_run("[PDF 文档]（已作为附件保留，导出 PDF 时保持原始格式）", italic=True)))
            continue
        stripped = re.sub(r"<!--.*?-->", "", line).strip()
        if not stripped:
            body.append("<w:p/>")
            continue
        image_match = _IMAGE.fullmatch(stripped)
        if image_match:
            add_image(image_match.group(1))
            continue
        heading = _HEADING_LINE.match(stripped)
        if heading:
            size = {1: 32, 2: 28, 3: 26}.get(len(heading.group(1)), 24)
            body.append(_paragraph(_run(heading.group(2), bold=True, size=size)))
            continue
        item = _LIST_ITEM.match(stripped)
        if item:
            prefix = "• " if item.group(1) in ("-", "*") else item.group(1) + " "
            body.append(_paragraph(_run(prefix) + _inline_runs(item.group(2).strip())))
            continue
        cleaned = re.sub(r"`{3}[^\n]*", "", stripped)
        if stripped.startswith("```") or stripped.endswith("```"):
            continue
        body.append(_paragraph(_inline_runs(cleaned)))

    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{W_NS}"><w:body>'
        + "".join(body)
        + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>'
        "</w:body></w:document>"
    )

    rels_parts = [
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/>'
    ]
    if media:
        for rel_id, name, _ in media:
            rels_parts.append(
                f'<Relationship Id="{rel_id}" '
                'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" '
                f'Target="media/{name}"/>'
            )
        document_rels = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + "".join(rels_parts)
            + "</Relationships>"
        )
    else:
        document_rels = None

    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Default Extension="png" ContentType="image/png"/>'
        '<Default Extension="jpg" ContentType="image/jpeg"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        '<Override PartName="/docProps/core.xml" '
        'ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
        "</Types>"
    )
    core_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/">'
        f"<dc:title>{_xml_escape(title)}</dc:title></cp:coreProperties>"
    )
    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/>'
        '<Relationship Id="rId2" '
        'Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" '
        'Target="docProps/core.xml"/>'
        "</Relationships>"
    )

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", content_types)
        archive.writestr("_rels/.rels", root_rels)
        archive.writestr("docProps/core.xml", core_xml)
        archive.writestr("word/document.xml", document_xml)
        if document_rels:
            archive.writestr("word/_rels/document.xml.rels", document_rels)
        for _, name, raw in media:
            archive.writestr(f"word/media/{name}", raw)
    return buffer.getvalue()


def build_pdf_from_images(pages: list[dict], dpi: float) -> bytes:
    """Assemble annotated page images into a PDF whose page size matches the original.

    pages: [{image: data-url, width, height}]; dpi chosen so px/dpi*72 == original pt.
    """
    import base64

    from PIL import Image

    images = []
    for page in pages:
        data_url = page.get("image") or ""
        encoded = data_url.split(",", 1)[1] if "," in data_url else data_url
        raw = base64.b64decode(encoded)
        image = Image.open(io.BytesIO(raw)).convert("RGB")
        images.append(image)
    if not images:
        raise ValueError("empty_pages")
    resolution = max(36.0, min(float(dpi), 1200.0))
    buffer = io.BytesIO()
    images[0].save(buffer, format="PDF", save_all=True, append_images=images[1:], resolution=resolution)
    return buffer.getvalue()


def pdf_first_page_size(data: bytes) -> tuple[float, float]:
    try:
        import pypdfium2 as pdfium

        document = pdfium.PdfDocument(data)
        try:
            return document[0].get_size()
        finally:
            document.close()
    except Exception:  # noqa: BLE001
        return 595.0, 842.0


# --------------------------------------------------------------------------- #
# pdf export (rendered preview HTML -> PDF via system Edge)
# --------------------------------------------------------------------------- #
def html_to_pdf(html: str, base_url: str, title: str) -> bytes:
    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:  # noqa: BLE001
        raise RuntimeError("playwright_missing") from exc
    base = base_url.rstrip("/") + "/"
    document = (
        "<!doctype html><html><head><meta charset=\"utf-8\">"
        f"<title>{_xml_escape(title)}</title>"
        f"<base href=\"{base}\">"
        f"<link rel=\"stylesheet\" href=\"static/style.css\">"
        f"<link rel=\"stylesheet\" href=\"static/assets/katex/katex.min.css\">"
        "<style>body{margin:0;padding:24px 28px;background:#fff;color:#1c2a24;"
        "font-family:system-ui,-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;}"
        ".markdown{position:relative;max-width:none;}"
        ".note-figure-bar,.note-handle{display:none !important;}"
        ".note-ink-canvas{display:none !important;}"
        ".note-ink-export{position:absolute;left:0;top:0;pointer-events:none;}"
        "@page{margin:14mm;}</style></head>"
        f"<body><article class=\"markdown\">{html}</article></body></html>"
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        try:
            page = browser.new_page()
            page.set_content(document, wait_until="networkidle", timeout=60000)
            page.wait_for_timeout(400)
            pdf = page.pdf(format="A4", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        finally:
            browser.close()
    return pdf
