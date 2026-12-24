"""Lightweight BM25 + explicit-scope RAG context assembler & topology serializer."""

from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any


_FRONTMATTER_RE = re.compile(r"^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)")
_COMMENT_RE = re.compile(r"<!--[\s\S]*?-->")
_EN_TOKEN_RE = re.compile(r"[a-zA-Z0-9_\\]+")
_CJK_RE = re.compile(r"[\u4e00-\u9fff]")


def tokenize(text: str) -> list[str]:
    lowered = (text or "").casefold()
    tokens = [tok for tok in _EN_TOKEN_RE.findall(lowered) if len(tok) >= 2]
    cjk = _CJK_RE.findall(lowered)
    tokens.extend(cjk)
    tokens.extend("".join(cjk[i : i + 2]) for i in range(len(cjk) - 1))
    return tokens


def strip_frontmatter_and_comments(markdown: str) -> str:
    body = _FRONTMATTER_RE.sub("", markdown or "")
    body = _COMMENT_RE.sub("", body)
    return body.strip()


def split_paragraphs(markdown: str) -> list[str]:
    """Split note body into logical blocks aligned with frontend data-para-idx."""
    body = strip_frontmatter_and_comments(markdown)
    if not body:
        return []
    blocks: list[str] = []
    current: list[str] = []
    in_fence = False
    for raw_line in body.replace("\r\n", "\n").split("\n"):
        stripped = raw_line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
            current.append(raw_line)
            if not in_fence:
                blocks.append("\n".join(current).strip())
                current = []
            continue
        if in_fence:
            current.append(raw_line)
            continue
        if not stripped:
            if current:
                blocks.append("\n".join(current).strip())
                current = []
            continue
        if re.match(r"^#{1,6}\s+", stripped):
            if current:
                blocks.append("\n".join(current).strip())
                current = []
            blocks.append(stripped)
            continue
        current.append(raw_line)
    if current:
        blocks.append("\n".join(current).strip())
    return [b for b in blocks if b]


def bm25_rank(
    query: str,
    documents: list[dict[str, Any]],
    *,
    k1: float = 1.5,
    b: float = 0.75,
) -> list[tuple[float, dict[str, Any]]]:
    if not documents:
        return []
    query_tokens = tokenize(query)
    tokenized_docs = [tokenize(f"{d.get('title', '')} {d.get('text', '')}") for d in documents]
    n_docs = len(tokenized_docs)
    avg_len = sum(len(t) for t in tokenized_docs) / max(n_docs, 1)

    df: Counter[str] = Counter()
    for toks in tokenized_docs:
        for tok in set(toks):
            df[tok] += 1

    ranked: list[tuple[float, dict[str, Any]]] = []
    for idx, doc in enumerate(documents):
        toks = tokenized_docs[idx]
        if not query_tokens or not toks:
            ranked.append((0.0, doc))
            continue
        tf = Counter(toks)
        dl = len(toks)
        score = 0.0
        for qt in query_tokens:
            freq = tf.get(qt, 0)
            if freq <= 0:
                continue
            idf = math.log(1.0 + (n_docs - df[qt] + 0.5) / (df[qt] + 0.5))
            denom = freq + k1 * (1.0 - b + b * dl / max(avg_len, 1.0))
            score += idf * (freq * (k1 + 1.0)) / max(denom, 1e-6)
        ranked.append((score, doc))
    ranked.sort(key=lambda pair: pair[0], reverse=True)
    return ranked


def assemble_citations(
    query: str,
    context_cards: list[dict[str, Any]],
    *,
    max_chunks: int = 8,
) -> tuple[list[dict[str, Any]], str]:
    """Build numbered [1], [2]... citations and prompt context block via BM25."""
    chunks: list[dict[str, Any]] = []
    for card in context_cards or []:
        card_id = str(card.get("card_id") or card.get("id") or "")
        node_id = card.get("node_id")
        title = str(card.get("title") or "未命名笔记")
        content = str(card.get("content") or "")
        paragraphs = split_paragraphs(content)
        if not paragraphs:
            chunks.append(
                {
                    "card_id": card_id,
                    "node_id": node_id,
                    "title": title,
                    "paragraph_index": 0,
                    "text": title,
                }
            )
            continue
        for para_idx, para in enumerate(paragraphs[:24]):
            chunks.append(
                {
                    "card_id": card_id,
                    "node_id": node_id,
                    "title": title,
                    "paragraph_index": para_idx,
                    "text": para[:1200],
                }
            )

    if not chunks:
        return [], "（当前上下文范围内暂无笔记内容）"

    ranked = bm25_rank(query, chunks)
    positive = [item for score, item in ranked if score > 0][:max_chunks]
    if len(positive) < min(max_chunks, len(chunks)):
        seen_keys = {(c["card_id"], c["paragraph_index"]) for c in positive}
        for _score, item in ranked:
            key = (item["card_id"], item["paragraph_index"])
            if key in seen_keys:
                continue
            positive.append(item)
            seen_keys.add(key)
            if len(positive) >= max_chunks:
                break

    citations: list[dict[str, Any]] = []
    context_lines: list[str] = []
    for index, item in enumerate(positive, start=1):
        excerpt = re.sub(r"\s+", " ", item["text"]).strip()[:220]
        citations.append(
            {
                "index": index,
                "card_id": item["card_id"],
                "node_id": item.get("node_id"),
                "title": item["title"],
                "paragraph_index": item["paragraph_index"],
                "excerpt": excerpt,
            }
        )
        context_lines.append(f"[{index}] 《{item['title']}》(段落 {item['paragraph_index'] + 1})\n{item['text']}")

    return citations, "\n\n".join(context_lines)


def serialize_topology(topology: dict[str, Any] | None) -> str:
    """Serialize whiteboard Frame + Nodes + directed semantic Edges into compact graph text."""
    if not isinstance(topology, dict):
        return ""
    nodes = topology.get("nodes") or []
    edges = topology.get("edges") or []
    frame_title = str(topology.get("frame_title") or "").strip()
    if not nodes and not edges:
        return ""
    lines: list[str] = []
    if frame_title:
        lines.append(f"白板分组 Frame：{frame_title}")
    if nodes:
        node_names = [
            f"- {n.get('title') or n.get('text') or n.get('node_id')} (mastery={n.get('mastery', 'unknown')})"
            for n in nodes
            if isinstance(n, dict)
        ]
        if node_names:
            lines.append("白板节点：\n" + "\n".join(node_names))
    if edges:
        edge_lines = []
        for e in edges:
            if not isinstance(e, dict):
                continue
            src = e.get("source") or e.get("sourceNodeId") or "?"
            tgt = e.get("target") or e.get("targetNodeId") or "?"
            etype = e.get("type") or "derives"
            label = str(e.get("label") or "").strip()
            tag = f"{etype}: {label}" if label else etype
            edge_lines.append(f"- {src} --[{tag}]--> {tgt}")
        if edge_lines:
            lines.append("有向语义边（推理拓扑）：\n" + "\n".join(edge_lines))
    return "\n\n".join(lines)
